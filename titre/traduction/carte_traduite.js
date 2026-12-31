/*
 * carte_traduite.js — une carte de Croze en français, peinte dans le navigateur.
 *
 * Rien n'est fabriqué d'avance. On part de SA carte anglaise : on efface son texte avec le parchemin vierge
 * (le même pour toutes ses cartes, embarqué ici), puis on pose le français au même endroit, au même corps, dans
 * sa police (Radley), avec SES icônes découpées dans SA carte. Le nom, l'image, le portrait, le filet et les
 * lignes qui ne changent pas (« +4 WIS ») ne sont jamais touchés.
 *
 *   await CarteTraduite.polices('polices/');                          // une fois : Radley romain et italique
 *   var e = CarteTraduite.entrees(liste, 'loot', carte);              // liste = fr/cartes.json, carte = l'objet de la donnée
 *   if (e) CarteTraduite.peindre(canevas, imageAnglaise, e, 'loot');  // e === null : un texte manque ou a changé -> l'anglaise
 *
 * Une entrée : { id, sorte, champ, en, txt, pose }. `txt` est la phrase nue. `pose` dit où la peindre :
 *   efface : [[x, y, l, h]…]             les zones de texte anglais à effacer
 *   icones : [[x, y, l, h, d]…]          les icônes à reprendre dans l'image ; d = hauteur de leur centre sur la ligne
 *   lignes : [[x, y, corps, 'c'|'g', texte, interlettrage?]…]   y = ligne de base ; c = centré sur x, g = calé à gauche
 * Tout est mesuré dans un repère commun de 1024 x 1536. Balises du texte :
 *   ~italique~   _souligné_   {1} ou {1|mot} l'icône n° 1 (le mot n'est que pour `txt`)   <Rare> mot en couleur
 *   <#7dd956:mot> couleur donnée   → ↺ ✦ ✧ signes dessinés (Radley ne les a pas)
 * Une carte neuve, ou dont l'anglais a changé, n'a pas encore de français : `entrees` rend null et on montre la carte anglaise.
 */
