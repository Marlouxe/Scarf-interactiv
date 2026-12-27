// Sophie Hood : tous les rangs, calculés selon la taille et la largeur voulue.
(function (root) {
  const BLOC = { S: 6, M: 8, L: 10 };      // rangs entre deux augmentations / diminutions
  const EXTRA = { S: 1, M: 2, L: 3 };      // répétitions supplémentaires de la reprise i-cord

  const pl = (n) => (n > 1 ? "s" : "");
  const end = (n) => ({ n, t: `maille${pl(n)} à l'endroit`, k: "endroit" });
  const glisse = { n: 3, t: "mailles glissées comme à l'envers, fil tenu devant", k: "icord" };
  const aug = { n: 1, t: "maille tricotée deux fois : brin avant, puis brin arrière (Aug1)", k: "aug" };
  const ens = { n: 2, t: "mailles tricotées ensemble à l'endroit", k: "ens" };
  const sjs = { n: 2, t: "mailles en surjet simple : glisse la 1re, tricote la 2e, passe la 1re par-dessus", k: "sjs" };

  // n = mailles sur l'aiguille avant le rang ; d = variation de mailles sur le rang
  const RANGS = {
    simple:    (n) => ({ d: 0,  p: [end(n - 3), glisse] }),
    toutEnd:   (n) => ({ d: 0,  p: [end(n)] }),
    aug2:      (n) => ({ d: 1,  p: [end(2), aug, end(n - 6), glisse] }),
    aug1:      (n) => ({ d: 1,  p: [end(1), aug, end(n - 5), glisse] }),
    augFin:    (n) => ({ d: 1,  p: [end(n - 2), aug, end(1)] }),
    dimFin:    (n) => ({ d: -1, p: [end(n - 3), ens, end(1)] }),
    dim1:      (n) => ({ d: -1, p: [end(1), sjs, end(n - 6), glisse] }),
    dim2:      (n) => ({ d: -1, p: [end(2), sjs, end(n - 7), glisse] }),
    dim3:      (n) => ({ d: -1, p: [end(3), sjs, end(n - 8), glisse] }),
    attente:   (n) => ({ d: -3, p: [{ n: 3, t: "mailles mises en attente sur un fil ou un marqueur, sans les tricoter", k: "attente" }, end(n - 6), glisse] }),
    reprise:   (n) => ({ d: 3,  p: [end(n), { n: 3, t: "mailles en attente remises sur l'aiguille, à la suite : fil devant, côté envers vers toi", k: "reprise" }] }),
    rabat:     ()  => ({ d: -6, p: [{ n: 3, t: "mailles rabattues comme à l'endroit", k: "rabat" }, { n: 3, t: "mailles rabattues comme à l'envers", k: "rabat" }] }),
  };

  function genererPatron(taille = "S", largeur = 45) {
    const bloc = BLOC[taille], extra = EXTRA[taille];
    const simples = (n) => Array(n).fill("simple");
    const sections = [
      { nom: "La première pointe", motif: ["simple", "simple"], fois: 3,
        note: "Le tout premier rang est sur l'envers. C'est ici que naît la bordure i-cord." },
      { nom: "L'écharpe s'élargit", motif: ["aug2", ...simples(bloc - 1)], fois: largeur - 6, quoi: "augmentation",
        note: `Une maille de plus tous les ${bloc} rangs, jusqu'à ${largeur} mailles ou 25 cm de large, bordures comprises. C'est la largeur qui compte : si tu y es avant, indique ton nombre de mailles dans les réglages.` },
      { nom: "Début de la capuche", motif: ["attente"], fois: 1,
        note: "Une des deux bordures se repose : ses 3 mailles attendent sur un fil jusqu'à la fin de la capuche." },
      { nom: "Côté droit de la capuche", motif: ["toutEnd", "simple"], fois: 16,
        note: "La bordure i-cord reste seulement côté visage. L'autre bord sera cousu à la fin." },
      { nom: "Arrondi de la capuche", motif: ["dimFin", "simple", "toutEnd", "simple"], fois: 3, quoi: "diminution", note: "Une diminution tous les 4 rangs." },
      { nom: "Arrondi de la capuche", motif: ["dimFin", "simple"], fois: 6, quoi: "diminution", note: "On accélère : une diminution tous les 2 rangs." },
      { nom: "Sommet de la capuche", motif: ["dimFin", "dim1"], fois: 5, note: "Une diminution à chaque rang. Au bout, tu es tout en haut de la capuche." },
      { nom: "On redescend, côté gauche", motif: ["augFin", "aug1"], fois: 5, note: "Le miroir du côté droit : une augmentation à chaque rang." },
      { nom: "Arrondi côté gauche", motif: ["augFin", "simple"], fois: 6, quoi: "augmentation", note: "Une augmentation tous les 2 rangs." },
      { nom: "Arrondi côté gauche", motif: ["toutEnd", "simple", "augFin", "simple"], fois: 3, quoi: "augmentation", note: "Une augmentation tous les 4 rangs." },
      { nom: "Côté gauche de la capuche", motif: ["toutEnd", "simple"], fois: 17, note: "Tout droit, sans augmenter." },
      { nom: "La bordure revient", motif: ["reprise"], fois: 1, note: "Les 3 mailles en attente rejoignent l'aiguille : tu retrouves une bordure i-cord de chaque côté." },
      { nom: "La bordure revient", motif: ["simple", "simple"], fois: 1 + extra, note: "Quelques rangs droits avant d'affiner l'écharpe." },
      { nom: "L'écharpe s'affine", motif: ["dim3", ...simples(bloc - 1)], fois: largeur - 7, quoi: "diminution",
        note: `Une maille de moins tous les ${bloc} rangs, jusqu'à ce qu'il en reste 7.` },
      { nom: "La dernière pointe", motif: ["dim2", "simple", "simple", "simple", "simple", "rabat"], fois: 1, note: "Les 6 derniers rangs !" },
    ];

    const etapes = [];
    let n = 6;
    sections.forEach((s, si) => {
      for (let f = 0; f < s.fois; f++) s.motif.forEach((type, i) => {
        const r = RANGS[type](n);
        etapes.push({
          genre: "rang", num: etapes.length + 1, type, section: s.nom, partie: si, note: s.note,
          cote: etapes.length % 2 === 0 ? "envers" : "endroit",
          motif: i + 1, motifTotal: s.motif.length, fois: f + 1, foisTotal: s.fois, quoi: s.quoi || "répétition",
          avant: n, apres: n + r.d, gestes: r.p.filter((g) => g.n > 0), poids: n,
        });
        n += r.d;
      });
    });
    const rangs = etapes.length;
    etapes.push(
      { genre: "finition", section: "Finitions", titre: "Coudre l'arrière de la capuche", techs: ["couture"], poids: 600,
        texte: ["Plie la capuche pour mettre les deux bords sans i-cord face à face.", "Commence en haut et descends, au point de matelas.", "Garde une couture bien droite, sans trop serrer le fil."] },
      { genre: "finition", section: "Finitions", titre: "Rentrer tous les fils", techs: ["fils"], poids: 150,
        texte: ["Enfile chaque bout de laine sur une aiguille à laine.", "Cache-le dans la bordure i-cord, un bout dans chaque direction.", "Coupe ce qui dépasse. Ta Sophie Hood est prête !"] });
    const total = etapes.reduce((a, e) => a + e.poids, 0);
    let cumul = 0;
    const avancement = [0, ...etapes.map((e) => (cumul += e.poids) / total)];
    return { etapes, rangs, avancement };
  }

  const TECHNIQUES = {
    montage: { nom: "Monter les mailles", v: "YlnZ7fePFhE", par: "Atelier-53", txt: "Créer les toutes premières mailles sur l'aiguille. Le montage classique est souple, parfait ici. Garde un bout de fil d'une quinzaine de centimètres pour le rentrer à la fin." },
    endroit: { nom: "La maille endroit et le point mousse", v: "lZp2nUyILgo", par: "Filoute", txt: "Fil derrière, pique dans la maille de gauche à droite, enroule le fil et ramène-le à travers. Tout à l'endroit, à l'aller comme au retour, donne le point mousse." },
    icord: { nom: "La bordure i-cord", v: "TtbyyJmgPAg", par: "Knit Spirit", txt: "Les 3 dernières mailles passent sur l'aiguille droite sans être tricotées, fil devant. Au rang suivant, en les tricotant, tire un peu le fil : le bord s'enroule en petit cordon." },
    glisser: { nom: "Glisser comme à l'envers, fil devant", v: "1-gp1_B3yZo", par: "Mille et Une Laines", txt: "Amène le fil devant ton tricot, pique la maille de droite à gauche comme pour la tricoter à l'envers, puis fais-la simplement passer sur l'aiguille droite." },
    aug: { nom: "Augmenter : brin avant, brin arrière", v: "ftDhiK9rNVY", par: "Phildar", txt: "Tricote la maille à l'endroit sans la lâcher, repique dans son brin arrière et tricote-la encore une fois. Lâche-la : une maille est devenue deux." },
    ens: { nom: "2 mailles ensemble à l'endroit", v: "dScfnHGvnI0", par: "Un amour de Laine", txt: "Pique dans deux mailles d'un coup et tricote-les comme une seule. Il y a une maille de moins, et elle penche vers la droite." },
    sjs: { nom: "Le surjet simple", v: "fICX34ZIpj4", par: "Knit Spirit", txt: "Glisse une maille comme à l'endroit, tricote la suivante, puis soulève la maille glissée et passe-la par-dessus. Il y a une maille de moins, et elle penche vers la gauche." },
    attente: { nom: "Mettre des mailles en attente", v: "P6NeZbH-ZXo", par: "Phildar", txt: "Passe un bout de laine lisse, d'une autre couleur, dans les 3 mailles avec une aiguille à laine, puis noue-le. Elles ne se déferont pas." },
    reprise: { nom: "Reprendre les mailles en attente", v: "0ezO_R0zY04", par: "Phildar", txt: "Repasse les 3 mailles une à une sur l'aiguille, sans les vriller, puis retire le fil d'attente." },
    rabat: { nom: "Rabattre les mailles", v: "NvTl9Z9tOqQ", par: "Phildar", txt: "Tricote 2 mailles, passe la première par-dessus la seconde, tricote-en une autre et recommence. Coupe le fil et passe-le dans la dernière maille." },
    couture: { nom: "La couture invisible au point de matelas", v: "BOjYYpEJOzY", par: "Les tutos de Cici", txt: "Bords face à face, pique tour à tour dans un côté puis dans l'autre. Tire doucement tous les quelques points : la couture se referme et disparaît." },
    fils: { nom: "Rentrer les fils", v: "uTj4wfJc1Ts", par: "tricotcharenton", txt: "Avec une aiguille à laine, suis le chemin des mailles sur quelques centimètres. Dans la bordure i-cord, le fil se cache au cœur du cordon." },
    pelote: { nom: "Changer de pelote", v: "iPmQJRot3GA", par: "Phildar", txt: "Change de fil quand il te reste 3 mailles sur l'aiguille : les bouts se cacheront ensuite dans la bordure i-cord." },
  };

  // Quantités du patron (S 150-200 g, M 200-250 g, L 250-350 g), arrondies au plus large.
  const LAINE = {
    S: "4 pelotes de 50 g, ou 2 de 100 g (400 à 500 m)",
    M: "5 pelotes de 50 g, ou 3 de 100 g (500 à 625 m)",
    L: "6 à 7 pelotes de 50 g, ou 4 de 100 g (660 à 750 m)",
  };
  const materiel = (taille) => [
    `De la laine qui se tricote en 5 mm : ${LAINE[taille]}`,
    "Des aiguilles droites de 5 mm",
    "Un grand marqueur de mailles ou un bout de laine lisse, pour garder 3 mailles en attente",
    "Une aiguille à laine, pour coudre la capuche et rentrer les fils",
    "Des ciseaux",
    "Un mètre ruban, pour vérifier les 25 cm de large",
  ];

  function techniquesDe(e) {
    if (e.genre === "finition") return e.techs;
    const vus = new Set(e.gestes.map((g) => g.k));
    const ordre = ["attente", "reprise", "rabat", "aug", "ens", "sjs", "icord", "endroit"].filter((k) => vus.has(k));
    if (vus.has("icord")) ordre.splice(ordre.indexOf("icord") + 1, 0, "glisser");
    if (e.num === 1) ordre.unshift("montage");
    if (e.type !== "rabat") ordre.push("pelote");
    return ordre;
  }

  const api = { genererPatron, TECHNIQUES, techniquesDe, materiel };
  if (typeof module !== "undefined") module.exports = api; else root.Patron = api;
})(this);
