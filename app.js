(async function () {
  const $ = (id) => document.getElementById(id);
  const { genererPatron, TECHNIQUES, techniquesDe, materiel } = Patron;
  const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
  const PROFILS = [
    { nom: "Lola", bouton: "lola", fiche: CLE_LOLA, cle: "tricot-lola-2" },
    { nom: "Marilou", bouton: "marilou", fiche: CLE_MARILOU, cle: "tricot-marilou" },
  ];
  const DEBUT = { note: "Bonne chance mon bebe !" }, CLE_FIREBASE = "tricot-lola-firebase";
  let patron, vue = 0, profil = null, sauvegarde, tricote = false, seance = 0, tic = 0, depuisEnvoi = 0;

  /* ---------- Firebase ---------- */
  const regles = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /tricot/{fiche} {
      allow get, create, update: if fiche in [${PROFILS.map((p) => `'${p.fiche}'`).join(", ")}];
    }
  }
}`;
  $("regles").textContent = regles;

  function brancher(config, nomFiche) {
    const fiche = Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-firestore.js")])
      .then(([a, f]) => ({ f, ref: f.doc(f.getFirestore(a.initializeApp(config)), "tricot", nomFiche) }));
    return {
      ecouter: (donnees, erreur) => fiche.then(({ f, ref }) => f.onSnapshot(ref, (s) => {
        if (!s.exists() && s.metadata.fromCache) return;      // hors ligne : on ne sait pas encore
        if (!s.metadata.hasPendingWrites) donnees(s.exists() ? s.data() : null);
      }, erreur)).catch(erreur),
      ecrire: (d) => fiche.then(({ f, ref }) => f.setDoc(ref, d)),
    };
  }
  function statut(s, e) { if (e) console.warn("Firebase :", e.message || e); }

  function lireBloc(texte) {
    const c = {};
    for (const m of (texte || "").matchAll(/["']?(apiKey|authDomain|projectId|storageBucket|messagingSenderId|appId)["']?\s*:\s*["']([^"']+)["']/g)) c[m[1]] = m[2];
    return c.apiKey && c.projectId ? c : null;
  }
  // D'abord firebase.js (commun à tous les appareils), sinon le bloc retenu par ce navigateur.
  let config = lireBloc(window.BLOC_FIREBASE);
  if (!config) try { config = JSON.parse(localStorage.getItem(CLE_FIREBASE)); } catch {}
  if (!config && location.hostname === "localhost") config = await fetch("/config").then((r) => r.json()).catch(() => null);
  // Chaque profil a sa propre fiche et sa propre mémoire : rien n'est partagé.
  for (const p of PROFILS) {
    p.sauvegarde = Sauvegarde.creerSauvegarde({
      local: { lire: () => { try { return JSON.parse(localStorage.getItem(p.cle)) || DEBUT; } catch { return DEBUT; } }, ecrire: (d) => localStorage.setItem(p.cle, JSON.stringify(d)) },
      distant: config && brancher(config, p.fiche), moi: crypto.randomUUID(),
      surStatut: statut, surChangement: () => { if (profil === p) preparer(); },
    });
    addEventListener("storage", (e) => e.key === p.cle && p.sauvegarde.adopterLocal());
  }

  /* ---------- Affichage ---------- */
  const etat = () => sauvegarde.lire();
  const heure = (s) => { s = Math.floor(s); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  const fait = () => Math.min(etat().fait, patron.etapes.length);

  function preparer() { patron = genererPatron(etat().taille || "S", etat().largeur); vue = Math.min(fait(), patron.etapes.length - 1); afficher(); afficherRang(); }

  function afficher() {
    const e = etat(), f = fait(), cour = patron.etapes[f], p = patron.avancement[f] * 100;
    const txt = (p >= 100 ? "100" : (Math.floor(p * 10) / 10).toLocaleString("fr-FR")) + " %";
    $("pourcent").textContent = txt;
    document.querySelector(".tricote").style.width = p + "%";
    const barre = document.querySelector(".piste"); barre.setAttribute("aria-valuenow", p.toFixed(1)); barre.setAttribute("aria-valuetext", txt);
    $("rangs").textContent = Math.min(f, patron.rangs); $("rangsSur").textContent = `sur ${patron.rangs}`;
    $("rangPlus").disabled = f >= patron.rangs; $("rangMoins").disabled = $("rangZero").disabled = f === 0;
    if (document.activeElement !== $("note")) $("note").value = e.note;
    $("mailles").textContent = e.mailles;
    const but = cour?.genre === "rang" ? cour.avant : 0;
    $("maillesSur").textContent = but ? `sur ${but} dans ce rang` : "";
    $("mailles").closest(".compteur").classList.toggle("plein", !!but && e.mailles >= but);
    $("mailleMoins").disabled = e.mailles === 0;
    temps();
  }
  function temps() {
    $("total").textContent = heure(etat().secondes); $("seance").textContent = heure(seance);
    $("etatChrono").textContent = tricote ? "En route" : "En pause";
    $("chrono").classList.toggle("actif", tricote);
  }

  function afficherRang() {
    const e = patron.etapes[vue], f = fait(), ici = vue === f, tout = f >= patron.etapes.length;
    let h = "";
    if (tout && vue === patron.etapes.length - 1) h += `<p class="prep"><b>Ta Sophie Hood est terminée. Bravo ${profil.nom} !</b></p>`;
    if (e.genre === "rang") {
      h += `<p class="lieu">${e.section}${e.foisTotal > 1 ? `, ${e.quoi} ${e.fois} sur ${e.foisTotal}` : ""}${e.motifTotal > 1 ? `, rang ${e.motif} sur ${e.motifTotal} du motif` : ""}</p>
        <div class="titre"><h2>Rang ${e.num}</h2><span class="cote ${e.cote}">Côté ${e.cote}</span></div>`;
      if (e.num === 1) h += `<div class="prep"><b>Avant de commencer :</b><ul>${materiel(etat().taille).map((m) => `<li>${m}</li>`).join("")}</ul><p>Quand tu as tout, monte 6 mailles.</p></div>`;
      h += `<ol class="liste">${e.gestes.map((g) => `<li><b>${g.n}</b><span>${g.t}</span></li>`).join("")}</ol>`;
      const fin = e.type === "rabat" ? "Coupe le fil : il n'y a plus de mailles sur l'aiguille."
        : e.apres === e.avant ? `Tu as toujours ${e.apres} mailles à la fin du rang.`
        : e.type === "attente" ? `Il reste ${e.apres} mailles sur l'aiguille, et 3 en attente.` : `Tu as maintenant ${e.apres} mailles, au lieu de ${e.avant}.`;
      h += `<p><b>${fin}</b></p><p class="note">${e.note}</p>`;
    } else h += `<p class="lieu">${e.section}</p><div class="titre"><h2>${e.titre}</h2></div>${e.texte.map((t) => `<p class="prep">${t}</p>`).join("")}`;
    if (ici) h += `<button class="fini" id="fini">${e.genre === "rang" ? "Rang terminé" : "C'est fait"}</button>`;
    $("rang").innerHTML = h;
    if (ici) $("fini").onclick = avancer;
    $("avant").disabled = vue === 0; $("apres").disabled = vue >= patron.etapes.length - 1;
    $("retour").hidden = ici || tout;
    // On ne recharge une vidéo que si elle n'est pas déjà à l'écran.
    const zone = $("techniques"), cles = techniquesDe(e), la = new Map([...zone.children].map((n) => [n.dataset.k, n]));
    la.forEach((n, k) => cles.includes(k) || n.remove());
    let precedent = null;
    cles.forEach((k) => {
      let n = la.get(k);
      if (!n) { n = fiche(k); precedent ? precedent.after(n) : zone.prepend(n); }
      precedent = n;
    });
  }
  function fiche(k) {
    const t = TECHNIQUES[k], n = document.createElement("div");
    n.className = "geste"; n.dataset.k = k;
    n.innerHTML = `<div><h3>${t.nom}</h3><p>${t.txt}</p><a href="https://www.youtube.com/watch?v=${t.v}" target="_blank" rel="noopener">Voir sur YouTube (${t.par})</a></div>
      <iframe loading="lazy" title="Vidéo : ${t.nom}" src="https://www.youtube-nocookie.com/embed/${t.v}?rel=0&hl=fr" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    return n;
  }

  /* ---------- Compteurs ---------- */
  function allerA(n) { sauvegarde.changer({ fait: n, mailles: 0 }); vue = Math.min(n, patron.etapes.length - 1); afficher(); afficherRang(); $("patron").scrollTop = 0; }
  function avancer() { if (fait() < patron.etapes.length) { allerA(fait() + 1); Foret.fete(); } }
  const mailles = (n) => { sauvegarde.changer({ mailles: Math.max(0, n) }); afficher(); };
  $("rangPlus").onclick = avancer;
  $("rangMoins").onclick = () => allerA(fait() - 1);
  $("maillePlus").onclick = () => mailles(etat().mailles + 1);
  $("mailleMoins").onclick = () => mailles(etat().mailles - 1);
  $("mailleZero").onclick = () => mailles(0);
  // Un premier clic demande confirmation, le second remet vraiment à 0.
  function deuxClics(b, action) {
    const texte = b.textContent; let t = null;
    const annuler = () => { clearTimeout(t); t = null; b.textContent = texte; b.classList.remove("sur"); };
    b.onclick = () => { if (t) { annuler(); action(); } else { b.textContent = "Sûre ?"; b.classList.add("sur"); t = setTimeout(annuler, 3000); } };
  }
  deuxClics($("rangZero"), () => allerA(0));
  $("note").oninput = () => sauvegarde.changer({ note: $("note").value });
  const voir = (n) => { vue = n; afficherRang(); };
  $("avant").onclick = () => voir(vue - 1);
  $("apres").onclick = () => voir(vue + 1);
  $("retour").onclick = () => voir(fait());

  /* ---------- Chrono ---------- */
  function demarrer(oui) { compter(); tricote = oui; tic = Date.now(); temps(); if (!oui) sauvegarde.envoyer(); }
  function compter() {
    if (!tricote) return;
    const t = Date.now(), d = (t - tic) / 1000; tic = t;
    if (d <= 0 || d > 90) return;             // l'ordinateur dormait
    seance += d; depuisEnvoi += d;
    const envoi = depuisEnvoi >= 30; if (envoi) depuisEnvoi = 0;
    sauvegarde.changer({ secondes: etat().secondes + d }, envoi);
    temps();
  }
  function ajuster(d) {
    compter();
    seance = Math.max(0, seance + d); sauvegarde.changer({ secondes: Math.max(0, etat().secondes + d) }); temps();
  }
  $("plus10").onclick = () => ajuster(10);
  $("moins10").onclick = () => ajuster(-10);
  deuxClics($("chronoZero"), () => { compter(); seance = 0; sauvegarde.changer({ secondes: 0 }); temps(); });
  setInterval(compter, 1000);
  $("chrono").onclick = () => demarrer(!tricote);
  addEventListener("pagehide", () => { compter(); if (profil) sauvegarde.envoyer(); });

  /* ---------- Accueil ---------- */
  function choisirTaille() {
    const d = $("choixTaille");
    return new Promise((r) => { d.returnValue = ""; d.onclose = () => r(d.returnValue); d.showModal(); });
  }
  const boutons = (actifs) => PROFILS.forEach((p) => ($(p.bouton).disabled = !actifs));
  async function entrer(p) {
    boutons(false);
    await Promise.race([p.sauvegarde.prete, new Promise((r) => setTimeout(r, 4000))]);
    boutons(true);
    sauvegarde = p.sauvegarde;
    if (!etat().taille) { const t = await choisirTaille(); if (!t) return; if (!etat().taille) sauvegarde.changer({ taille: t }); }
    $("accueil").hidden = true; $("atelier").hidden = false; document.body.className = "";
    profil = p; document.title = `Le tricot de ${p.nom}`;
    seance = 0; preparer(); Foret.lieu(false); demarrer(true); $("patron").focus();
  }
  PROFILS.forEach((p) => ($(p.bouton).onclick = () => entrer(p)));
  $("quitter").onclick = () => {
    demarrer(false); $("atelier").hidden = true; $("accueil").hidden = false; document.body.className = "accueil"; Foret.lieu(true);
    $(profil.bouton).focus(); profil = null; document.title = "Qui tricote ?";
  };

  /* ---------- Fenêtres ---------- */
  document.querySelectorAll(".fermer").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
  const fr = $("reglages").querySelector("form");
  $("ouvrirReglages").onclick = () => { fr.taille.value = etat().taille; fr.fait.value = Math.min(fait(), patron.rangs); fr.largeur.value = etat().largeur; $("reglages").showModal(); };
  fr.onsubmit = (ev) => {
    ev.preventDefault();
    const largeur = Number(fr.largeur.value), taille = fr.taille.value, max = genererPatron(taille, largeur).rangs;
    let n = Math.min(Math.floor(Number(fr.fait.value)), max);
    const inchange = n === Math.min(fait(), patron.rangs);
    if (inchange && fait() > patron.rangs) n = max + fait() - patron.rangs;   // déjà aux finitions
    sauvegarde.changer({ taille, largeur, fait: n, mailles: inchange ? etat().mailles : 0 });
    preparer(); $("reglages").close();
  };
  $("ouvrirFirebase").onclick = () => { $("reglages").close(); $("firebaseErreur").textContent = ""; $("firebase").showModal(); };
  $("copier").onclick = () => navigator.clipboard.writeText(regles).then(() => ($("copier").textContent = "Règles copiées"));
  $("firebase").querySelector("form").onsubmit = async (ev) => {
    ev.preventDefault();
    const c = lireBloc(ev.target.config.value);
    if (!c) return ($("firebaseErreur").textContent = "Je ne trouve pas apiKey et projectId. Copie bien tout le bloc firebaseConfig.");
    try { localStorage.setItem(CLE_FIREBASE, JSON.stringify(c)); }
    catch { return ($("firebaseErreur").textContent = "Ce navigateur refuse d'enregistrer. Essaie hors navigation privée."); }
    compter(); location.reload();
  };
})();