(function (racine) {
  'use strict';
  /* image -> repère commun : largeur, hauteur attendues, marge rognée. */
  var FORMAT = { loot: [1004, 10], mob: [1024, 0], tile: [1024, 0], trap: [1024, 0], quest: [1024, 0] };
  var PARCHEMIN = { x: 70, y: 920, l: 884, h: 490 };
  var LETTRE = 0.035, ENCRE = '#130f0b';
  var TEINTES = { 'Common': '#ffffff', 'Unco': '#bdf08a', 'Uncommon': '#bdf08a', 'Rare': '#1f62c9', 'Epic': '#6a2fd0', 'Legendary': '#ff9048', 'Secret': '#c8202f',
    'Sub-Boss': '#f59a96', 'Boss': '#e8413a', 'Astragor': '#e8413a', 'Gladiator': '#e8413a', 'Frost Wyvern': '#e8413a', 'Bad Fairy': '#f59a96', 'Good Fairy': '#f59a96',
    'Coffin': '#f7e06a', 'Coffins': '#f7e06a', 'Treasure Pile': '#f7e06a', 'Marvelous Chest': '#f7e06a', 'Rusty Key': '#ffffff' };
  /* Le parchemin vierge, tiré de 150 de ses cartes (884 x 490). */
  var VIERGE = 'data:image/webp;base64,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';

  /* ---------- le texte ---------- */
  var mesureur = null, avances = {};
  function toile(l, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(l)); c.height = Math.max(1, Math.round(h)); return c; }
  function police(corps, ital) { return (ital ? 'italic ' : '') + corps + 'px "Radley Carte"'; }
  function avance(ch, ital) {
    var k = (ital ? 'i' : 'r') + ch;
    if (avances[k] === undefined) {
      if (!mesureur) mesureur = toile(8, 8).getContext('2d');
      mesureur.font = police(200, ital); avances[k] = mesureur.measureText(ch).width / 200;
    }
    return avances[k];
  }
  /* Les signes que Radley n'a pas, tracés sur la ligne de base, dans un carré d'un cadratin. */
  var SIGNES = {
    '→': { l: 0.98, trace: function (c) { c.lineWidth = 0.052; c.beginPath(); c.moveTo(0.03, -0.3); c.lineTo(0.93, -0.3); c.moveTo(0.73, -0.47); c.quadraticCurveTo(0.8, -0.35, 0.94, -0.3); c.quadraticCurveTo(0.8, -0.25, 0.73, -0.13); c.stroke(); } },
    '✦': { l: 0.86, trace: function (c) { etoile(c); c.fill(); } },
    '✧': { l: 0.84, trace: function (c) { c.lineWidth = 0.045; etoile(c); c.stroke(); } },
    '≥': { l: 0.62, trace: function (c) { c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.08, -0.54); c.lineTo(0.5, -0.36); c.lineTo(0.08, -0.18); c.moveTo(0.5, -0.2); c.lineTo(0.08, -0.02); c.stroke(); } },
    '↺': { l: 0.66, trace: function (c) { c.lineWidth = 0.055; c.beginPath(); c.arc(0.31, -0.27, 0.235, -0.5, Math.PI * 1.02); c.stroke(); c.beginPath(); c.moveTo(0.29, -0.66); c.lineTo(0.55, -0.63); c.lineTo(0.42, -0.41); c.closePath(); c.fill(); } }
  };
  function etoile(c) {
    var x = 0.41, y = -0.34, r = 0.385, q = 0.1;
    c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + q, y - q, x + r, y); c.quadraticCurveTo(x + q, y + q, x, y + r);
    c.quadraticCurveTo(x - q, y + q, x - r, y); c.quadraticCurveTo(x - q, y - q, x, y - r); c.closePath();
  }
  /* Une ligne balisée -> la suite de ses signes : { c, i(talique), s(ouligné), t(einte) } ou { ico }. */
  function lis(texte) {
    var out = [], i = 0, ital = false, soul = false, teinte = null, m;
    while (i < texte.length) {
      var ch = texte[i], reste = texte.slice(i);
      if (ch === '~') { ital = !ital; i += 1; continue; }
      if (ch === '_') { soul = !soul; i += 1; continue; }
      if ((m = /^\{(\d+)(?:\|([^}]*))?\}/.exec(reste))) { out.push({ ico: Number(m[1]), mot: m[2] || '' }); i += m[0].length; continue; }
      if ((m = /^<(?:(#[0-9a-f]{6}|reaction):)?/.exec(reste))) {
        teinte = m[1] || TEINTES[reste.slice(1, reste.indexOf('>'))] || ENCRE; i += m[0].length; continue;
      }
      if (ch === '>') { teinte = null; i += 1; continue; }
      out.push({ c: ch === '\u00a0' || ch === '\u202f' ? ' ' : ch, i: ital, s: soul, t: teinte }); i += 1;
    }
    return out;
  }
  /* La phrase nue d'une ligne balisée (ce que `txt` doit dire). */
  function nu(texte) {
    return texte.replace(/\{\d+(?:\|([^}]*))?\}/g, function (m, a) { return a || ''; }).replace(/<(?:(?:#[0-9a-f]{6}|reaction):)?([^>]*)>/g, '$1')
      .replace(/[~_↺✦✧]/g, '').replace(/→/g, '->').replace(/ {2,}/g, ' ').replace(/ ([.,])/g, '$1').trim();
  }
  function largeurDe(g, corps, lettre, icones) {
    if (g.ico) return icones[g.ico - 1] ? icones[g.ico - 1][2] + 0.06 * corps : 0;
    return ((SIGNES[g.c] ? SIGNES[g.c].l : avance(g.c, g.i)) + lettre) * corps;
  }
  function largeur(texte, corps, lettre, icones) {
    var g = lis(texte), l = 0; for (var i = 0; i < g.length; i += 1) l += largeurDe(g[i], corps, lettre, icones || []);
    return l - lettre * corps;
  }

  /* ---------- le parchemin ---------- */
  /* Neuf couleurs mêlées + 1 : de quoi passer du parchemin brun au rose d'un piège ou au bleu d'une quête. */
  function traits(r, v, b, f) { f[0] = r; f[1] = v; f[2] = b; f[3] = r * r; f[4] = v * v; f[5] = b * b; f[6] = r * v; f[7] = v * b; f[8] = r * b; f[9] = 1; return f; }
  function resous(A, B) {                       // moindres carrés : A (10x10), B (10x3) -> 10x3 ; pivot partiel
    var n = 10, i, j, k, p, t;
    for (i = 0; i < n; i += 1) {
      p = i; for (j = i + 1; j < n; j += 1) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      t = A[i]; A[i] = A[p]; A[p] = t; t = B[i]; B[i] = B[p]; B[p] = t;
      for (j = i + 1; j < n; j += 1) {
        t = A[j][i] / A[i][i]; if (t === 0) continue;
        for (k = i; k < n; k += 1) A[j][k] -= t * A[i][k]; for (k = 0; k < 3; k += 1) B[j][k] -= t * B[i][k];
      }
    }
    for (i = n - 1; i >= 0; i -= 1) for (k = 0; k < 3; k += 1) { t = B[i][k]; for (j = i + 1; j < n; j += 1) t -= A[i][j] * B[j][k]; B[i][k] = t / A[i][i]; }
    return B;
  }
  /* Le vierge accordé à CETTE carte : même place (au pixel), même teinte. Rend le parchemin sans aucune encre. */
  function accorde(carte, vierge, l, h) {
    var c = carte.data, v = vierge.data, f = [], i, j, k, x, y, p, q, dx = 0, dy = 0, mieux = Infinity;
    // le cadre donne le décalage : la carte peut être exportée à quelques pixels près
    for (var ey = -6; ey <= 6; ey += 1) for (var ex = -7; ex <= 7; ex += 1) {
      var e = 0, n = 0;
      for (y = 8; y < h - 8; y += 9) for (x = 9; x < l - 9; x += (y < h * 0.07 || y > h * 0.88) ? 5 : l - 40) {
        p = (y * l + x) * 4; q = ((y + ey) * l + x + ex) * 4; if (y + ey < 0 || y + ey >= h || x + ex < 0 || x + ex >= l) continue;
        e += Math.min(60, Math.abs((c[q] + c[q + 1] + c[q + 2] > 170 ? 200 : 0) - (v[p] + v[p + 1] + v[p + 2] > 170 ? 200 : 0))); n += 1;
      }
      e = e / n + 0.02 * (Math.abs(ex) + Math.abs(ey)); if (e < mieux) { mieux = e; dx = ex; dy = ey; }
    }
    var pts = [], pas = Math.max(2, Math.round(l / 260));
    for (y = Math.round(h * 0.05); y < h * 0.91; y += pas) for (x = Math.round(l * 0.035); x < l * 0.96; x += pas) {
      if (x + dx < 0 || y + dy < 0 || x + dx >= l || y + dy >= h) continue;
      pts.push((y * l + x) * 4, ((y + dy) * l + x + dx) * 4, 1);
    }
    var C = null, seuils = [70, 45, 30, 22];
    for (k = 0; k < 4; k += 1) {
      var A = [], B = []; for (i = 0; i < 10; i += 1) { A.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); B.push([0, 0, 0]); }
      for (i = 0; i < pts.length; i += 3) {
        p = pts[i]; q = pts[i + 1]; traits(v[p] / 255, v[p + 1] / 255, v[p + 2] / 255, f);
        if (C) { var ec = 0; for (j = 0; j < 3; j += 1) { var s = 0; for (var u = 0; u < 10; u += 1) s += f[u] * C[u][j]; ec = Math.max(ec, Math.abs(s - c[q + j])); } if (ec > seuils[k - 1]) continue; }
        for (j = 0; j < 10; j += 1) { for (u = 0; u < 10; u += 1) A[j][u] += f[j] * f[u]; B[j][0] += f[j] * c[q]; B[j][1] += f[j] * c[q + 1]; B[j][2] += f[j] * c[q + 2]; }
      }
      for (i = 0; i < 10; i += 1) A[i][i] += 1e-5; C = resous(A, B);
    }
    var Q = new Float32Array(l * h * 3), D = new Float32Array(l * h);
    for (y = 0; y < h; y += 1) for (x = 0; x < l; x += 1) {
      var xv = Math.min(l - 1, Math.max(0, x - dx)), yv = Math.min(h - 1, Math.max(0, y - dy)); p = (yv * l + xv) * 4; i = y * l + x;
      traits(v[p] / 255, v[p + 1] / 255, v[p + 2] / 255, f); var d = 0;
      for (j = 0; j < 3; j += 1) {
        s = f[0] * C[0][j] + f[1] * C[1][j] + f[2] * C[2][j] + f[3] * C[3][j] + f[4] * C[4][j] + f[5] * C[5][j] + f[6] * C[6][j] + f[7] * C[7][j] + f[8] * C[8][j] + C[9][j];
        Q[i * 3 + j] = s; d = Math.max(d, Math.abs(s - c[i * 4 + j]));
      }
      D[i] = d;
    }
    retouche(c, Q, D, l, h);
    return { fond: Q, ecart: D, filet: filet(c, D, l, h) };
  }
  /* Le filet : les rangées sombres sur presque toute la largeur, et leur couleur. Une ligne effacée qui le touche ne le coupe pas. */
  function filet(c, D, l, h) {
    var x0 = Math.round(l * 0.12), x1 = Math.round(l * 0.88), F = { y: [], c: [], x0: x0, x1: x1 }, x, y, j;
    for (y = Math.round(h * 0.57); y < h * 0.64; y += 1) {
      var n = 0, R = [[], [], []]; for (x = x0; x < x1; x += 1) if (D[y * l + x] > 22) n += 1;
      if (n < (x1 - x0) * 0.8) continue;
      for (x = x0; x < x1; x += 3) for (j = 0; j < 3; j += 1) R[j].push(c[(y * l + x) * 4 + j]);
      F.y.push(y); F.c.push(R.map(function (v) { v.sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }));
    }
    if (!F.y.length) return null;
    var m = F.y[F.y.length >> 1]; while (F.x0 > 1 && D[m * l + F.x0 - 1] > 22) F.x0 -= 1; while (F.x1 < l - 1 && D[m * l + F.x1] > 22) F.x1 += 1;
    return F;
  }
  /* Sa carte n'a pas partout la même tache que le vierge : l'écart moyen des pixels sans encre, lissé, corrige le fond. */
  function retouche(c, Q, D, l, h) {
    var m = 4, gl = Math.ceil(l / m), gh = Math.ceil(h / m), N = new Float32Array(gl * gh), R = [new Float32Array(gl * gh), new Float32Array(gl * gh), new Float32Array(gl * gh)], x, y, j, g, i;
    for (y = 0; y < h; y += 1) for (x = 0; x < l; x += 1) { i = y * l + x; if (D[i] >= 26) continue; g = (y / m | 0) * gl + (x / m | 0); N[g] += 1; for (j = 0; j < 3; j += 1) R[j][g] += c[i * 4 + j] - Q[i * 3 + j]; }
    [N, R[0], R[1], R[2]].forEach(function (T) { flou(T, gl, gh, 5); flou(T, gl, gh, 3); });
    for (y = 0; y < h; y += 1) for (x = 0; x < l; x += 1) {
      g = (y / m | 0) * gl + (x / m | 0); if (N[g] < 1.2) continue; i = y * l + x; var d = 0;
      for (j = 0; j < 3; j += 1) { Q[i * 3 + j] += R[j][g] / N[g]; d = Math.max(d, Math.abs(Q[i * 3 + j] - c[i * 4 + j])); }
      D[i] = d;
    }
  }
  function flou(T, l, h, r) {                    // moyenne glissante, en largeur puis en hauteur
    var ligne = new Float32Array(Math.max(l, h) + 1), x, y, a, b;
    for (y = 0; y < h; y += 1) { ligne[0] = 0; for (x = 0; x < l; x += 1) ligne[x + 1] = ligne[x] + T[y * l + x]; for (x = 0; x < l; x += 1) { a = Math.max(0, x - r); b = Math.min(l, x + r + 1); T[y * l + x] = (ligne[b] - ligne[a]) / (2 * r + 1); } }
    for (x = 0; x < l; x += 1) { ligne[0] = 0; for (y = 0; y < h; y += 1) ligne[y + 1] = ligne[y] + T[y * l + x]; for (y = 0; y < h; y += 1) { a = Math.max(0, y - r); b = Math.min(h, y + r + 1); T[y * l + x] = (ligne[b] - ligne[a]) / (2 * r + 1); } }
  }

  /* ---------- peindre ---------- */
  var vierge = null, prets = null;
  /* Une fois au démarrage : la police (dossier des deux .ttf) et le parchemin. */
  function polices(dossier) {
    if (prets) return prets;
    var f = [['Radley-Regular.ttf', 'normal'], ['Radley-Italic.ttf', 'italic']].map(function (p) {
      var face = new FontFace('Radley Carte', 'url(' + (dossier || 'polices/') + p[0] + ')', { style: p[1] });
      return face.load().then(function (x) { document.fonts.add(x); });
    });
    f.push(new Promise(function (ok, non) { var i = new Image(); i.onload = function () { vierge = i; ok(); }; i.onerror = non; i.src = VIERGE; }));
    prets = Promise.all(f); return prets;
  }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  /* Efface l'encre d'une zone : seuls les pixels qui diffèrent du vierge (et leurs voisins) sont remplacés. */
  function efface(img, bande, z, l, h) {
    var x0 = borne(Math.floor(z[0]), 0, l), y0 = borne(Math.floor(z[1]), 0, h), x1 = borne(Math.ceil(z[0] + z[2]), 0, l), y1 = borne(Math.ceil(z[1] + z[3]), 0, h), w = x1 - x0, k = y1 - y0, x, y, i, j;
    if (w < 1 || k < 1) return;
    var M = new Float32Array(w * k);
    for (y = 0; y < k; y += 1) for (x = 0; x < w; x += 1) M[y * w + x] = bande.ecart[(y + y0) * l + x + x0] > 20 ? 1 : 0;
    flou(M, w, k, 3); for (i = 0; i < M.length; i += 1) M[i] = M[i] > 0.015 ? 1 : 0; flou(M, w, k, 1);
    for (y = 0; y < k; y += 1) for (x = 0; x < w; x += 1) {
      var a = M[y * w + x]; if (a <= 0) continue; i = (y + y0) * l + x + x0;
      for (j = 0; j < 3; j += 1) img.data[i * 4 + j] = img.data[i * 4 + j] * (1 - a) + bande.fond[i * 3 + j] * a;
    }
    var F = bande.filet; if (F) F.y.forEach(function (r, n) { if (r < y0 || r >= y1) return; for (x = Math.max(x0, F.x0); x < Math.min(x1, F.x1); x += 1) for (j = 0; j < 3; j += 1) img.data[(r * l + x) * 4 + j] = F.c[n][j]; });
  }
  /* Le bas de la carte, noir et uni : on tire le fond entre le dessus et le dessous du mot. */
  function effaceNoir(ctx, z) {
    var x0 = Math.floor(z[0]), y0 = Math.floor(z[1]), w = Math.ceil(z[2]), h = Math.ceil(z[3]), d = ctx.getImageData(x0, y0, w, h), c = d.data, x, y, j, a, b;
    var haut = [], bas = [];
    for (x = 0; x < w; x += 1) { haut.push([0, 0, 0]); bas.push([0, 0, 0]); for (y = 0; y < 3; y += 1) for (j = 0; j < 3; j += 1) { haut[x][j] += c[(y * w + x) * 4 + j] / 3; bas[x][j] += c[((h - 1 - y) * w + x) * 4 + j] / 3; } }
    for (y = 0; y < h; y += 1) for (x = 0; x < w; x += 1) for (j = 0; j < 3; j += 1) { a = y / (h - 1); b = haut[x][j] * (1 - a) + bas[x][j] * a; c[(y * w + x) * 4 + j] = b + ((x * 7 + y * 13) % 3 - 1) * 0.7; }
    ctx.putImageData(d, x0, y0);
  }
  /* Une icône : son rectangle dans la carte, opaque là où elle diffère du parchemin. */
  function decoupe(img, bande, z, l, h) {
    var x0 = borne(Math.floor(z[0]) - 2, 0, l), y0 = borne(Math.floor(z[1]) - 2, 0, h), x1 = borne(Math.ceil(z[0] + z[2]) + 2, 0, l), y1 = borne(Math.ceil(z[1] + z[3]) + 2, 0, h), w = x1 - x0, k = y1 - y0;
    var t = toile(w, k), c = t.getContext('2d', { willReadFrequently: true }), o = c.createImageData(w, k), x, y, i, p, j;
    for (y = 0; y < k; y += 1) for (x = 0; x < w; x += 1) {
      i = (y + y0) * l + x + x0; p = (y * w + x) * 4; for (j = 0; j < 3; j += 1) o.data[p + j] = img.data[i * 4 + j];
      o.data[p + 3] = 255 * borne((bande.ecart[i] - 14) / 26, 0, 1);
    }
    c.putImageData(o, 0, 0); return { t: t, dx: x0 - z[0], dy: y0 - z[1] };
  }
  /* Une ligne, posée dans un contexte déjà au repère commun. `poseIcone(n, x, y)` reçoit le coin haut gauche. */
  function ligne(ctx, lg, icones, poseIcone) {
    var x = lg[0], y = lg[1], corps = lg[2], lettre = lg[5] === undefined ? LETTRE : lg[5], g = lis(lg[4]), i, w;
    if (lg[3] === 'c') x -= largeur(lg[4], corps, lettre, icones) / 2;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    for (i = 0; i < g.length; i += 1) {
      w = largeurDe(g[i], corps, lettre, icones);
      if (g[i].ico) { var ic = icones[g[i].ico - 1]; if (ic) poseIcone(g[i].ico - 1, x + 0.03 * corps, y - (ic[4] === undefined ? 0.33 * corps : ic[4]) - ic[3] / 2); x += w; continue; }
      var t = g[i].t || ENCRE;
      if (t === 'reaction') { var a = i, b = i; while (a > 0 && g[a - 1].t === t) a -= 1; while (b < g.length - 1 && g[b + 1].t === t) b += 1; t = melange([15, 12, 78], [58, 50, 205], b > a ? (i - a) / (b - a) : 0); }
      ctx.fillStyle = t; ctx.strokeStyle = t;
      if (SIGNES[g[i].c]) { ctx.save(); ctx.translate(x, y); ctx.scale(corps, corps); SIGNES[g[i].c].trace(ctx); ctx.restore(); }
      else { ctx.font = police(corps, g[i].i); ctx.fillText(g[i].c, x, y); }
      if (g[i].s) ctx.fillRect(x, y + 0.09 * corps, w, 0.05 * corps);
      x += w;
    }
  }
  function melange(a, b, k) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }

  /* 953 — chaque ligne a-t-elle toute son encre ? Par lettre et par cadratin carré, les 511 cartes en posent au moins 0,064 ; une ligne à moitié perdue tombe dessous. */
  var ENCRE_MIN = 0.05;
  function encre(D, L, lg, icones, z, o, oy) {
    var lettre = lg[5] === undefined ? LETTRE : lg[5], w = largeur(lg[4], lg[2], lettre, icones), n = lis(lg[4]).filter(function (c) { return !c.ico && c.c !== ' '; }).length;
    var x0 = Math.max(0, Math.floor((lg[0] - (lg[3] === 'c' ? w / 2 : 0) - o) * z)), x1 = Math.min(L, Math.ceil(x0 + w * z)), y0 = Math.floor((lg[1] - 0.75 * lg[2] - o) * z - oy), y1 = Math.ceil((lg[1] + 0.25 * lg[2] - o) * z - oy), a = 0, x, y;
    if (n === 0) return 1;
    for (y = Math.max(0, y0); y < y1; y += 1) for (x = x0; x < x1; x += 1) a += D[(y * L + x) * 4 + 3] || 0;
    return a / 255 / n / (lg[2] * z * lg[2] * z);
  }
  function toutesLà(g, haut, tracees, z, o, oy) {
    var D = g.getImageData(0, 0, haut.width, haut.height).data;
    return tracees.every(function (t) { return encre(D, haut.width, t[0], t[1], z, o, oy) >= ENCRE_MIN; });
  }

  function sousLePlat(z) { return z[1] + z[3] / 2 > 1408; }     // la ligne du bas, sur le noir du cadre

  function peindre(canevas, image, entrees, sorte) {
    if (!vierge) throw new Error('CarteTraduite.polices() n’a pas fini de charger');
    entrees = [].concat(entrees || []); var fmt = FORMAT[sorte]; if (!fmt || !entrees.length || entrees.some(function (e) { return !e.pose; })) return false;
    var W = image.naturalWidth || image.width, H = image.naturalHeight || image.height, k = W / fmt[0], o = fmt[1];
    canevas.width = W; canevas.height = H; var ctx = canevas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0, W, H);
    var R = function (z) { return [(z[0] - o) * k, (z[1] - o) * k, z[2] * k, z[3] * k]; };
    var X = Math.round((PARCHEMIN.x - o) * k), Y = Math.round((PARCHEMIN.y - o) * k), l = Math.round(PARCHEMIN.l * k), h = Math.round(PARCHEMIN.h * k);
    var t = toile(l, h).getContext('2d', { willReadFrequently: true }); t.imageSmoothingQuality = 'high'; t.drawImage(vierge, 0, 0, l, h);
    var img = ctx.getImageData(X, Y, l, h), bande = accorde(img, t.getImageData(0, 0, l, h), l, h), local = function (z) { z = R(z); return [z[0] - X, z[1] - Y, z[2], z[3]]; };
    var poses = entrees.map(function (e) { return e.pose; }), sprites = [];
    poses.forEach(function (p) { sprites.push((p.icones || []).map(function (z) { return decoupe(img, bande, local(z), l, h); })); });
    poses.forEach(function (p) { (p.efface || []).forEach(function (z) { if (!sousLePlat(z)) efface(img, bande, local(z), l, h); }); });
    ctx.putImageData(img, X, Y);
    poses.forEach(function (p) { (p.efface || []).forEach(function (z) { if (sousLePlat(z)) effaceNoir(ctx, R(z)); }); });
    // le texte est tracé deux fois plus grand puis réduit : les lettres tombent juste, même entre deux pixels
    // 953 : dans la mémoire du processeur (`willReadFrequently`), jamais sur la carte graphique, qui a perdu des lettres chez Croze (« bug the arena FR pas traduite »)
    var S = 2, haut = toile(W * S, Math.ceil(H * 0.42) * S), oy = H - Math.ceil(H * 0.42), g = haut.getContext('2d', { willReadFrequently: true }), vus = {}, tracees = [];
    g.setTransform(k * S, 0, 0, k * S, -o * k * S, (-o * k - oy) * S);
    poses.forEach(function (p, n) {
      (p.lignes || []).forEach(function (lg) {
        var cle = lg.join('|'); if (vus[cle]) return; vus[cle] = 1;
        tracees.push([lg, p.icones || []]);
        ligne(g, lg, p.icones || [], function (i, x, y) { var s = sprites[n][i]; ctx.drawImage(s.t, Math.round((x - o) * k + s.dx), Math.round((y - o) * k + s.dy)); });
      });
    });
    if (!toutesLà(g, haut, tracees, k * S, o, oy * S)) return false;                      // une ligne a perdu ses lettres : la carte anglaise reste, et rien n’est rangé
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(haut, 0, 0, haut.width, haut.height, 0, oy, W, haut.height / S);
    return true;
  }

  /* ---------- retrouver le français d'une carte ---------- */
  var RARETE = { COMMON: 'Common', UNCOMMON: 'Unco', RARE: 'Rare', EPIC: 'Epic', LEGENDARY: 'Legendary' };
  var CASE = { TRAP: 'Trap', MOB: 'Mob', CHEST: 'Chest', SUBBOSS: 'Sub-Boss', BOSS: 'Boss', COFFIN: 'Coffin', TREASURE_PILE: 'Treasure Pile', RELIQUARY: 'Reliquary', LARGE_CHEST: 'L. Chest' };
  /* La table d'exploration n'est pas un texte dans la donnée : on l'écrit comme sur le carton, « 1-2 : Trap | 3-6 : Mob ». */
  function tableEcrite(t) {
    var out = [], n, a, c, fois;
    for (n = 1; n <= 6; n += 1) {
      c = t[n]; if (!c) return null; fois = (c.count || 1) > 1 ? ' x' + c.count : '';
      if (c.kind === 'HEAL') a = 'Heal ' + c.amount;
      else if (c.kind === 'LOOT') a = c.slot === 'CONSUMABLE' ? 'random consumable' : c.slot === 'PLATE' ? 'Random Plate Gear' : (c.countDice ? c.countDice + ' ' : '') + RARETE[c.rarity] + fois;
      else a = CASE[c.kind] + fois;
      if (out.length && out[out.length - 1].a === a) out[out.length - 1].z = n; else out.push({ d: n, z: n, a: a });
    }
    return out.map(function (x) { return (x.d === x.z ? x.d : x.d + '-' + x.z) + ' : ' + x.a; }).join(' | ');
  }
  /* Tous les textes anglais d'une carte de la donnée : { champ: texte }. */
  function anglais(carte, sorte) {
    var T = {}, met = function (k, v) { if (typeof v === 'string' && v) T[k] = v; };
    if (sorte === 'mob') { (carte.attacks || []).forEach(function (a, n) { met('attacks.' + n + '.text', a.text); }); met('passive.text', carte.passive && carte.passive.text); met('lootText', carte.lootText); return T; }
    if (sorte === 'tile') { met('entryText', carte.entryText); met('interaction.text', carte.interaction && carte.interaction.text); if (carte.explorationTable) met('explorationTable', tableEcrite(carte.explorationTable)); return T; }
    met('text', carte.text); if (sorte === 'quest') { met('restriction', carte.restriction); met('precision', carte.precision); } return T;
  }
  var tri = null;
  /* Les entrées d'UNE carte, prêtes pour `peindre`. null si un texte manque ou si l'anglais n'est plus celui qu'on a traduit. */
  function entrees(liste, sorte, carte) {
    if (!tri || tri.liste !== liste) { tri = { liste: liste, par: {} }; liste.forEach(function (e) { var k = e.sorte + '/' + e.id; (tri.par[k] = tri.par[k] || []).push(e); }); }
    var E = tri.par[sorte + '/' + carte.id], T = anglais(carte, sorte), vus = {}, k; if (!E) return null;
    for (k = 0; k < E.length; k += 1) { if (!E[k].pose) return null; vus[E[k].champ] = 1; if (T[E[k].champ] !== undefined && T[E[k].champ] !== E[k].en) return null; }
    for (k in T) if (!vus[k]) return null;
    return E;
  }

  racine.CarteTraduite = { polices: polices, entrees: entrees, peindre: peindre, nu: nu, largeur: largeur };
})(typeof window !== 'undefined' ? window : globalThis);
