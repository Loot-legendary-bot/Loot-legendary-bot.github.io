/*
 * chat.js — LE CHAT ET QUI EST EN LIGNE (note 759, Croze 22/12, 23/12 et 24/12).
 *
 * Phrase de Croze (R3) : *« j'ouvre le jeu : sous la lune je vois qui est en ligne et je leur parle ; en partie, CHAT à
 * côté de DUNGEON : la table, mon équipe seule, tout le monde, ou un joueur en privé. »*
 *
 * Un seul module pour le HOME (`ecran_titre.html`) et la partie (`index.html`), chargé AVANT les autres : son écoute du
 * clavier passe la première, et tant que j'écris aucune touche du jeu ne part.
 *
 * Le serveur est seul juge de qui lit quoi (`packages/server/src/chat.ts`, `ONLINE.md §11`, `ws /chat`). L'écran affiche,
 * et tait les joueurs que j'ai mis en sourdine. Sans compte, ou face à un serveur d'avant, RIEN ne se montre : ni panneau
 * ni bouton. Le texte des autres est posé en `textContent`, jamais en HTML, et aucun lien n'est cliquable.
 *
 * window.LLChat = { pret(), bascule(), nonLus(), surChange(f), emotes({ liste, envoie }), ecrisA(pseudo) }
 */
