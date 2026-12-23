/*
 * borne.js — LA BORNE HI-SCORE (S1584 · note 426 = 412 ②, le moteur 308 ② est livré).
 *
 * Phrase de Croze (R3) : « je clique HI-SCORE : je vois la borne et ses scores avant tout ;
 * PLAY m'emmène ensuite au choix du perso. »
 *
 * Le classement vient du SERVEUR (`GET /hiscore?periode=tout|jour|semaine`, palier 1011 /
 * 1049 : rang implicite, pseudo, tablier, personnage, score, sortie, tours, date). L'écran
 * ne calcule rien : il lit, il trie dans l'ordre reçu, il peint. Sans compte ou sans
 * réseau, la borne le dit et PRESS START reste là.
 *
 * window.LLBorne.ouvre(lancer) — `lancer` est le geste d'avant (la partie HI-SCORE).
 */
(function () {
  'use strict';
  var CSS = '' +
    '#borne{position:fixed;inset:0;z-index:9000;background:radial-gradient(ellipse at 50% 30%,#1b0f0c 0%,#060505 70%);' +
    'display:flex;flex-direction:column;align-items:center;color:#e9e4d8;font-family:"Alegreya",Georgia,serif}' +
    '#borne .bn-titre{margin:4vh 0 0;font:900 max(40px,9vh)/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.08em;' +
    'color:#f0c95a;text-shadow:0 0 18px rgba(240,201,90,.55),0 0 2px #fff}' +
    '#borne .bn-sous{margin:1vh 0 2vh;font:700 max(14px,2vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.3em;color:#a39a8a}' +
    '#borne .bn-periodes{display:flex;gap:10px;margin-bottom:2vh}' +
    '#borne button{all:unset;cursor:pointer;font:900 max(16px,2.2vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;' +
    'text-transform:uppercase;padding:1vh 1.4vw;border:2px solid rgba(233,228,216,.25);color:#cfc6b4}' +
    '#borne button.on{border-color:#f0c95a;color:#f0c95a}' +
    '#borne .bn-cadre{position:relative;width:min(1100px,92vw);flex:1;min-height:0;overflow:hidden;border-top:2px solid rgba(240,201,90,.35);' +
    'border-bottom:2px solid rgba(240,201,90,.35);-webkit-mask-image:linear-gradient(transparent,#000 6%,#000 94%,transparent)}' +
    '#borne .bn-liste{position:absolute;left:0;right:0;top:0}' +
    '#borne .bn-liste.defile{animation:bnDefile var(--duree,30s) linear 3s infinite}' +
    '#borne .bn-cadre:hover .bn-liste.defile{animation-play-state:paused}' +
    '@keyframes bnDefile{from{transform:translateY(0)}to{transform:translateY(-50%)}}' +
    '#borne .bn-l{display:grid;grid-template-columns:8% 7% 1fr 22% 16% 14%;align-items:center;gap:1vw;padding:.9vh 1vw;' +
    'font:700 max(16px,2.4vh)/1.1 "Big Shoulders Display",sans-serif;letter-spacing:.05em;border-bottom:1px solid rgba(233,228,216,.07)}' +
    '#borne .bn-l.tete{color:#a39a8a;font-size:max(14px,1.7vh);letter-spacing:.2em}' +
    '#borne .bn-l .rg{color:#f0c95a}' +
    '#borne .bn-l img{width:max(34px,5vh);height:max(34px,5vh);object-fit:cover;object-position:50% 18%;border-radius:50%;border:1px solid rgba(233,228,216,.3)}' +
    '#borne .bn-l .sc{text-align:right;color:#f4ecda;font-size:max(18px,2.8vh)}' +
    '#borne .bn-l .dt{text-align:right;color:#8d8578;font:400 max(14px,1.7vh)/1 "Alegreya",serif}' +
    '#borne .bn-l.moi{background:rgba(163,35,29,.35);outline:2px solid #a3231d}' +
    '#borne .bn-l.ouvrable .sc::after{content:"\\203A";margin-left:.6vw;color:#f0c95a}' +
    '#borne .bn-l.ouvrable{cursor:pointer}#borne .bn-l.ouvrable:hover,#borne .bn-l.ouvrable:focus-visible{background:rgba(240,201,90,.14);outline:none}' +
    '#bn-fiche{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72)}' +
    '#bn-fiche .bn-f{width:min(56vw,104vh);max-height:84vh;overflow:auto;padding:3.4vh 3vw;background:#0f0c0a;border:2px solid #e9e4d8;color:#e9e4d8;' +
    'font:400 max(16px,2.3vh)/1.4 "Alegreya",Georgia,serif}' +
    '#bn-fiche h2{margin:0 0 2vh;font:900 max(24px,4vh)/1.05 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.05em;color:#f0c95a}' +
    '#bn-fiche p{margin:0 0 1.2vh}' +
    '#bn-fiche button{all:unset;cursor:pointer;margin-top:2vh;padding:1vh 1.6vw;border:2px solid #e9e4d8;font:900 max(16px,2.2vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;text-transform:uppercase}' +
    '#bn-fiche button:hover,#bn-fiche button:focus-visible{background:#a3231d;border-color:#a3231d}' +
    '#bn-fiche .bn-d{display:grid;grid-template-columns:auto 1fr auto;gap:.9vh 2vw;align-items:baseline}' +
    '#bn-fiche .bn-d .bn-fil{grid-column:1/-1;height:0;border-top:2px solid rgba(240,201,90,.35)}' +
    '#bn-fiche .bn-b{display:grid;grid-template-columns:auto 1fr;gap:1.5vh 2.4vw;align-items:center}' +
    '#bn-fiche .bn-b .n{font:900 max(20px,3vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;color:#f0c95a}' +
    '#bn-fiche .bn-b .v{display:flex;flex-wrap:wrap;gap:1vh 1.6vw;align-items:baseline}' +
    '#bn-fiche .bn-b .v span{white-space:nowrap}' +
    '#bn-fiche .bn-b .v b{margin-left:.5vw;font:900 max(24px,3.8vh)/1 "Big Shoulders Display",sans-serif;color:#fff}' +
    '#bn-fiche .bn-ex{margin:2.6vh 0 0;padding:1.4vh 1.2vw;border-left:3px solid #f0c95a;background:rgba(240,201,90,.09)}' +
    '#bn-fiche .bn-d .n{font:900 max(18px,2.6vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;color:#a39a8a}' +
    '#bn-fiche .bn-d b{text-align:right;font:900 max(20px,3vh)/1 "Big Shoulders Display",sans-serif}' +
    '#bn-fiche .bn-d b.total{color:#f0c95a;font-size:max(28px,5vh)}' +
    '#borne .bn-dit{padding:6vh 2vw;text-align:center;font-size:max(16px,2.2vh);color:#cfc6b4}' +
    '#borne .bn-bas{display:flex;gap:2vw;align-items:center;margin:2.5vh 0 3.5vh}' +
    '#borne .bn-start{font-size:max(22px,3.6vh);padding:1.4vh 3vw;background:#a3231d;border-color:#a3231d;color:#f4ecda;animation:bnClign 1.1s steps(1,end) infinite}' +
    '@keyframes bnClign{50%{opacity:.35}}' +
    '@media (prefers-reduced-motion:reduce){#borne .bn-liste.defile,#borne .bn-start{animation:none}}';

  var PERIODES = [['tout', 'All time'], ['semaine', 'This week'], ['jour', 'Today']];
  var etat = { periode: 'tout', lancer: null };

  function el(t, cls, txt) { var e = document.createElement(t); if (cls) { e.className = cls; } if (txt !== undefined && txt !== null) { e.textContent = String(txt); } return e; }
  function moi() { try { var p = window.LLProfil ? window.LLProfil.lis() : null; return p && p.pseudo ? String(p.pseudo) : ''; } catch (e) { return ''; } }
  function nomDuPerso(id) {
    return String(id || '').replace(/^the_/, 'the ').replace(/_/g, ' ').toUpperCase();
  }
  function date(at) {
    var d = new Date(Number(at));
    if (isNaN(d.getTime())) { return ''; }
    return d.toISOString().slice(0, 10);
  }

  function ligne(x, i, estMoi) {
    var l = el('div', 'bn-l' + (estMoi ? ' moi' : ''));
    l.appendChild(el('span', 'rg', String(i + 1).padStart(2, '0')));
    var img = el('img'); img.alt = ''; img.src = '/art/personnages/grand/' + String(x.personnage || '') + '.webp';   /* S2117 - 726 (6) (d) : le portrait net */
    img.onerror = function () { img.style.visibility = 'hidden'; };
    l.appendChild(img);
    l.appendChild(el('span', 'ps', x.pseudo || '?'));
    l.appendChild(el('span', 'pe', nomDuPerso(x.personnage)));
    l.appendChild(el('span', 'sc', x.score));
    l.appendChild(el('span', 'dt', date(x.at)));
    /* S2117 - note 726 (6) (d) (« faut pouvoir cliquer pour voir le detail de la run du type ») */
    if (x.detail && typeof x.detail === 'object') {
      l.classList.add('ouvrable'); l.tabIndex = 0; l.setAttribute('role', 'button');
      l.onclick = function () { detail(x); };
      l.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); detail(x); } };
    }
    return l;
  }

  /* S2117 - note 726 (6) (b) (d) : une fiche par-dessus la borne (ou le menu DIVE) - les regles, ou le detail d'une run. */
  function boite(titre, remplit) {
    style();
    var v = el('div'); v.id = 'bn-fiche';
    var b = el('div', 'bn-f'); b.setAttribute('role', 'dialog');
    b.appendChild(el('h2', '', titre));
    remplit(b);
    var f = el('button', '', 'Close'); f.type = 'button';
    var part = function () { v.remove(); document.removeEventListener('keydown', touche, true); };
    var touche = function (e) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); part(); } };
    f.onclick = part;
    v.onclick = function (e) { if (e.target === v) { part(); } };
    b.appendChild(f);
    v.appendChild(b);
    document.body.appendChild(v);
    document.addEventListener('keydown', touche, true);
  }
  /* docs/HI_SCORE.md 8.3, mot pour mot : le texte du panneau THE DUNGEON en Arcade (main.ts, REGLES_DE_L_ARCADE) ; le
     francais vit dans langue.js. */
  var REGLES = [
    '1. You play alone, with any character. One run, 20 dungeon turns.',
    '2. No portal. The run ends when you die or when turn 20 ends — dying keeps your score.',
    '3. Two quests to chase at all times: a quest done is worth 15 points, and a new one takes its place.',
    '4. From turn 10, THE BREACH: at every Upkeep, the weakest mob left in the deck comes for you.',
    '5. The Collapse is the same as in every run — a d20 from turn 10.',
    '6. YOUR SCORE — kills: 5 (a mob), 10 (a Sub-Boss), 25 (a Boss); in the same turn, two kills ×1.5, three or more ×2, a Boss ×3 · quests: 15 each · chests: every card you pull — Common 1, Uncommon 2, Rare 3, Epic 5, Legendary 8.'
  ];
  function regles() {
    boite('ARCADE — THE RULES OF THIS MODE', function (b) { REGLES.forEach(function (r) { b.appendChild(el('p', '', r)); }); });
  }
  /* LE BAREME DE L'ARCADE, ecrit une fois : la fiche HOW YOU SCORE et le detail d'une run le lisent. Ce sont les nombres de
     `packages/engine/src/hiscore.ts` (POINTS_PAR_RANG, POINTS_PAR_QUETE, POINTS_PAR_RARETE_DE_COFFRE, facteurDeCombo) :
     `tools/garde_bareme_arcade.test.ts` rougit si l'un des deux bouge sans l'autre. */
  var BAREME = {
    rangs: { NORMAL: 5, SUBBOSS: 10, BOSS: 25 }, quete: 15,
    raretes: { COMMON: 1, UNCOMMON: 2, RARE: 3, EPIC: 5, LEGENDARY: 8 },
    combo: { deux: 1.5, trois: 2, boss: 3 }
  };
  var RARETES = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'];
  var nb = function (v) { return typeof v === 'number' ? v : 0; };
  var mot = function (r) { return r.charAt(0) + r.slice(1).toLowerCase(); };
  /* un groupe (« turn 12 ×3 ») ne se coupe jamais en fin de ligne : ses espaces sont insecables */
  var suite = function (l) { return l.map(function (s) { return s.replace(/ /g, '\u00a0'); }).join('\u00a0· ') || '—'; };
  /* D'ou viennent les points d'une run (`GAME_ENDED.hiScore[].détail`, tel que le moteur le publie et que le serveur le
     garde) : la borne ET l'ecran de fin. Les totaux de famille sont les siens ; une ligne « n x valeur » ne s'ecrit que si
     sa somme retombe sur le total publie, sinon le compte seul. */
  function tableau(x) {
    var d = x.detail || {}, k = d.kills || {}, c = d.cartesDeCoffres || {};
    var t = el('div', 'bn-d');
    var l = function (nom, quoi, pts) { t.appendChild(el('span', 'n', nom)); t.appendChild(el('span', 'q', quoi)); var p = el('b', '', pts); t.appendChild(p); return p; };
    var rangs = [['NORMAL', 'mob', 'mobs'], ['SUBBOSS', 'Sub-Boss', 'Sub-Bosses'], ['BOSS', 'Boss', 'Bosses']].filter(function (y) { return nb(k[y[0]]) > 0; });
    var brut = nb(d.pointsDeKills) - nb(d.bonusDeCombos);
    var juste = rangs.reduce(function (s, y) { return s + k[y[0]] * BAREME.rangs[y[0]]; }, 0) === brut;
    l('KILLS', suite(rangs.map(function (y) { return k[y[0]] + ' ' + (k[y[0]] > 1 ? y[2] : y[1]) + (juste ? ' × ' + BAREME.rangs[y[0]] : ''); })), brut);
    var combos = Array.isArray(d.combos) ? d.combos : [];
    if (combos.length > 0) {
      l('COMBOS', suite(combos.map(function (y) { return 'turn ' + y.tour + ' ×' + y.facteur; })), '+' + nb(d.bonusDeCombos));
    }
    var q = nb(d['quêtes']), pq = nb(d['pointsDeQuêtes']);
    l('QUESTS', q === 0 ? '—' : q + (q * BAREME.quete === pq ? ' × ' + BAREME.quete : ''), pq);
    var rs = RARETES.filter(function (r) { return nb(c[r]) > 0; });
    var justeC = rs.reduce(function (s, r) { return s + c[r] * BAREME.raretes[r]; }, 0) === nb(d.pointsDeCoffres);
    l('CHESTS', suite(rs.map(function (r) { return c[r] + ' ' + mot(r) + (justeC ? ' × ' + BAREME.raretes[r] : ''); })), nb(d.pointsDeCoffres));
    t.appendChild(el('div', 'bn-fil'));
    l('SCORE', x.sortie === 'MORT' ? 'died on turn ' + x.tours : x.sortie === 'TEMPS' ? 'finished turn ' + x.tours : 'left on turn ' + x.tours, x.score).className = 'total';
    return t;
  }
  function detail(x) {
    boite(String(x.pseudo || '?') + ' — ' + nomDuPerso(x.personnage), function (b) { b.appendChild(tableau(x)); });
  }
  /* « un truc a ouvrir (genre pop up) avant de rentrer strictement en game, ou on voit d'ou viennent les points et donc
     comment axer sa run » (Croze, 23/12). */
  function bareme() {
    boite('HOW YOU SCORE', function (b) {
      var g = el('div', 'bn-b');
      var l = function (nom, vals) {
        g.appendChild(el('span', 'n', nom));
        var v = el('div', 'v');
        vals.forEach(function (y) { var s = el('span', '', y[0]); s.appendChild(el('b', '', y[1])); v.appendChild(s); });
        g.appendChild(v);
      };
      l('KILL', [['a mob', BAREME.rangs.NORMAL], ['a Sub-Boss', BAREME.rangs.SUBBOSS], ['a Boss', BAREME.rangs.BOSS]]);
      l('COMBO', [['2 kills in the same turn', '×' + BAREME.combo.deux], ['3 or more', '×' + BAREME.combo.trois], ['with a Boss', '×' + BAREME.combo.boss]]);
      l('QUEST', [['each quest done', BAREME.quete]]);
      l('CHESTS', RARETES.map(function (r) { return [r === 'COMMON' ? 'a Common card' : mot(r), BAREME.raretes[r]]; }));
      b.appendChild(g);
      b.appendChild(el('p', 'bn-ex', 'A Boss alone is worth ' + BAREME.rangs.BOSS + ' × ' + BAREME.combo.boss + ' = ' + (BAREME.rangs.BOSS * BAREME.combo.boss) + ' points, and every other kill of that turn counts ×' + BAREME.combo.boss + '.'));
    });
  }

  function peinsLaListe(cadre, lignes, dit) {
    cadre.innerHTML = '';
    if (dit) { cadre.appendChild(el('div', 'bn-dit', dit)); return; }
    var nom = moi();
    var liste = el('div', 'bn-liste');
    var tete = el('div', 'bn-l tete');
    ['RANK', '', 'NAME', 'CHARACTER', 'SCORE', 'DATE'].forEach(function (t) { var c = el('span', '', t); if (t === 'SCORE' || t === 'DATE') { c.style.textAlign = 'right'; } tete.appendChild(c); });
    cadre.appendChild(tete);
    tete.style.position = 'relative'; tete.style.zIndex = '1'; tete.style.background = '#0b0807';
    lignes.forEach(function (x, i) { liste.appendChild(ligne(x, i, nom !== '' && String(x.pseudo).toLowerCase() === nom.toLowerCase())); });
    liste.style.top = tete.offsetHeight ? tete.offsetHeight + 'px' : '5vh';
    cadre.appendChild(liste);
    /* le défilement d'une borne : seulement si la liste déborde ; elle est doublée pour boucler sans saut */
    requestAnimationFrame(function () {
      if (liste.scrollHeight > cadre.clientHeight - 40) {
        lignes.forEach(function (x, i) { liste.appendChild(ligne(x, i, nom !== '' && String(x.pseudo).toLowerCase() === nom.toLowerCase())); });
        liste.style.setProperty('--duree', Math.max(20, lignes.length * 2) + 's');
        liste.classList.add('defile');
      }
    });
  }

  function charge(cadre) {
    var c = window.LLCompte;
    peinsLaListe(cadre, null, 'Loading the scores…');
    if (!c || !c.session || !c.session()) {
      peinsLaListe(cadre, null, 'Log in (HOME → your name) to see the scores. You can still play: PRESS START.');
      return;
    }
    c.appel('GET', '/hiscore?periode=' + encodeURIComponent(etat.periode)).then(function (r) {
      if (!r.ok) { peinsLaListe(cadre, null, r.statut === 0 ? 'The server does not answer. You can still play: PRESS START.' : 'The scores could not be loaded (' + r.statut + ').'); return; }
      var l = r.corps && Array.isArray(r.corps.hiscore) ? r.corps.hiscore : [];
      if (l.length === 0) { peinsLaListe(cadre, null, 'No score yet. Be the first: PRESS START.'); return; }
      peinsLaListe(cadre, l, null);
    });
  }

  function ferme() { var b = document.getElementById('borne'); if (b) { b.remove(); } document.removeEventListener('keydown', clavier); }
  function clavier(e) {
    if (e.key === 'Escape') { ferme(); }
    else if (e.key === 'Enter') { var f = etat.lancer; ferme(); if (f) { f(); } }
  }

  function style() { if (!document.getElementById('borne-style')) { var s = el('style'); s.id = 'borne-style'; s.textContent = CSS; document.head.appendChild(s); } }
  function ouvre(lancer) {
    etat.lancer = lancer || null;
    style();
    ferme();
    var b = el('div'); b.id = 'borne';
    b.appendChild(el('h1', 'bn-titre', 'ARCADE')   /* S2078 - note 717 (1) */);
    b.appendChild(el('div', 'bn-sous', 'ALONE · 20 TURNS · THE BEST RUNS'));
    var per = el('div', 'bn-periodes');
    var cadre = el('div', 'bn-cadre');
    PERIODES.forEach(function (p) {
      var x = el('button', p[0] === etat.periode ? 'on' : '', p[1]); x.type = 'button';
      x.onclick = function () { etat.periode = p[0]; per.querySelectorAll('button').forEach(function (y) { y.classList.remove('on'); }); x.classList.add('on'); charge(cadre); };
      per.appendChild(x);
    });
    b.appendChild(per);
    b.appendChild(cadre);
    var bas = el('div', 'bn-bas');
    var retour = el('button', '', 'Back'); retour.type = 'button'; retour.onclick = ferme;
    var start = el('button', 'bn-start', 'PRESS START'); start.type = 'button';
    start.onclick = function () { var f = etat.lancer; ferme(); if (f) { f(); } };
    var points = el('button', 'bn-points', 'How you score'); points.type = 'button'; points.onclick = bareme;
    bas.appendChild(retour); bas.appendChild(points); bas.appendChild(start);
    b.appendChild(bas);
    document.body.appendChild(b);
    document.addEventListener('keydown', clavier);
    charge(cadre);
  }

  window.LLBorne = { ouvre: ouvre, ferme: ferme, regles: regles, detail: detail, tableau: tableau, bareme: bareme, BAREME: BAREME };
})();
