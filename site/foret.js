// La forêt en pixels et ses habitants, dessinés à la main sur un canvas.
window.Foret = (function () {
  const PAL = { o: "#d9793a", O: "#b85c28", w: "#f7ead6", k: "#1b1a1c", b: "#8a5d3f", B: "#5f3f2c", g: "#a7a29a", G: "#7d7870",
    c: "#d8b48a", p: "#e79a9f", y: "#f4c36a", r: "#b8475a", n: "#c78a50", N: "#9c6536" };
  // Tous regardent à droite. Les deux dernières images sont les pas.
  const BETES = {
    renard: { v: 9, corps: [
      "...............O...O..",
      "...............oO.oO..",
      "..ww...........ooooo..",
      ".wwoo.........ooooooo.",
      ".woooo........okoooko.",
      ".oooooo.ooooooowoooww.",
      "..ooooooooooooowwwkw..",
      "...ooooooooooooowww...",
      ".....oooooooooooo.....",
      ".....ooooooooowwo.....",
      ".....oooowwwwwwoo....."],
      pas: [[".....BB.BB....BB.BB...", ".....BB.BB....BB.BB..."], ["....BB...BB..BB...BB..", "....BB....B..BB....B.."]] },
    herisson: { v: 4, corps: [
      "....B.B.B.B.....",
      "..B.BBBBBBBB....",
      ".BBBbBBbBBbBB...",
      ".BBBBBbBBbBBBcc.",
      "BBbBBBBBBBBBccc.",
      "BBBBbBBbBBBcckcc",
      ".BBBBBBBBBcccccck",
      "..cccccccccccp.."],
      pas: [["...cc.....cc....."], ["..cc.....cc......"]] },
    lapin: { v: 8, saute: true, corps: [
      "........gg.gg..",
      "........gp.gp..",
      "........gp.gp..",
      "........gg.gg..",
      "........ggggg..",
      ".......ggkgggk.",
      "..ggggggggggpg.",
      ".gggggggggwww..",
      "wwggggggggww...",
      "wwggggggggw....",
      ".gGGggggggg...."],
      pas: [["..gGGg..gg.....", "..wwww..ww....."], [".GGg.....gg....", "ww........ww..."]] },
    ecureuil: { v: 13, corps: [
      "..NNN............",
      ".NnnnN......N.N..",
      "NnnnnnN.....nnn..",
      "NnnNnnN....nnknn.",
      "NnN.NnN....nnnnnk",
      ".N..NnN...nnnww..",
      "....NnNnnnnnww...",
      "...NnnnnnnnnwwNb.",
      "...Nnnnnnnnww....",
      "....Nnnnnnnww...."],
      pas: [["....NNN...NN.....", "....NNNN..NNN...."], ["...NNN.....NN....", "..NNN.......NN..."]] },
    ourson: { v: 5, corps: [
      "..............BB...BB.",
      "..............BbbbbbB.",
      ".....bbbbbbb..bbbbbbb.",
      "...bbbbbbbbbbbbkbbbkb.",
      "..bbbbbbbbbbbbbbccccb.",
      ".Bbbbbbbbbbbbbbbckkc..",
      ".bbbbbbbbbbbbrrrcccr..",
      ".bbbbbbbbbbbbbrrrrr...",
      ".bbbbbbbbbbbbbbrr.....",
      ".bbbbbbbbbbbbbbrr.....",
      ".bbbbbbbbbbbbbb......."],
      pas: [["..BBB.bbb..BBB.bbb....", "..BBB.bbb..BBB.bbb...."], [".BBB...bbbBBB...bbb...", ".BBB...bbbBBB...bbb..."]] },
  };
  const E = 4;                       // taille d'un pixel dessiné
  const cv = document.getElementById("foret"), cx = cv.getContext("2d");
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let L = 0, H = 0, decor, accueil = true, dernier = 0;

  function image(lignes) {
    const c = document.createElement("canvas");
    c.width = Math.max(...lignes.map((l) => l.length)); c.height = lignes.length;
    const x = c.getContext("2d");
    lignes.forEach((l, j) => [...l].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, j, 1, 1); } }));
    return c;
  }
  const betes = Object.values(BETES).map((b, i) => ({
    ...b, img: b.pas.map((p) => image([...b.corps, ...p])), x: 0.08 + i * 0.2, sens: i % 2 ? -1 : 1, pause: 0, saut: 0, t: i }));

  function hasard(graine) { return () => ((graine = (graine * 16807) % 2147483647) / 2147483647); }
  const solY = () => H - 9;

  function sapin(x, cxn, base, h, couleur) {
    x.fillStyle = "#4a3527"; x.fillRect(cxn - 1, base - 4, 3, 5);
    x.fillStyle = couleur;
    for (let j = 0; j < h; j++) {
      const etage = Math.max(6, Math.round(h / 4)), k = h > 40 ? 0.11 : 0.2, w = Math.round(j * k + ((j % etage) / etage) * h * k);
      x.fillRect(cxn - w, base - 4 - h + j, w * 2 + 1, 1);
    }
  }
  function champignon(x, a, b) { x.fillStyle = PAL.w; x.fillRect(a + 1, b - 2, 2, 3); x.fillStyle = PAL.r; x.fillRect(a, b - 4, 4, 2); x.fillRect(a + 1, b - 5, 2, 1); x.fillStyle = PAL.w; x.fillRect(a + 1, b - 4, 1, 1); }

  function dessinerDecor() {
    decor = document.createElement("canvas"); decor.width = L; decor.height = H;
    const x = decor.getContext("2d"), r = hasard(77), s = solY();
    if (accueil) {
      ["#22405a", "#2f5566", "#457069", "#6d8f73", "#a9b37e", "#e2c083"].forEach((c, i, t) => { x.fillStyle = c; x.fillRect(0, Math.floor((H * i) / t.length), L, H); });
      x.fillStyle = "#fbf0cf"; for (let i = 0; i < 45; i++) x.fillRect(Math.floor(r() * L), Math.floor(r() * H * 0.36), 1, 1);
      const mx = Math.floor(L * 0.82), my = Math.floor(H * 0.17);
      for (let j = -9; j <= 9; j++) { const w = Math.floor(Math.sqrt(90 - j * j)); x.fillRect(mx - w, my + j, w * 2, 1); }
      for (let a = -5; a < L + 8; a += 9 + r() * 8) sapin(x, Math.floor(a), s - 10, Math.floor(H * (0.28 + r() * 0.14)), "#4f7a69");
      for (let a = -5; a < L + 8; a += 13 + r() * 12) sapin(x, Math.floor(a), s - 4, Math.floor(H * (0.24 + r() * 0.16)), "#315a4b");
      x.fillStyle = "#264a3d"; x.fillRect(0, s - 7, L, 9);
      for (let a = 0; a < L; a += 5) x.fillRect(a, s - 8 - Math.floor(r() * 4), 5, 5);
      // la cabane
      const a = Math.floor(L * 0.2), b = s;
      x.fillStyle = "#6d4a35"; x.fillRect(a, b - 21, 34, 22);
      x.fillStyle = "#573927"; for (let j = 3; j < 22; j += 4) x.fillRect(a, b - 21 + j, 34, 1);
      x.fillStyle = "#8d3b48"; for (let j = 0; j < 13; j++) x.fillRect(a - 4 + j, b - 21 - j, 42 - j * 2, 1);
      x.fillStyle = "#57483f"; x.fillRect(a + 25, b - 37, 5, 11);
      x.fillStyle = PAL.y; x.fillRect(a + 5, b - 15, 9, 8); x.fillStyle = "#573927"; x.fillRect(a + 9, b - 15, 1, 8); x.fillRect(a + 5, b - 11, 9, 1);
      x.fillStyle = "#3f2a1e"; x.fillRect(a + 21, b - 14, 8, 15); x.fillStyle = PAL.y; x.fillRect(a + 27, b - 7, 1, 1);
    } else {
      for (let a = 4; a < L; a += 14 + r() * 26) sapin(x, Math.floor(a), s, Math.floor(H * (0.35 + r() * 0.35)), r() > 0.5 ? "#21392f" : "#1f3a32");
    }
    x.fillStyle = "#5d8250"; x.fillRect(0, s + 1, L, H);
    x.fillStyle = "#466843"; x.fillRect(0, s + 4, L, H);
    x.fillStyle = "#38563a"; for (let i = 0; i < L / 3; i++) x.fillRect(Math.floor(r() * L), s + 4 + Math.floor(r() * 5), 2, 1);
    x.fillStyle = "#86a566"; for (let a = 0; a < L; a += 2 + r() * 6) x.fillRect(Math.floor(a), s - Math.floor(r() * 2), 1, 2);
    for (let a = 12; a < L; a += 34 + r() * 55) champignon(x, Math.floor(a), s + 1);
  }
  function taille() {
    const b = cv.getBoundingClientRect();
    L = cv.width = Math.max(1, Math.round(b.width / E)); H = cv.height = Math.max(1, Math.round(b.height / E));
    dessinerDecor(); dessiner();
  }
  function dessiner() {
    cx.clearRect(0, 0, L, H); cx.drawImage(decor, 0, 0);
    for (const b of betes) {
      const marche = b.pause <= 0 && !calme.matches, f = marche ? Math.floor(b.t * (b.saute ? 3 : 5)) % 2 : 0, im = b.img[f];
      const y = solY() + 2 - im.height - (b.saute && f ? 2 : 0) - Math.round(Math.sin(Math.min(1, b.saut) * Math.PI) * 6);
      const px = Math.round(b.x * L);
      cx.save(); cx.translate(px, y);
      if (b.sens < 0) { cx.translate(im.width, 0); cx.scale(-1, 1); }
      cx.drawImage(im, 0, 0); cx.restore();
    }
  }
  function boucle(t) {
    requestAnimationFrame(boucle);
    const dt = Math.min(0.1, (t - dernier) / 1000);
    if (t - dernier < 50) return;
    dernier = t;
    if (calme.matches) return;
    for (const b of betes) {
      b.t += dt; if (b.saut > 0) b.saut = b.saut + dt * 2 > 1 ? 0 : b.saut + dt * 2;
      if (b.pause > 0) { b.pause -= dt; if (b.pause <= 0 && Math.random() < 0.35) b.sens *= -1; continue; }
      b.x += (b.sens * b.v * dt) / L;
      const large = b.img[0].width / L;
      if (b.x > 1 - large) b.sens = -1; else if (b.x < 0) b.sens = 1;
      else if (Math.random() < dt / 14) b.pause = 1.5 + Math.random() * 4;
    }
    dessiner();
  }
  new ResizeObserver(taille).observe(cv);
  calme.addEventListener("change", dessiner);
  taille(); requestAnimationFrame(boucle);
  return { lieu(estAccueil) { accueil = estAccueil; taille(); }, fete() { betes.forEach((b, i) => setTimeout(() => (b.saut = 0.01), i * 90)); } };
})();
