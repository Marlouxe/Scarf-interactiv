const test = require("node:test"), a = require("node:assert");
const { creerSauvegarde } = require("../sauvegarde.js");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
function monter(loc, extra = {}) {
  const x = { loc, ecrits: [], statuts: [], vus: [] };
  let t = 1000;
  x.s = creerSauvegarde({ local: { lire: () => x.loc, ecrire: (d) => (x.loc = { ...d }) }, moi: "A", delai: 5, patience: 30, horloge: () => ++t,
    distant: { ecouter: (d, e) => { x.recoit = d; x.casse = e; }, ecrire: async (d) => { if (extra.refuse) throw Error("non"); x.ecrits.push(d); } },
    surChangement: (e) => x.vus.push(e), surStatut: (s) => x.statuts.push(s) });
  return x;
}
test("n'écrase pas Firebase avant de l'avoir lu, et garde le temps tricoté", async () => {
  const x = monter({ taille: "S", fait: 2, secondes: 10, maj: 5 });
  x.s.changer({ secondes: 15 }); await pause(20); a.equal(x.ecrits.length, 0);
  x.recoit({ taille: "S", largeur: 45, fait: 50, mailles: 3, secondes: 900, maj: 500, par: "B" });
  a.equal(x.s.lire().fait, 50); a.equal(x.s.lire().secondes, 905);
});
test("envoie le local s'il est plus récent, ou si Firebase est vide", async () => {
  for (const d of [null, { fait: 1, maj: 5 }]) { const x = monter({ taille: "S", fait: 9, maj: 50 }); x.recoit(d); await pause(20); a.equal(x.ecrits[0].fait, 9); }
});
test("regroupe les clics et garde le dernier", async () => {
  const x = monter(null); x.recoit(null); for (let i = 1; i <= 8; i++) x.s.changer({ mailles: i }); await pause(25);
  a.equal(x.ecrits.length, 1); a.equal(x.ecrits[0].mailles, 8); a.equal(x.loc.mailles, 8);
});
test("suit un autre écran, ignore ses propres échos", () => {
  const x = monter(null); x.recoit(null); x.recoit({ fait: 7, maj: 9e9, par: "A" }); a.equal(x.s.lire().fait, 0);
  x.recoit({ fait: 7, maj: 9e9, par: "B" }); a.equal(x.s.lire().fait, 7);
});
test("si Firebase refuse, tout reste sur l'ordinateur", async () => {
  const x = monter(null, { refuse: true }); x.recoit(null); x.s.changer({ fait: 4 }); await pause(20);
  a.equal(x.loc.fait, 4); a.equal(x.statuts.at(-1), "erreur");
});
test("prévient quand Firebase ne répond pas, puis se rétablit", async () => {
  const x = monter({ taille: "S", fait: 3, maj: 5 }); await pause(50); a.equal(x.statuts.at(-1), "erreur");
  x.recoit(null); await pause(60); a.equal(x.statuts.at(-1), "ok"); a.equal(x.ecrits[0].fait, 3);
});
test("la note est gardée et envoyée, et une vieille fiche sans note marche", async () => {
  const x = monter({ taille: "S", fait: 2, maj: 5 }); a.equal(x.s.lire().note, ""); x.recoit(null);
  x.s.changer({ note: "reprendre au rang 3" }); await pause(20); a.equal(x.loc.note, "reprendre au rang 3"); a.equal(x.ecrits.at(-1).note, "reprendre au rang 3");
});