(function () {
  'use strict';
  var JEU = window.location.pathname.indexOf('/titre/') !== 0;
  var TEXTE_MAX = 200;
  var CANAUX = { TABLE: ['TABLE', '#f0d79a', 'Say something to the table'], EQUIPE: ['TEAM', '#9fe08a', 'Only your team reads this'], TOUS: ['EVERYONE', '#bcd6f5', 'Say something to everyone'] };
  var MP = '#f0a8dc';
  var REFUS = {
    TOO_FAST: 'Not so fast.', TOO_LONG: 'Too long: 200 characters at most.', NO_TABLE: 'You are not at a table.',
    NO_TEAM: 'You have no team right now.', WATCHING: 'You are watching: only the players talk to the table.',
    NO_ACCOUNT: 'Nobody plays under that name.', NOT_HERE: 'Not online right now.', YOURSELF: 'That is you.', NO_MESSAGE: 'That message is gone.'
  };
  var TEINTES = ['#8fb8f0', '#e8b85a', '#b79af0', '#8fd07a', '#ec8f7c', '#d9a0d0', '#6fd0c0', '#a9b7d6'];

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* stockage refusé */ } }
  function el(t, cls, txt) { var e = document.createElement(t); if (cls) { e.className = cls; } if (txt !== undefined && txt !== null) { e.textContent = String(txt); } return e; }
  function bouton(cls, txt, geste, dit) { var b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', geste); if (dit) { b.setAttribute('aria-label', dit); } return b; }
  var cle = function (p) { return String(p).toLowerCase(); };
  function session() { try { var s = JSON.parse(lsGet('ll.compte.v1') || 'null'); return s && typeof s.token === 'string' ? s : null; } catch (e) { return null; } }
  function serveur(s) {
    var q = null; try { q = window.sessionStorage.getItem('ll.serveur'); } catch (e) { q = null; }
    return String(s.base || window.LL_SERVEUR || q || lsGet('ll.serveur') || 'https://lootlegendary-api.fly.dev').replace(/\/+$/, '');
  }
  function teinte(p) { var h = 0, s = cle(p); for (var i = 0; i < s.length; i += 1) { h = (h * 31 + s.charCodeAt(i)) >>> 0; } return TEINTES[((h ^ (h >>> 7) ^ (h >>> 15)) >>> 0) % TEINTES.length]; }
  /* l'invite grise d'un champ n'est pas un texte de la page : la langue ne la voit pas passer */
  function tr(t) { return window.LLLangue ? window.LLLangue.traduis(t) : t; }
  function heure(at) { var d = new Date(at); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  /* ── ce que je sais ─────────────────────────────────────────────────────── */
  var ws = null, moi = null, essais = 0, minuterie = null, arrive = false;
  var fils = { TOUS: [] }, nonLus = {}, nomsMp = {}, table = null, equipe = null, monde = { n: 0, gens: [] };
  var actif = 'TOUS', choisi = false, ouvert = false, dernierMp = null, reste = 0, abonnes = [], emotes = null;
  var muets = lisLesMuets();
  function lisLesMuets() { try { var p = window.LLProfil && window.LLProfil.lis(); return p && p.options && Array.isArray(p.options.muets) ? p.options.muets.slice() : []; } catch (e) { return []; } }
  function estMuet(p) { return muets.indexOf(cle(p)) >= 0; }
  function metEnSourdine(p, oui) {
    muets = muets.filter(function (x) { return x !== cle(p); }); if (oui) { muets.push(cle(p)); }
    try { window.LLProfil.modifie(function (q) { if (!q.options || typeof q.options !== 'object') { q.options = {}; } q.options.muets = muets.slice(); }); } catch (e) { /* vaut pour la séance */ }
    peins();
  }
  var cleMp = function (p) { return 'MP:' + cle(p); };
  function filDe(m) { if (m.canal !== 'MP') { return m.canal; } var lui = cle(m.de) === cle(moi) ? m.a : m.de; nomsMp[cleMp(lui)] = lui; return cleMp(lui); }
  function range(m, neuf) {
    var k = filDe(m), f = fils[k] || (fils[k] = []);
    if (f.some(function (x) { return x.id === m.id; })) { return; }
    f.push(m); if (f.length > 220) { f.splice(0, f.length - 200); }
    if (!neuf || cle(m.de) === cle(moi) || estMuet(m.de)) { return; }
    if (k.indexOf('MP:') === 0) { dernierMp = m.de; }
    if (visible() && k === actif) { return; }
    /* EVERYONE ne dérange jamais une partie : ni compteur, ni ligne */
    if (JEU && k === 'TOUS') { return; }
    nonLus[k] = (nonLus[k] || 0) + 1;
    if (JEU && !ouvert) { passe(m, k); }
  }
  function canauxOuverts() {
    var l = [];
    if (table) { l.push('TABLE'); }
    if (equipe) { l.push('EQUIPE'); }
    l.push('TOUS');
    Object.keys(fils).filter(function (k) { return k.indexOf('MP:') === 0 && (fils[k].length > 0 || k === actif); })
      .sort(function (a, b) { return dernierId(b) - dernierId(a); }).forEach(function (k) { l.push(k); });
    return l;
  }
  function dernierId(k) { var f = fils[k] || []; return f.length > 0 ? f[f.length - 1].id : (k === actif ? 1e12 : 0); }

  /* ── la ligne avec le serveur ───────────────────────────────────────────── */
  function branche() {
    clearTimeout(minuterie); minuterie = null;
    var s = session();
    if (!s || s.pret === false) { minuterie = setTimeout(branche, 4000); return; }
    var w; try { w = new WebSocket(serveur(s).replace(/^http/, 'ws') + '/chat'); } catch (e) { return; }
    ws = w;
    w.onopen = function () { w.send(JSON.stringify({ t: 'hello', token: s.token, ou: JEU ? 'JEU' : 'HOME' })); };
    w.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (ws === w) { recoit(m, w); } };
    w.onclose = function () {
      if (ws !== w) { return; }
      ws = null; essais += 1; peins();
      /* un serveur d'avant ferme la porte sans un mot : on réessaie de moins en moins souvent */
      minuterie = setTimeout(branche, Math.min(arrive ? 15000 : 120000, 1000 * Math.pow(2, Math.min(essais, 7))));
    };
  }
  function envoie(m) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } dit('The chat is reconnecting…'); return false; }
  function recoit(m, w) {
    if (m.t === 'bonjour') {
      essais = 0; arrive = true;
      if (moi !== null && cle(moi) !== cle(m.moi)) { fils = { TOUS: [] }; nonLus = {}; nomsMp = {}; }
      moi = m.moi; muets = lisLesMuets(); fils.TOUS = []; m.messages.forEach(function (x) { range(x, false); });
    } else if (m.t === 'place') {
      var avant = table ? table.code : null, equipeAvant = equipe;
      table = m.table; equipe = m.equipe;
      if (table === null || table.code !== avant) { fils.TABLE = []; delete nonLus.TABLE; }
      if (table) { table.messages.forEach(function (x) { range(x, false); }); if (table.avec.length > 0) { retiens(table.avec); } }
      if (equipe === null || !equipeAvant || equipeAvant.avec.join() !== equipe.avec.join()) { fils.EQUIPE = []; delete nonLus.EQUIPE; }
      if (equipe) { equipe.messages.forEach(function (x) { range(x, false); }); }
      if (table && table.code !== avant && !choisi) { va('TABLE'); return; }
      if ((actif === 'TABLE' && !table) || (actif === 'EQUIPE' && !equipe)) { choisi = false; va('TOUS'); return; }
    } else if (m.t === 'monde') { monde = m; if (gens) { peinsLesGens(); } peinsLaTete(); change(); return; }
    else if (m.t === 'trouve') { trouves = m; if (gens) { peinsLesGens(); } return; }
    else if (m.t === 'msg') { range(m, true); }
    else if (m.t === 'signale') { dit('Reported. Thank you.'); return; }
    else if (m.t === 'refus') {
      if (m.code === 'UNAUTHORIZED') { ws = null; try { w.close(); } catch (e) { /* déjà fermée */ } arrive = false; peins(); minuterie = setTimeout(branche, 30000); return; }
      dit(m.code === 'NOT_HERE' && m.a ? m.a + ' is not online right now.' : m.code === 'NO_ACCOUNT' && m.a ? 'Nobody plays under the name ' + m.a + '.' : (REFUS[m.code] || 'The server refused (' + m.code + ').'));
      if (rendu !== null && champ && champ.value === '') { champ.value = rendu; } rendu = null; return;
    }
    peins();
  }

  /* ── la forme ───────────────────────────────────────────────────────────── */
  var U = JEU ? '1px' : 'calc(100cqw / 1858)';
  var CSS =
    '.llc{--u:' + U + ';box-sizing:border-box;font:500 calc(20*var(--u))/1.28 "Alegreya",Georgia,serif;color:#e9e4d8;text-align:left;letter-spacing:0;text-transform:none;text-shadow:0 1px 2px #000}' +
    '.llc *{box-sizing:border-box}.llc [hidden]{display:none!important}.llc button{all:unset;box-sizing:border-box;cursor:pointer}.llc button:focus-visible{outline:calc(2*var(--u)) solid #f0d79a;outline-offset:calc(2*var(--u))}' +
    '.llc-boite{position:absolute;display:flex;flex-direction:column;background:rgba(6,7,11,.8);border-left:calc(2*var(--u)) solid rgba(200,212,235,.45);padding:calc(12*var(--u)) calc(16*var(--u)) calc(13*var(--u)) calc(18*var(--u))}' +
    /* note 773 (Croze, 26/12) : « un peu trop grande et les typo un peu trop grosse », et CODEX passait derriere. Un cinquieme de moins, et le bas
       s'arrete au-dessus de cette etiquette (63,1 % de la video, quelle que soit la fenetre). Le salon garde sa taille. */
    '#llc-home{--u:max(.66px,calc(100cqw / 1858 * .8));left:calc(100cqw / 1858 * 31);top:25.4cqh;width:calc(542*var(--u));height:min(calc(364*var(--u)),calc(20.2cqh + 7.37cqw));z-index:40;display:none}' +
    '.screen.pnc-on>#llc-home{display:flex}.screen:has(>#salon)>#llc-home{--u:calc(100cqw / 1858);display:flex;z-index:90;left:calc(14*var(--u));width:calc(428*var(--u));height:calc(520*var(--u));background:rgba(6,7,11,.95)}' +
    /* 72 : au-dessus d'une carte levée de la main (71), sous toute question du jeu (300) */
    '#llc-jeu{position:fixed;width:516px;height:438px;z-index:72;background:rgba(6,7,10,.985);border:1px solid rgba(224,180,90,.5);box-shadow:0 10px 40px #000;padding:8px 16px 14px}' +
    '.llc-tete{display:flex;align-items:baseline;gap:calc(14*var(--u));padding-bottom:calc(9*var(--u));border-bottom:calc(1*var(--u)) solid rgba(200,212,235,.22);white-space:nowrap}' +
    '.llc-tete .n{font:800 calc(23*var(--u))/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;color:#cfd8ea;border-bottom:calc(1*var(--u)) solid rgba(207,216,234,.5)}.llc-tete .n:hover{color:#fff}' +
    '.llc-tete .g{overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}.llc-tete .plus{margin-left:auto;color:#cfd8ea;text-decoration:underline;text-underline-offset:calc(3*var(--u))}' +
    '.llc-pt::before{content:"";display:inline-block;width:calc(8*var(--u));height:calc(8*var(--u));margin-right:calc(7*var(--u));border-radius:50%;background:#7fbf6a;box-shadow:0 0 calc(6*var(--u)) #7fbf6a;vertical-align:calc(2*var(--u))}' +
    '.llc-pt.JEU::before,.llc-pt.SALON::before{background:#e0943c;box-shadow:0 0 calc(6*var(--u)) #e0943c}.llc-pt.FILE::before{background:#8fb8f0;box-shadow:0 0 calc(6*var(--u)) #8fb8f0}' +
    '.llc-pt i{font-style:normal;font-size:.8em;color:#b9b2a2;margin-left:calc(6*var(--u))}' +
    '.llc-onglets{display:flex;align-items:stretch;gap:calc(2*var(--u));border-bottom:calc(1*var(--u)) solid rgba(200,212,235,.25);margin-top:calc(4*var(--u))}' +
    '#llc-jeu .llc-onglets{margin:0;cursor:grab;touch-action:none}#llc-jeu.pris .llc-onglets{cursor:grabbing}' +
    '.llc-onglets button{--c:#cfd8ea;font:800 calc(20*var(--u))/1 "Big Shoulders Display",sans-serif;letter-spacing:.06em;padding:calc(9*var(--u)) calc(11*var(--u)) calc(8*var(--u));color:#a9a392;border-bottom:calc(3*var(--u)) solid transparent;white-space:nowrap;max-width:calc(150*var(--u));overflow:hidden;text-overflow:ellipsis;flex:0 0 auto}.llc-onglets button[data-brut]{flex:0 1 auto;min-width:0}' +
    /* en partie, les joueurs à qui j'écris ont leur rangée : TABLE, TEAM et EVERYONE se lisent toujours en entier */
    '#llc-jeu.court .llc-tetes{display:none!important}#llc-jeu .llc-onglets{flex-wrap:wrap}.llc-mps{flex:0 0 100%;display:flex;min-width:0;border-top:1px solid rgba(200,212,235,.14)}' +
    '.llc-onglets button:hover{color:#fff}.llc-onglets button.on{color:var(--c);border-color:var(--c)}' +
    '.llc-onglets s{text-decoration:none;display:inline-block;min-width:calc(20*var(--u));text-align:center;margin-left:calc(7*var(--u));padding:calc(2*var(--u)) calc(5*var(--u));border-radius:calc(10*var(--u));background:#a4231c;color:#fff;font-size:.8em}' +
    '.llc-onglets .f{margin-left:auto;flex:0 0 auto;color:#cfd8ea}.llc-onglets .f+.f{margin-left:0}' +
    '.llc-fil{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:calc(8*var(--u)) 0;scrollbar-width:thin;scrollbar-color:rgba(200,212,235,.35) transparent;display:flex;flex-direction:column;gap:calc(3*var(--u))}' +
    '.llc-fil>:first-child{margin-top:auto}.llc-m{overflow-wrap:anywhere}.llc-m .h{font-size:.84em;color:#a9a392;margin-right:calc(8*var(--u));font-variant-numeric:tabular-nums}' +
    '.llc-m .q{font-weight:800;color:var(--t)}.llc-m .q:hover{text-decoration:underline}.llc-m.moi .q{cursor:default;text-decoration:none}' +
    '.llc-dit,.llc-vide{color:#cdb98c;font-style:italic}.llc-vide{color:#a9a392}' +
    '.llc .llc-neuf{position:absolute;left:50%;bottom:calc(66*var(--u));transform:translateX(-50%);background:#a4231c;color:#fff;font:800 calc(17*var(--u))/1 "Big Shoulders Display",sans-serif;letter-spacing:.06em;padding:calc(6*var(--u)) calc(14*var(--u));border-radius:calc(14*var(--u));text-shadow:none}' +
    '.llc-ecrit{display:flex;align-items:center;gap:calc(10*var(--u));height:calc(40*var(--u));padding:0 calc(12*var(--u));background:rgba(0,0,0,.6);border:calc(1*var(--u)) solid rgba(200,212,235,.32)}.llc-ecrit:focus-within{border-color:var(--c)}' +
    '.llc-ecrit u{text-decoration:none;color:var(--c);font:800 calc(18*var(--u))/1 "Big Shoulders Display",sans-serif;letter-spacing:.06em;white-space:nowrap;max-width:40%;overflow:hidden;text-overflow:ellipsis}' +
    '.llc-ecrit input{all:unset;flex:1;min-width:0;height:100%;font:500 calc(19*var(--u))/1 "Alegreya",Georgia,serif;color:#f6f1e4;cursor:text;user-select:text}.llc-ecrit input::placeholder{color:#a9a392}' +
    '.llc-tetes{display:flex;justify-content:space-between;padding:7px 0 5px;border-bottom:1px solid rgba(233,196,106,.22)}.llc-tetes button{width:54px;height:54px;background:center/contain no-repeat;filter:drop-shadow(0 3px 5px #000);transition:transform .12s}.llc-tetes button:hover{transform:scale(1.2)}' +
    '.llc-menu{position:absolute;z-index:5;min-width:calc(180*var(--u));background:#0d0c10;border:calc(1*var(--u)) solid rgba(224,180,90,.6);box-shadow:0 calc(8*var(--u)) calc(26*var(--u)) #000;display:flex;flex-direction:column}' +
    '.llc-menu b{padding:calc(9*var(--u)) calc(14*var(--u)) calc(5*var(--u));color:var(--t)}.llc-menu button{padding:calc(8*var(--u)) calc(14*var(--u));font:800 calc(18*var(--u))/1 "Big Shoulders Display",sans-serif;letter-spacing:.06em}.llc-menu button:hover{background:#a3231d;color:#fff}' +
    '.llc-gens{position:' + (JEU ? 'fixed' : 'absolute') + ';inset:0;z-index:' + (JEU ? 330 : 95) + ';display:grid;place-items:center;background:rgba(3,3,5,.62)}' +
    '.llc-gens>div{width:calc(700*var(--u));height:calc(560*var(--u));display:flex;flex-direction:column;background:#0a0a0e;border:calc(1*var(--u)) solid rgba(200,212,235,.4);padding:calc(24*var(--u)) calc(26*var(--u));box-shadow:0 calc(20*var(--u)) calc(70*var(--u)) #000}' +
    '.llc-gens h2{display:flex;margin:0 0 calc(16*var(--u));font:900 calc(38*var(--u))/1 "Big Shoulders Display",sans-serif;letter-spacing:.06em;color:#efece3}.llc-gens h2 button{margin-left:auto;font:800 calc(20*var(--u))/1.9 "Big Shoulders Display",sans-serif;letter-spacing:.08em;color:#cfc6b4}.llc-gens h2 button:hover{color:#fff}' +
    '.llc-gens input{all:unset;box-sizing:border-box;width:100%;height:calc(42*var(--u));padding:0 calc(14*var(--u));background:#000;border:calc(1*var(--u)) solid rgba(200,212,235,.32);cursor:text;user-select:text}.llc-gens input:focus{border-color:#cfd8ea}' +
    '.llc-gens .l{flex:1;min-height:0;overflow-y:auto;margin-top:calc(12*var(--u));scrollbar-width:thin;scrollbar-color:rgba(200,212,235,.35) transparent;display:grid;grid-template-columns:1fr 1fr;align-content:start;gap:0 calc(26*var(--u))}' +
    '.llc-gens h4{grid-column:1/-1;margin:calc(10*var(--u)) 0 calc(4*var(--u));font:800 calc(19*var(--u))/1 "Big Shoulders Display",sans-serif;letter-spacing:.07em;color:#cbbf9f}' +
    '.llc-gens .j{display:flex;align-items:baseline;padding:calc(5*var(--u)) calc(6*var(--u))}.llc-gens .j:hover{background:rgba(224,180,90,.16)}.llc-gens .j i{margin-left:auto;font-style:normal;font-size:.8em;color:#b9b2a2}.llc-gens .j.muet{opacity:.5}' +
    '#llc-porte{position:fixed;left:1312px;bottom:3px;z-index:48;height:34px;padding:0 14px;font:800 17px/34px "Big Shoulders Display",sans-serif;letter-spacing:.14em;color:#e9e4d8;background:rgba(10,10,10,.86);border:1px solid rgba(233,228,216,.45)}#llc-porte:hover{border-color:#e9e4d8}#composition:has(.tv2-vues) #llc-porte{display:none}' +
    '#llc-porte s{text-decoration:none;margin-left:8px;padding:1px 7px;border-radius:10px;background:#c22a20;color:#fff;font-size:15px;letter-spacing:0}' +
    '#llc-passe{position:fixed;right:364px;bottom:248px;z-index:47;max-width:516px;padding:7px 14px;background:rgba(6,7,10,.92);border-left:3px solid var(--c);cursor:pointer;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;animation:llcPasse 5s ease both}' +
    '#composition:not(:has(.tv2-vues)) #llc-passe{right:640px;bottom:272px;max-width:560px}' +
    '@keyframes llcPasse{0%{opacity:0;transform:translateX(20px)}5%,90%{opacity:1;transform:none}100%{opacity:0}}' +
    '#llc-passe b{color:var(--t);font-weight:800}#llc-passe u{text-decoration:none;color:var(--c);font:800 16px/1 "Big Shoulders Display",sans-serif;letter-spacing:.06em;margin-right:8px}';

  var boite = null, tete = null, onglets = null, fil = null, champ = null, etiquette = null, neuf = null, tetes = null, menu = null, gens = null, trouves = null, rendu = null;
  function hote() { return JEU ? (document.getElementById('composition') || document.body) : document.querySelector('.screen'); }
  function visible() { return boite !== null && (JEU ? ouvert : boite.offsetParent !== null); }
  function batis() {
    if (boite !== null || !hote()) { return; }
    var s = el('style'); s.id = 'llc-style'; s.textContent = CSS; document.head.appendChild(s);
    boite = el('div', 'llc llc-boite'); boite.id = JEU ? 'llc-jeu' : 'llc-home';
    boite.setAttribute('role', 'dialog'); boite.setAttribute('aria-label', 'Chat');
    if (!JEU) { tete = el('div', 'llc-tete'); boite.appendChild(tete); }
    onglets = el('div', 'llc-onglets'); boite.appendChild(onglets);
    if (JEU) { tetes = el('div', 'llc-tetes'); boite.appendChild(tetes); seDeplace(); }
    fil = el('div', 'llc-fil'); fil.addEventListener('scroll', function () { if (enBas()) { reste = 0; neuf.hidden = true; } }); boite.appendChild(fil);
    neuf = bouton('llc-neuf', '', function () { fil.scrollTop = fil.scrollHeight; }); neuf.hidden = true; boite.appendChild(neuf);
    var e = el('label', 'llc-ecrit'); etiquette = el('u'); champ = el('input'); champ.type = 'text'; champ.autocomplete = 'off'; champ.spellcheck = false; champ.maxLength = 260;
    champ.setAttribute('aria-label', 'Message'); e.appendChild(etiquette); e.appendChild(champ); boite.appendChild(e);
    boite.addEventListener('pointerdown', function (ev) { if (menu && !menu.contains(ev.target)) { fermeLeMenu(); } });
    hote().appendChild(boite);
    if (JEU) {
      /* avant la table (le choix des personnages), le bloc des vues n'existe pas : une petite porte à côté d'OPTIONS */
      var porte = bouton('llc-porte', 'CHAT', function () { window.LLChat.bascule(); }); porte.id = 'llc-porte'; porte.appendChild(el('s')); porte.hidden = true;
      var q = el('div', 'llc'); q.appendChild(porte); hote().appendChild(q);
      abonnes.push(function (n) { porte.hidden = !(arrive && (table || n > 0)); porte.lastChild.textContent = n > 99 ? '99+' : n; porte.lastChild.hidden = n === 0; }); boite.hidden = true; boite.style.display = 'none'; placeLaBoite(); }
  }
  var enBas = function () { return fil.scrollHeight - fil.scrollTop - fil.clientHeight < 24; };

  function peins() {
    if (!arrive) { if (boite) { boite.style.visibility = 'hidden'; } change(); return; }
    batis(); if (!boite) { return; }
    boite.style.visibility = '';
    if (visible()) { delete nonLus[actif]; }
    peinsLaTete(); peinsLesOnglets(); peinsLeFil(); change();
  }
  function peinsLaTete() {
    if (!tete) { return; }
    tete.textContent = '';
    tete.appendChild(bouton('n', 'ONLINE ' + monde.n, ouvreLesGens));
    var autres = monde.gens.filter(function (g) { return cle(g.pseudo) !== cle(moi || '') && !estMuet(g.pseudo); }).sort(function (a, b) { return croises(b.pseudo) - croises(a.pseudo); });
    if (autres.length === 0) { tete.appendChild(el('span', 'llc-vide', 'You are the first one here.')); return; }
    autres.slice(0, 2).forEach(function (g) { var x = el('span', 'g llc-pt ' + g.ou); nomDe(x, g.pseudo); if (g.ou !== 'HOME') { x.appendChild(el('i', '', OU[g.ou])); } tete.appendChild(x); });
    if (monde.n - 1 > 2) { tete.appendChild(bouton('plus', '+ ' + (monde.n - 3), ouvreLesGens)); }
  }
  var OU = { HOME: 'home', SALON: 'open table', FILE: 'in queue', JEU: 'in a game' };
  /** Un pseudo cliquable. `m` : le message d'où il vient (REPORT). */
  function nomDe(ou, p, m) {
    if (cle(p) === cle(moi || '')) { ou.appendChild(el('span', 'q', p)); return; }
    ou.appendChild(bouton('q', p, function (e) { e.stopPropagation(); ouvreLeMenu(p, m, e.currentTarget); }));
  }
  function peinsLesOnglets() {
    onglets.textContent = '';
    var l = canauxOuverts();
    onglets.style.display = JEU || l.length > 1 ? '' : 'none';
    var mps = JEU && l.some(function (k) { return !CANAUX[k]; }) ? el('div', 'llc-mps') : null;
    l.forEach(function (k) {
      var b = bouton(k === actif ? 'on' : '', nomDuCanal(k), function () { choisi = true; va(k); champ.focus(); });
      b.style.setProperty('--c', couleurDe(k)); if (!CANAUX[k]) { b.setAttribute('data-brut', ''); }
      if (nonLus[k] && k !== actif) { b.appendChild(el('s', '', nonLus[k] > 99 ? '99+' : nonLus[k])); }
      (mps !== null && !CANAUX[k] ? mps : onglets).appendChild(b);
    });
    if (JEU) { onglets.appendChild(bouton('f', 'ONLINE ' + monde.n, ouvreLesGens)); onglets.appendChild(bouton('f', 'ESC', ferme, 'Close')); }
    if (mps !== null) { onglets.appendChild(mps); }
  }
  function nomDuCanal(k) { return CANAUX[k] ? CANAUX[k][0] : (nomsMp[k] || k.slice(3)); }
  function couleurDe(k) { return CANAUX[k] ? CANAUX[k][1] : MP; }
  function invite(k) { return k === 'EQUIPE' && equipe ? 'Only ' + equipe.avec.join(' and ') + ' reads this' : CANAUX[k] ? CANAUX[k][2] : 'Only ' + nomDuCanal(k) + ' reads this'; }
  function peinsLeFil() {
    var bas = fil.childNodes.length === 0 || enBas() || fil.dataset.canal !== actif, vus = Number(fil.dataset.dernier || 0);
    var l = (fils[actif] || []).filter(function (m) { return !estMuet(m.de); });
    fil.textContent = '';
    l.forEach(function (m) {
      var x = el('div', 'llc-m' + (cle(m.de) === cle(moi) ? ' moi' : '')); x.style.setProperty('--t', teinte(m.de)); x.setAttribute('data-brut', '');
      x.appendChild(el('span', 'h', heure(m.at))); nomDe(x, m.de, m); x.appendChild(document.createTextNode(': ' + m.texte)); fil.appendChild(x);
    });
    if (l.length === 0) { fil.appendChild(el('div', 'llc-vide', actif === 'TOUS' ? 'Nobody has said anything yet.' : actif === 'TABLE' ? 'Say hello to the table.' : invite(actif) + '.')); }
    if (dits.canal === actif) { fil.appendChild(el('div', 'llc-dit', dits.texte)); }
    if (bas) { fil.scrollTop = fil.scrollHeight; reste = 0; }
    else { reste += l.filter(function (m) { return m.id > vus && cle(m.de) !== cle(moi); }).length; }
    neuf.hidden = reste === 0; neuf.textContent = '▼ ' + reste + ' NEW';
    fil.dataset.canal = actif; fil.dataset.dernier = String(l.length > 0 ? l[l.length - 1].id : 0);
    etiquette.toggleAttribute('data-brut', !CANAUX[actif]); etiquette.textContent = nomDuCanal(actif); champ.placeholder = tr(ws ? (table && !table.assis && actif === 'TABLE' ? 'You are watching: read only' : invite(actif)) : 'Reconnecting…');
    boite.style.setProperty('--c', couleurDe(actif));
    if (tetes) { tetes.style.display = emotes && actif === 'TABLE' ? '' : 'none'; }
  }
  /* une ligne pour moi seul : un refus, un REPORT parti ; elle s'efface au message suivant */
  var dits = { canal: null, texte: '' }, oubli = null;
  function dit(t) { dits = { canal: actif, texte: t }; clearTimeout(oubli); oubli = setTimeout(function () { dits.canal = null; if (boite) { peinsLeFil(); } }, 5000); if (boite) { peinsLeFil(); fil.scrollTop = fil.scrollHeight; } }
  function va(k) { actif = k; fermeLeMenu(); peins(); }

  /* ── écrire ─────────────────────────────────────────────────────────────── */
  function part() {
    var t = champ.value.trim(); if (t === '') { return; }
    var w = /^\/(?:w|mp|msg)\s+(\S+)(?:\s+([\s\S]+))?$/i.exec(t), r = /^\/r(?:\s+([\s\S]+))?$/i.exec(t), k = actif, a = null;
    if (w) { a = w[1]; t = w[2] || ''; }
    else if (r) { if (dernierMp === null) { dit('Nobody has written to you yet.'); return; } a = dernierMp; t = r[1] || ''; }
    if (a !== null) { ecrisA(vraiNom(a)); if (t === '') { champ.value = ''; return; } k = actif; }
    if (Array.from(t).length > TEXTE_MAX) { dit(REFUS.TOO_LONG); return; }
    var m = k.indexOf('MP:') === 0 ? { t: 'dit', canal: 'MP', a: nomDuCanal(k), texte: t } : { t: 'dit', canal: k, texte: t };
    if (envoie(m)) { rendu = t; champ.value = ''; dits.canal = null; }
  }
  function vraiNom(p) { var g = monde.gens.filter(function (x) { return cle(x.pseudo) === cle(p); })[0]; return g ? g.pseudo : p; }
  function ecrisA(p) { var k = cleMp(p); nomsMp[k] = nomsMp[k] || p; if (!fils[k]) { fils[k] = []; } choisi = true; if (JEU && !ouvert) { ouvre(); } va(k); champ.focus(); }

  /* la première écoute de la page : pendant que j'écris, le jeu n'entend rien */
  ['keydown', 'keyup', 'keypress'].forEach(function (quoi) {
    window.addEventListener(quoi, function (e) {
      var cible = e.target, chez = (boite && boite.contains(cible)) || (gens && gens.contains(cible));
      if (gens && quoi === 'keydown' && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fermeLesGens(); return; }
      if (!chez) {
        if (quoi !== 'keydown' || e.key !== 'Enter' || e.repeat || !arrive || !boite || !libre(cible)) { return; }
        if (JEU && !ouvert) { e.preventDefault(); e.stopImmediatePropagation(); ouvre(); champ.focus(); return; }
        if (visible()) { e.preventDefault(); e.stopImmediatePropagation(); champ.focus(); }
        return;
      }
      e.stopImmediatePropagation();
      if (quoi !== 'keydown' || e.isComposing) { return; }
      if (cible === champ && e.key === 'Enter') { e.preventDefault(); if (champ.value.trim() === '') { champ.blur(); } else { part(); } }
      else if (e.key === 'Escape') { e.preventDefault(); if (menu) { fermeLeMenu(); } else if (JEU) { ferme(); } else { champ.blur(); } }
      else if (cible === champ && e.key === 'Tab') { e.preventDefault(); var l = canauxOuverts(), i = l.indexOf(actif); choisi = true; va(l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length]); }
      else if (cible !== champ && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (cible.click) { cible.click(); } }
    }, true);
  });
  /* ENTRÉE n'ouvre le chat que si rien d'autre ne l'attend : ni champ, ni bouton choisi, ni question à l'écran */
  /* … et seulement si le chat (ou son bouton) est vraiment au-dessus : une fenêtre ouverte garde son ENTRÉE, le choix des
     personnages aussi, où elle verrouille le mien */
  function auDessus(e) { if (!e) { return false; } var r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + 12); return t !== null && e.contains(t); }
  function libre(c) { return auDessus(JEU && !ouvert ? document.querySelector('.tv2-vue-chat') : boite) && (c === document.body || c === document.documentElement || c === null) && !document.querySelector('[role="dialog"]:not(#llc-home):not(#llc-jeu):not([hidden]), dialog[open]'); }

  /* ── un joueur : lui écrire, le taire, le signaler ──────────────────────── */
  function fermeLeMenu() { if (menu) { menu.remove(); menu = null; } }
  function ouvreLeMenu(p, m, pres) {
    fermeLeMenu();
    var ou = gens ? gens.firstChild : boite; if (gens) { ou.style.position = 'relative'; }
    menu = el('div', 'llc llc-menu'); menu.style.setProperty('--t', teinte(p)); menu.appendChild(el('b', '', p)).setAttribute('data-brut', '');
    menu.appendChild(bouton('', 'MESSAGE', function () { fermeLeMenu(); fermeLesGens(); ecrisA(p); }));
    menu.appendChild(bouton('', estMuet(p) ? 'UNMUTE' : 'MUTE', function () { var o = !estMuet(p); fermeLeMenu(); metEnSourdine(p, o); if (gens) { peinsLesGens(); } else { dit(o ? p + ' is muted.' : p + ' can be heard again.'); } }));
    if (m) { menu.appendChild(bouton('', 'REPORT', function () { fermeLeMenu(); envoie({ t: 'signale', id: m.id }); })); }
    ou.appendChild(menu);
    var A = ou.getBoundingClientRect(), B = pres.getBoundingClientRect(), M = menu.getBoundingClientRect(), k = A.width / ou.offsetWidth || 1;
    menu.style.left = Math.max(4, Math.min((B.left - A.left) / k, (A.width - M.width) / k - 6)) + 'px';
    menu.style.top = Math.max(4, Math.min((B.bottom - A.top) / k + 2, (A.height - M.height) / k - 6)) + 'px';
  }

  /* ── tous ceux qui sont là ──────────────────────────────────────────────── */
  function croises(p) { return (lisLesCroises().indexOf(cle(p)) + 1) || 0; }
  function lisLesCroises() { try { var l = JSON.parse(lsGet('ll.croises') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  /* « played with you » : ceux qui ont parlé à ma table ou s'y sont assis, les derniers en tête ; gardé dans ce navigateur */
  function retiens(noms) { var l = lisLesCroises().filter(function (x) { return noms.map(cle).indexOf(x) < 0; }).concat(noms.map(cle)); lsSet('ll.croises', JSON.stringify(l.slice(-60))); }
  function ouvreLesGens() {
    if (gens) { return; }
    trouves = null;
    gens = el('div', 'llc llc-gens'); var b = el('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Online'); gens.appendChild(b);
    var h = el('h2'); h.appendChild(el('span', 'n')); h.appendChild(bouton('', 'CLOSE', fermeLesGens)); b.appendChild(h);
    var i = el('input'); i.type = 'text'; i.placeholder = tr('Find a player…'); i.maxLength = 16; i.spellcheck = false; i.setAttribute('aria-label', 'Find a player');
    i.addEventListener('input', function () { trouves = null; if (monde.n > monde.gens.length && i.value.trim() !== '') { envoie({ t: 'cherche', nom: i.value.trim() }); } peinsLesGens(); });
    b.appendChild(i); b.appendChild(el('div', 'l'));
    gens.addEventListener('pointerdown', function (e) { if (e.target === gens) { fermeLesGens(); } else if (menu && !menu.contains(e.target)) { fermeLeMenu(); } });
    hote().appendChild(gens); peinsLesGens(); i.focus();
  }
  function fermeLesGens() { if (gens) { fermeLeMenu(); gens.remove(); gens = null; } }
  function peinsLesGens() {
    var l = gens.querySelector('.l'), f = gens.querySelector('input').value.trim().toLowerCase(), y = l.scrollTop;
    gens.querySelector('h2 .n').textContent = 'ONLINE ' + monde.n; l.textContent = '';
    var tous = (trouves && cle(trouves.nom) === f ? trouves.gens : monde.gens).filter(function (g) { return cle(g.pseudo) !== cle(moi || '') && cle(g.pseudo).indexOf(f) >= 0; });
    var pris = {}, groupe = function (titre, qui) {
      if (qui.length === 0) { return; }
      l.appendChild(el('h4', '', titre));
      qui.forEach(function (g) { pris[cle(g.pseudo)] = true; var b = bouton('j llc-pt ' + g.ou + (estMuet(g.pseudo) ? ' muet' : ''), '', function (e) { e.stopPropagation(); ouvreLeMenu(g.pseudo, null, b); }); b.appendChild(el('span', '', g.pseudo)).setAttribute('data-brut', ''); b.appendChild(el('i', '', estMuet(g.pseudo) ? 'muted' : OU[g.ou])); l.appendChild(b); });
    };
    groupe('PLAYED WITH YOU', tous.filter(function (g) { return croises(g.pseudo) > 0; }).sort(function (a, b) { return croises(b.pseudo) - croises(a.pseudo); }));
    groupe('LOOKING FOR A GAME', tous.filter(function (g) { return !pris[cle(g.pseudo)] && (g.ou === 'SALON' || g.ou === 'FILE'); }));
    groupe('EVERYONE', tous.filter(function (g) { return !pris[cle(g.pseudo)]; }));
    if (tous.length === 0) { var v = el('div', 'llc-vide', f === '' ? 'You are the only one online right now.' : 'Nobody by that name is online.'); v.style.gridColumn = '1/-1'; l.appendChild(v); }
    l.scrollTop = y;
  }

  /* ── en partie : le pop-up, son bouton, la ligne qui passe ──────────────── */
  function ouvre() { batis(); if (!boite || !JEU) { return; } ouvert = true; boite.hidden = false; boite.style.display = ''; sEcarte(); var p = document.getElementById('llc-passe');
    /* la ligne qui passe décide : j'ouvre là où l'on vient de me parler */
    if (p) { actif = p.dataset.canal; p.remove(); } else if (!choisi) { var k = canauxOuverts().filter(function (x) { return nonLus[x]; })[0]; if (k) { actif = k; } } peins(); fil.scrollTop = fil.scrollHeight; }
  function ferme() { fermeLeMenu(); ouvert = false; if (boite) { boite.hidden = true; boite.style.display = 'none'; if (champ) { champ.blur(); } } change(); }
  function passe(m, k) {
    batis(); var p = document.getElementById('llc-passe'); if (p) { p.remove(); }
    p = el('div', 'llc'); p.id = 'llc-passe'; p.dataset.canal = k; p.setAttribute('data-brut', ''); p.style.setProperty('--c', couleurDe(k)); p.style.setProperty('--t', teinte(m.de));
    p.appendChild(el('u', '', CANAUX[k] ? CANAUX[k][0] : 'PRIVATE')); p.appendChild(el('b', '', m.de)); p.appendChild(document.createTextNode(': ' + m.texte));
    p.addEventListener('click', function () { ouvre(); champ.focus(); }); p.addEventListener('animationend', function () { p.remove(); });
    hote().appendChild(p); placeLaLigne(p);
  }
  /* la ligne se pose là où le panneau s'ouvre, au-dessus de ma main : jamais sur une carte, ni sur une question */
  function placeLaLigne(p) {
    if (!document.querySelector('#composition .tv2-vues')) { return; }
    var l = p.offsetWidth, h = p.offsetHeight, Q = obstacles(), x = 1556 - l, y = MAIN - 30 - h;
    if (!seLoge([x, y, h], l, Q)) {
      var libre = Q.map(function (q) { return [x, q.b, h]; }).concat(Q.map(function (q) { return [x, q.h - h, h]; })).filter(function (t) { return t[1] + h <= MAIN && seLoge(t, l, Q); })[0];
      if (libre) { y = libre[1]; }
    }
    p.style.right = 'auto'; p.style.bottom = 'auto'; p.style.left = x + 'px'; p.style.top = y + 'px';
  }
  function placeLaBoite() {
    var l = null; try { l = JSON.parse(lsGet('ll.chat.place') || 'null'); } catch (e) { l = null; }
    var x = l && typeof l.x === 'number' ? l.x : 1040, y = l && typeof l.y === 'number' ? l.y : 394;
    voulu = { x: Math.max(0, Math.min(1920 - 516, x)), y: Math.max(0, Math.min(1080 - 438, y)) }; sEcarte();
  }
  /* une question du jeu n'est jamais couverte : tant qu'elle est là, le pop-up s'écarte (au-dessus, dessous, à droite, à
     gauche), puis il reprend la place que je lui ai donnée */
  var voulu = null, prisEnMain = false;
  /* la question d'une tuile où j'arrive (le Casino) s'étire sur toute la hauteur : son cadre est celui de ses lignes */
  function cadreDe(q) {
    if (!q.classList.contains('tv2-entree')) { return q.getBoundingClientRect(); }
    var L = Array.prototype.map.call(q.children, function (x) { return x.getBoundingClientRect(); }).filter(function (r) { return r.width > 0 && r.height > 0; });
    if (L.length === 0) { return q.getBoundingClientRect(); }
    var g = Math.min.apply(null, L.map(function (r) { return r.left; })), h = Math.min.apply(null, L.map(function (r) { return r.top; }));
    var d = Math.max.apply(null, L.map(function (r) { return r.right; })), s = Math.max.apply(null, L.map(function (r) { return r.bottom; }));
    return { left: g, top: h, right: d, bottom: s, width: d - g, height: s - h };
  }
  /* ce que le chat ne couvre pas : une question, et à mon tour les actions de la tuile (note 760 ④) ; END TURN avec elles */
  var MAIN = 862, HAUT = 438, HAUT_MIN = 200;   /* au-dessus de ma main ; la hauteur du panneau, et la plus petite qui se lise */
  function obstacles() {
    var H = hote().getBoundingClientRect(), k = H.width / 1920 || 1;
    return Array.prototype.map.call(document.querySelectorAll('.les-choix.est-question, .pit-reponse, .tv2-liste, .fin-autonome-bouton'), cadreDe)
      .filter(function (r) { return r.width > 0 && r.height > 0; })
      .map(function (r) { return { g: (r.left - H.left) / k - 8, h: (r.top - H.top) / k - 8, d: (r.right - H.left) / k + 8, b: (r.bottom - H.top) / k + 8 }; });
  }
  function seLoge(p, l, Q) { return p[0] >= 0 && p[1] >= 0 && p[0] <= 1920 - l && p[1] <= 1080 - p[2] && Q.every(function (q) { return p[0] >= q.d || p[0] + l <= q.g || p[1] >= q.b || p[1] + p[2] <= q.h; }); }
  function sEcarte() {
    if (!boite || !voulu || prisEnMain) { return; }
    var x = voulu.x, y = voulu.y, h = HAUT, Q = obstacles();
    if (Q.length > 0 && !seLoge([x, y, h], 516, Q)) {
      var place = null;
      Q.some(function (q) {
        /* au-dessus ; dessous, plus bas de taille s'il le faut pour rester au-dessus de ma main ; à droite ; à gauche */
        place = [[x, q.h - HAUT - 30, HAUT], [x, q.b, Math.min(HAUT, MAIN - q.b)], [q.d, y, HAUT], [q.g - 516, y, HAUT]].filter(function (p) { return p[2] >= HAUT_MIN && seLoge(p, 516, Q); })[0]
          || [[x, q.b, HAUT]].filter(function (p) { return seLoge(p, 516, Q); })[0] || null;
        return place !== null;
      });
      if (place) { x = place[0]; y = place[1]; h = place[2]; }
    }
    if (boite.offsetHeight !== h) { boite.style.height = h + 'px'; boite.classList.toggle('court', h < 330); fil.scrollTop = fil.scrollHeight; }
    boite.style.left = x + 'px'; boite.style.top = y + 'px';
  }
  setInterval(function () { if (JEU && ouvert) { sEcarte(); } }, 250);
  function seDeplace() {
    onglets.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || (e.target !== onglets && !e.target.classList.contains('llc-mps'))) { return; }
      var k = boite.getBoundingClientRect().width / boite.offsetWidth || 1, x0 = e.clientX, y0 = e.clientY, l0 = boite.offsetLeft, t0 = boite.offsetTop;
      boite.classList.add('pris'); prisEnMain = true; onglets.setPointerCapture(e.pointerId);
      var bouge = function (f) { boite.style.left = Math.max(0, Math.min(1920 - 516, l0 + (f.clientX - x0) / k)) + 'px'; boite.style.top = Math.max(0, Math.min(1080 - 438, t0 + (f.clientY - y0) / k)) + 'px'; };
      var lache = function () { boite.classList.remove('pris'); prisEnMain = false; voulu = { x: boite.offsetLeft, y: boite.offsetTop }; onglets.removeEventListener('pointermove', bouge); onglets.removeEventListener('pointerup', lache); onglets.removeEventListener('pointercancel', lache); lsSet('ll.chat.place', JSON.stringify(voulu)); sEcarte(); };
      onglets.addEventListener('pointermove', bouge); onglets.addEventListener('pointerup', lache); onglets.addEventListener('pointercancel', lache);
    });
  }

  function total() { return Object.keys(nonLus).reduce(function (s, k) { return s + nonLus[k]; }, 0); }
  function change() { abonnes.forEach(function (f) { try { f(total()); } catch (e) { /* un abonné parti */ } }); }
  window.LLChat = {
    pret: function () { return arrive; }, ouvert: function () { return ouvert; }, nonLus: total,
    bascule: function () { if (ouvert) { ferme(); } else { ouvre(); champ.focus(); } },
    surChange: function (f) { abonnes.push(f); }, ecrisA: ecrisA, retiens: retiens,
    emotes: function (o) {
      emotes = o; batis(); if (!tetes) { return; } tetes.textContent = '';
      o.liste.forEach(function (x) { var b = bouton('', '', function () { o.envoie(x.relais); }, x.dit); b.title = x.dit; b.style.backgroundImage = 'url(/art/emotes/' + x.image + '.webp)'; tetes.appendChild(b); });
      if (fil) { peinsLeFil(); }
    }
  };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', branche); } else { branche(); }
}());
