const test = require("node:test"), a = require("node:assert");
const { genererPatron, TECHNIQUES, techniquesDe } = require("../site/patron.js");
const CONSOMME = (e) => e.gestes.filter((g) => g.k !== "reprise").reduce((s, g) => s + g.n, 0);
for (const [t, bloc, x] of [["S", 6, 1], ["M", 8, 2], ["L", 10, 3]]) for (const N of [45, 43, 48])
  test(`${t} ${N}`, () => {
    const { etapes, rangs, avancement } = genererPatron(t, N);
    a.equal(rangs, 6 + (N - 6) * bloc + 33 + 12 + 12 + 10 + 10 + 12 + 12 + 34 + 3 + 2 * x + (N - 7) * bloc + 6);
    const R = etapes.slice(0, rangs);
    for (const e of R) {
      a.equal(CONSOMME(e), e.avant, `rang ${e.num} ${e.type}`);
      if (["aug2","aug1","dim1","dim2","dim3","attente"].includes(e.type)) a.equal(e.cote, "envers");
      if (["augFin","dimFin","toutEnd","reprise","rabat"].includes(e.type)) a.equal(e.cote, "endroit");
      for (const k of techniquesDe(e)) a.ok(TECHNIQUES[k], k);
    }
    // nombres de mailles annoncés par le patron à la fin de chaque partie
    const fin = {}; R.forEach((e) => (fin[e.partie] = e.apres));
    a.deepEqual(Object.values(fin), [6, N, N-3, N-3, N-6, N-12, N-22, N-12, N-6, N-3, N-3, N, N, 7, 0]);
    a.equal(avancement.length, etapes.length + 1); a.equal(avancement[0], 0); a.ok(Math.abs(avancement.at(-1) - 1) < 1e-9);
  });
