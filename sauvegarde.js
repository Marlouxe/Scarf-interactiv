// La progression est gardée sur cet ordinateur ET dans Firebase. La plus récente gagne.
(function (root) {
  const CHAMPS = { taille: "", largeur: 45, fait: 0, mailles: 0, secondes: 0, note: "", maj: 0 };
  const propre = (o) => Object.fromEntries(Object.keys(CHAMPS).map((k) => [k, typeof o?.[k] === typeof CHAMPS[k] ? o[k] : CHAMPS[k]]));

  // distant : { ecouter(surDonnees, surErreur), ecrire(donnees) } ou null
  function creerSauvegarde({ local, distant, moi, surChangement, surStatut, delai = 700, patience = 10000, horloge = Date.now }) {
    let etat = propre(local.lire());
    const majOuverture = etat.maj, secOuverture = etat.secondes;
    let premier = true, minuteur = null, pret;
    const prete = new Promise((r) => (pret = r));

    // Hors ligne, Firebase attend sans rien dire : au bout d'un moment, on prévient.
    let guet = null;
    const guetter = () => { clearTimeout(guet); guet = setTimeout(() => surStatut("erreur"), patience); };
    const repondu = () => clearTimeout(guet);

    async function envoyer() {
      clearTimeout(minuteur); minuteur = null;
      if (!distant || premier) return;       // jamais d'écriture avant d'avoir lu Firebase
      surStatut("envoi"); guetter();
      try { await distant.ecrire({ ...etat, par: moi }); repondu(); if (!minuteur) surStatut("ok"); }
      catch (e) { repondu(); surStatut("erreur", e); }
    }
    function programmer() { if (!minuteur) minuteur = setTimeout(envoyer, delai); }

    function recevoir(d) {
      const etaitPremier = premier;
      premier = false;
      if (etaitPremier) repondu();
      if (etaitPremier) {
        if (d && d.maj > majOuverture) {
          const enPlus = etat.secondes - secOuverture;   // temps tricoté pendant l'attente
          etat = propre(d); etat.secondes += enPlus;
          local.ecrire(etat); surChangement(etat);
        } else if (etat.maj && (!d || etat.maj > d.maj)) programmer();
        surStatut("ok"); pret();
      } else if (d && d.par !== moi && d.maj > etat.maj) {
        etat = propre(d); local.ecrire(etat); surChangement(etat);
      }
    }

    if (distant) guetter();
    if (distant) distant.ecouter(recevoir, (e) => { repondu(); surStatut("erreur", e); pret(); });
    else { surStatut("local"); pret(); }

    return {
      prete,
      lire: () => etat,
      changer(modif, tout_de_suite = true) {
        etat = { ...etat, ...modif, maj: horloge() };
        local.ecrire(etat);
        if (tout_de_suite) programmer();
      },
      envoyer,
      adopterLocal() { const d = propre(local.lire()); if (d.maj > etat.maj) { etat = d; surChangement(etat); } },
    };
  }
  const api = { creerSauvegarde };
  if (typeof module !== "undefined") module.exports = api; else root.Sauvegarde = api;
})(this);
