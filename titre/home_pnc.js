/* S1626 - note 467 / NOTE_ECRAN_HOME_POINT_AND_CLICK.md - LE HOME POINT & CLICK.
 *
 * Phrase de Croze : « Quand j'ouvre le jeu, je suis devant le donjon de nuit : la scene bouge en
 * boucle sans saut, les noms des objets s'affichent deux secondes puis s'effacent ; quand je passe
 * la souris sur la herse, le chariot, le livre, la boite, la stele, l'etal, le mur aux esprits, le
 * gobelin, le chemin ou la lune, l'objet s'eclaire avec son nom ; en cliquant j'arrive en plein
 * ecran dans la bonne partie du menu, et au retour la transition peinture me ramene sur la scene.
 * Seuls les esprits que j'ai deverrouilles sont allumes. » (Le gobelin : grade 2 jusqu'au 23/12 ;
 * note 751 (1), il est la des le premier lancement et sa porte dit TUTORIAL.) « Echap m'ouvre OPTIONS · Menu classique · QUITTER. »
 *
 * La scene se pose PAR-DESSUS le titre (`#v-title`) : l'ancien HOME n'est pas retire, OPTIONS ->
 * CLASSIC MENU le rend tel quel. Les ecrans ouverts sont ceux d'aujourd'hui (`go`), aller ET retour
 * par la peinture. Toutes les positions sont en % du cadre `.screen`, deja en 16:9 (bandes noires
 * par `.frame`, jamais de `cover`). Aucune regle ici : le grade et les esprits se LISENT au profil
 * (`LLProfil`) et aux lecteurs du mur (`LLBountyWall.dort`), la meme source que le widget du mur.
 */
(function () {
  'use strict';
  var ART = '/art/home/';
  /* l'ordre du clavier (note §5) */
  var ORDRE = ['dive', 'codex', 'rules', 'boardgame', 'ranking', 'vault', 'bounty_wall', 'goblin_den', 'patch_notes', 'quit'];
  /* la cle du mur -> l'id de la branche dans bounty_wall.js */
  var ESPRITS = { arcane: 'arcane', poison: 'poison', chaos: 'chaos', spirit_of_the_dungeon: 'neutre', lightning: 'foudre', fire: 'feu', frost: 'givre' };
  var COULEURS = { arcane: '#8a5cf0', poison: '#4cbb3a', chaos: '#d8409e', spirit_of_the_dungeon: '#e9e4d8', lightning: '#f2c230', fire: '#f0612a', frost: '#3cb4ea' };
  var NOMS = { arcane: 'ARCANE', poison: 'POISON', chaos: 'CHAOS', spirit_of_the_dungeon: 'SPIRIT OF THE DUNGEON', lightning: 'LIGHTNING', fire: 'FIRE', frost: 'FROST' };
  /* Note 754 (0) puis 756 (10) - LE HOME VIVANT, lots 1 et 2 (docs/NOTE_HOME_VIVANT_LOT2_2026-12-24.md).
     UNE SCENE = UNE LIGNE. `fichier` : les trois fichiers de /art/home/ (`<fichier>_loop_2K.mp4`, `_loop_4K.mp4`, `_poster.jpg`).
     La premiere ligne est la scene de repli : elle sort quand un fichier manque. La teinte du gobelin : `.g-<cle>` au style.
     Ce qui choisit, dans cet ordre : la derniere partie finie depuis l'ouverture du jeu (perdue, gagnee), puis la neige si le
     lancement l'a tiree, puis l'heure de l'ordinateur du joueur. */
  function entre(d, m1, j1, m2, j2) {   /* du j1/m1 au j2/m2 compris, d'une annee sur l'autre s'il le faut */
    var x = (d.getMonth() + 1) * 100 + d.getDate(), a = m1 * 100 + j1, b = m2 * 100 + j2;
    return a <= b ? x >= a && x <= b : x >= a || x <= b;
  }
  var SCENES = [
    { cle: 'nuit', nom: 'NIGHT', fichier: 'HOME_FINAL_LF' },
    { cle: 'neige_nuit', nom: 'SNOW · NIGHT', fichier: 'HOME_NEIGE_NUIT' },
    { cle: 'neige_jour', nom: 'SNOW · DAY', fichier: 'HOME_NEIGE_JOUR' },
    { cle: 'jour', nom: 'DAY', fichier: 'HOME_JOUR' },
    { cle: 'crepuscule', nom: 'DUSK', fichier: 'HOME_CREPUSCULE' },
    { cle: 'defaite', nom: 'DEFEAT', fichier: 'HOME_DEFAITE' },
    { cle: 'victoire', nom: 'VICTORY', fichier: 'HOME_VICTOIRE' }
  ];
  var CLE_SCENE = 'll.home.neige', CLE_SCENE_DEV = 'll.dev.home.scene', CLE_ISSUE = 'll.home.issue';
  function parCle(cle) { return SCENES.filter(function (s) { return s.cle === cle; })[0] || null; }
  function hiver(d) { return entre(d, 12, 1, 2, 29); }
  /* Note 769 (15) - Croze, 26/12 : « tu peux laiser la neige juska 14 fevrier stp ». Du 24/12 au 14/02 : a chaque lancement ;
     du 1er au 23/12 : un lancement sur trois ; le reste de l'annee : jamais. */
  function chanceDeNeige(d) { return entre(d, 12, 24, 2, 14) ? 1 : entre(d, 12, 1, 12, 23) ? 1 / 3 : 0; }
  /* l'hiver : jour 8 h - 17 h, crepuscule 17 h - 19 h ; le reste de l'annee : jour 6 h - 18 h, crepuscule 18 h - 21 h */
  function moment(d) {
    var h = d.getHours(), b = hiver(d) ? [8, 17, 19] : [6, 18, 21];
    return h >= b[0] && h < b[1] ? 'jour' : h >= b[1] && h < b[2] ? 'crepuscule' : 'nuit';
  }
  /* le choix, sans rien lire ni ecrire : la date, la neige tiree a ce lancement (oui / non), l'issue de la derniere partie */
  function scenePour(d, neige, issue) {
    if (issue === 'defaite' || issue === 'victoire') return parCle(issue);
    var c = chanceDeNeige(d), m = moment(d);
    if (c >= 1 || (neige && c > 0)) return parCle(m === 'jour' ? 'neige_jour' : 'neige_nuit');
    return parCle(m);
  }
  /* le tirage et l'issue tiennent jusqu'a la fermeture du jeu : `sessionStorage` survit a une partie, pas a la fenetre.
     L'issue est posee par `compteLaPartieAuProfil` (main.ts), une fois par partie finie. */
  function tireLaScene() {
    var force = null, tiree = null, issue = null, d = new Date();
    try { force = parCle(window.localStorage.getItem(CLE_SCENE_DEV)); } catch (e) { /* */ }
    if (force) return force;
    try { tiree = window.sessionStorage.getItem(CLE_SCENE); issue = window.sessionStorage.getItem(CLE_ISSUE); } catch (e) { /* */ }
    if (tiree === null) {
      tiree = NEIGE_TIREE || (Math.random() < chanceDeNeige(d) ? 'oui' : 'non');
      NEIGE_TIREE = tiree;   /* stockage refuse : le tirage tient au moins le temps de la page */
      try { window.sessionStorage.setItem(CLE_SCENE, tiree); } catch (e) { /* */ }
    }
    return scenePour(d, tiree === 'oui', issue);
  }
  var NEIGE_TIREE = null, manquent = {};
  var SCENE = tireLaScene();
  /* un fichier manque ou ne se lit pas : la nuit d'aujourd'hui, image et video */
  function repli(s) {
    manquent[s.cle] = true;
    if (s === SCENES[0] || s !== SCENE) return;
    SCENE = SCENES[0]; poseLaScene(false);
  }
  var ZONES = null, racine = null, fond = null, video = null, gob = null, gobImage = null, panneau = null;
  var zonesEl = {}, voiles = {}, badges = {};
  var minuterieNoms = 0, minuterieCligne = 0;

  /* ── les options (au profil, comme VFX) ─────────────────────────────────────────── */
  function opts() {
    try { var o = (window.LLProfil.lis().options || {}).home; return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }
  function poseOpt(k, v) {
    if (!window.LLProfil) return;
    window.LLProfil.modifie(function (p) {
      if (typeof p.options !== 'object' || p.options === null) p.options = {};
      if (typeof p.options.home !== 'object' || p.options.home === null) p.options.home = {};
      p.options.home[k] = v;
    });
  }
  /* Note 769 — Croze, 25/12 : « les joueurs ca affiche pas chez tout le monde, y en a qui ont la old interface ». CLASSIC MENU
     se garde au PROFIL (il suit le joueur sur tous ses PC), et rien, dans ce menu, ne ramenait a la scene : un clic l'enlevait
     pour toujours. La cle change (`classique` -> `menuClassique`) : les anciens clics ne comptent plus, tout le monde revoit la
     scene ; qui choisit CLASSIC MENU desormais le garde, avec un bouton pour en revenir (`poseLeRetour`). */
  function classique() { return opts().menuClassique === true; }
  function hauteQualite() { return opts().hq === true; }
  function animationsReduites() {
    if (opts().reduit === true) return true;
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  function grade() {
    try { var g = window.LLProfil.lis().grade; return typeof g === 'number' && isFinite(g) ? g : 1; } catch (e) { return 1; }
  }
  function cleDuJoueur() {
    try { var p = window.LLProfil.lis(); return String(p.pseudo || p.id || 'local'); } catch (e) { return 'local'; }
  }
  function memoire(k, v) {
    var cle = 'll.home.' + k + '.' + cleDuJoueur();
    try {
      if (v === undefined) return JSON.parse(window.localStorage.getItem(cle) || 'null');
      window.localStorage.setItem(cle, JSON.stringify(v));
    } catch (e) { /* stockage absent : rien ne s'anime, rien ne casse */ }
    return null;
  }

  /* ── le style ──────────────────────────────────────────────────────────────────── */
  function style() {
    if (document.getElementById('pnc-style')) return;
    var s = document.createElement('style'); s.id = 'pnc-style';
    s.textContent = [
      '#pnc{position:absolute;inset:0;z-index:5;display:none;overflow:hidden;background:#000}',
      '.screen.pnc-on #pnc{display:block}',
      '.screen.pnc-on #v-title{pointer-events:none}',
      '.screen.pnc-on #v-title .logo,.screen.pnc-on #v-title .menu,.screen.pnc-on #v-title #fr{display:none}',
      '.screen.pnc-on #v-title .foot{pointer-events:auto}',
      '.screen.pnc-on .bgw,.screen.pnc-on .scrim,.screen.pnc-on #bboard,.screen.pnc-on #gdenbtn{display:none!important}',
      /* S1646 — l'aide de l'ancien HOME (« esc goes back · backgrounds cycle ») ment sur la scène : Échap y ouvre le panneau */
      'body:has(.screen.pnc-on) .hint{visibility:hidden}',
      '#pnc-retour{pointer-events:auto;background:none;border:1px solid rgba(233,228,216,.45);color:#e9e4d8;font:600 max(14px,1.35cqh)/1 "Alegreya SC",Georgia,serif;letter-spacing:.12em;padding:.7cqh 1.4cqh;margin-right:2cqh;cursor:pointer}',
      '#pnc-retour:hover,#pnc-retour:focus-visible{border-color:#c9a227;color:#fff}',
      '#pnc .pnc-fond{position:absolute;inset:0;opacity:1;transition:opacity 2.5s ease}',
      '#pnc .pnc-fond.vient,#pnc .pnc-gob img.vient{opacity:0}',
      '#pnc .pnc-poster,#pnc video{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block}',
      '#pnc video{opacity:0;transition:opacity .3s ease}',
      '#pnc video.pret{opacity:1}',
      '#pnc .pnc-gob{position:absolute;pointer-events:none;filter:brightness(.72);transition:transform .22s ease,filter .22s ease;transform-origin:50% 100%}',
      /* note 754 (0) - et S2130 : le calque est peint pour une nuit noire (front translucide, haut coupe droit) ; sur la
         neige claire on voyait au travers. Un fond sombre sous le front et un haut de capuche arrondi, le fichier intact. */
      '#pnc .pnc-gob img{display:block;width:100%;height:auto;transition:opacity 2.5s ease}#pnc .pnc-gob img+img{position:absolute;left:0;top:0}',
      '#pnc .pnc-gob img:not(.g-nuit){background:radial-gradient(ellipse 27% 46% at 50% 22%,#1c100c 72%,transparent 100%) no-repeat;'
        + '-webkit-mask-image:var(--pnc-capuche);mask-image:var(--pnc-capuche);'
        + '--pnc-capuche:linear-gradient(to right,#000 13%,transparent 15%),linear-gradient(to bottom,transparent 42%,#000 50%),radial-gradient(ellipse 40% 58% at 45% 60%,#000 93%,transparent 101%)}',
      /* 756 (10) - le calque est eclaire pour la nuit : une teinte par scene */
      '#pnc .pnc-gob img.g-neige_nuit{filter:url(#pnc-froid)}',
      '#pnc .pnc-gob img.g-neige_jour{filter:url(#pnc-froid) brightness(2) contrast(.9)}',
      '#pnc .pnc-gob img.g-jour{filter:brightness(1.95) sepia(.18) saturate(1.05)}',
      '#pnc .pnc-gob img.g-crepuscule{filter:sepia(.35) saturate(1.5) hue-rotate(-12deg) brightness(1.3)}',
      '#pnc .pnc-gob img.g-defaite{filter:grayscale(.55) brightness(.78)}',
      '#pnc .pnc-gob img.g-victoire{filter:brightness(1.7) saturate(.95)}',
      '#pnc .pnc-gob.monte{animation:pncMonte .6s ease-out both}',
      '@keyframes pncMonte{from{transform:translateY(60%)}to{transform:translateY(0)}}',
      '#pnc .pnc-gob.eveil{filter:brightness(1);transform:translateY(-1.5cqh)}',
      '#pnc .pnc-yeux{position:absolute;left:30%;top:44%;width:20%;height:12%;background:radial-gradient(ellipse at center,rgba(0,0,0,.85),rgba(0,0,0,0) 70%);opacity:0;transition:opacity .06s linear}',
      '#pnc .pnc-gob.cligne .pnc-yeux{opacity:1}',
      '#pnc .pnc-z{position:absolute;margin:0;padding:0;border:0;background:transparent;cursor:inherit;outline:none}',
      '#pnc .pnc-z::before{content:"";position:absolute;inset:-12%;border-radius:50%;opacity:0;pointer-events:none;mix-blend-mode:screen;',
      '  background:radial-gradient(ellipse at center,rgba(255,196,120,.42),rgba(255,150,60,.16) 45%,rgba(255,120,40,0) 72%);transition:opacity .12s ease}',
      '#pnc .pnc-z:hover::before,#pnc .pnc-z:focus-visible::before,#pnc .pnc-z.sous-tab::before{opacity:1}',
      '#pnc .pnc-z.inactif{pointer-events:none}',
      '#pnc .pnc-z.inactif::before{display:none}',
      '#pnc .pnc-nom{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-.6cqh);white-space:nowrap;pointer-events:none;',
      '  font:900 2.6cqh/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;letter-spacing:.12em;color:#f4efe2;',
      '  text-shadow:0 0 .5cqh #000,0 0 1.2cqh #000,0 .2cqh .2cqh #000;opacity:0;transition:opacity .4s ease}',
      '#pnc .pnc-z.nom-bas .pnc-nom{bottom:auto;top:100%;transform:translate(-50%,.6cqh)}',
      '#pnc .pnc-z:hover .pnc-nom,#pnc .pnc-z:focus-visible .pnc-nom,#pnc.noms .pnc-z:not(.inactif) .pnc-nom{opacity:1;transition-duration:.12s}',
      '#pnc.sur-mur .pnc-z[data-zone="bounty_wall"] .pnc-nom{opacity:1;transition-duration:.12s}',
      '#pnc .pnc-z .pnc-sous{display:block;font-size:1.5cqh;letter-spacing:.08em;margin-top:.5cqh;color:#d9c9a3}',
      '#pnc .pnc-voile{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,.75) 62%,rgba(0,0,0,0) 100%);transition:opacity .6s ease}',
      '#pnc .pnc-voile.leve{opacity:0}',
      '#pnc .pnc-esprit{position:absolute;border-radius:50%}',
      '#pnc .pnc-esprit::before{background:radial-gradient(ellipse at center,var(--esprit) 0%,rgba(0,0,0,0) 70%)}',
      '#pnc .pnc-badge{position:absolute;transform:translateY(-50%);pointer-events:none;white-space:nowrap;font:900 1.6cqh/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;',
      '  color:#f4efe2;background:rgba(10,8,6,.78);border:1px solid rgba(201,162,39,.6);padding:.3cqh .5cqh;letter-spacing:.06em}',
      /* note 751 (1) : le gobelin brille (halo qui respire, trois eclats de la rosace) */
      '#pnc .tu-halo,#pnc .tu-ecl{display:none;pointer-events:none;position:absolute}#pnc.tu-brille .tu-halo,#pnc.tu-brille .tu-ecl{display:block}',
      '#pnc .tu-halo{left:77.5%;top:69%;width:29%;height:40%;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(ellipse at 56% 62%,rgba(255,224,140,.62),rgba(255,180,76,.28) 40%,rgba(255,140,40,0) 70%);animation:tuPulse 2.6s ease-in-out infinite}',
      '#pnc.tu-brille .pnc-gob{filter:brightness(1.14) drop-shadow(0 0 1.4cqh rgba(255,200,112,.6));transform:translateY(-1.5cqh)}',
      '@keyframes tuPulse{0%,100%{opacity:.4;transform:scale(.93)}50%{opacity:1;transform:scale(1.05)}}',
      '#pnc .tu-ecl{width:3cqh;height:3cqh;margin:-1.5cqh 0 0 -1.5cqh;opacity:0;animation:tuScint 2.6s ease-in-out infinite;filter:drop-shadow(0 0 .6cqh #ffd98a)}#pnc .tu-ecl svg{display:block;width:100%;height:100%}',
      '#pnc .tu-ecl.b{animation-delay:.85s}#pnc .tu-ecl.c{animation-delay:1.7s}',
      '@keyframes tuScint{0%,100%{opacity:0;transform:scale(.25) rotate(0deg)}18%{opacity:1;transform:scale(1) rotate(30deg)}40%{opacity:0;transform:scale(.3) rotate(60deg)}}',
      '#pnc.tu-fixe .tu-halo{animation:none;opacity:1}#pnc.tu-fixe .tu-ecl{animation:none;opacity:1;transform:scale(.7) rotate(18deg)}',
      '#pnc.tu-brille .pnc-z[data-zone="goblin_den"] .pnc-nom{opacity:1;color:#ffe9b4;text-shadow:0 0 .5cqh #000,0 0 1.2cqh #000,0 .2cqh .2cqh #000,0 0 2.4cqh rgba(255,190,90,.75)}',
      '#pnc.tu-brille .pnc-z[data-zone="goblin_den"] .pnc-sous{color:#ffd98a}',
      '#pnc-esc{position:absolute;inset:0;z-index:45;display:none;align-items:center;justify-content:center;background:rgba(3,3,5,.55)}',
      '#pnc-esc.on{display:flex}',
      '#pnc-esc .pnc-esc-box{display:flex;flex-direction:column;gap:1.4cqh;padding:3cqh 4cqw;background:rgba(12,10,8,.92);border:1px solid rgba(201,162,39,.45)}',
      '#pnc-esc button{font:900 3cqh/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;letter-spacing:.14em;color:#efe6cf;background:transparent;border:0;padding:.6cqh 1cqw;cursor:inherit;text-align:center}',
      '#pnc-esc button:hover,#pnc-esc button:focus-visible{color:#fff;text-shadow:0 0 1cqh rgba(255,170,90,.8);outline:none}',
      /* S1627 - note 468 (1) : `.hud` est en pointer-events:none, l'engrenage le reprenait sans le dire */
      '.hud .hud-gear{pointer-events:auto;background:transparent;border:0;color:#d9c9a3;cursor:inherit;padding:0 .3cqw;display:inline-flex;align-items:center}',
      '.hud .hud-gear svg{width:2.4cqh;height:2.4cqh}',
      '.hud .hud-gear:hover{color:#fff}',
      /* S1650 - note 472 (3) : les six bannieres = les six derniers runs */
      '#pnc .pnc-run{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:1cqh;box-sizing:border-box;pointer-events:auto}',
      '#pnc .pnc-run.vide{pointer-events:none;background:rgba(0,0,0,.28)}',
      '#pnc .pnc-run .pnc-med{width:86%;aspect-ratio:1;border-radius:50%;background:#140f0a center/cover no-repeat;border:.25cqh solid #b08a3c;box-shadow:0 0 .8cqh rgba(0,0,0,.9)}',
      '#pnc .pnc-run.mort .pnc-med{filter:grayscale(.75) brightness(.8)}',
      '#pnc .pnc-run.dedans .pnc-med{filter:grayscale(.5) brightness(.6)}',   /* S1710 · 541 ② — UNFINISHED, terne */
      '#pnc .pnc-run .pnc-sceau{margin-top:6%;width:62%;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 1.5cqh/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;color:#f4efe2;box-shadow:0 0 .5cqh rgba(0,0,0,.9)}',
      '#pnc .pnc-run.sorti .pnc-sceau{background:radial-gradient(circle at 40% 35%,#6fcf5a,#2b6f22);border:.18cqh solid #c9e7a6}',
      '#pnc .pnc-run.mort .pnc-sceau{background:radial-gradient(circle at 40% 35%,#d0473a,#6e1610);border:.18cqh solid #f0a99f}',
      '#pnc .pnc-run.dedans .pnc-sceau{background:radial-gradient(circle at 40% 35%,#8c8577,#3d3a33);border:.18cqh solid #cfc7b5}',
      '#pnc .pnc-run .pnc-dents{margin-top:6%;font:900 1.6cqh/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;color:#efe6cf;text-shadow:0 0 .4cqh #000,0 0 .8cqh #000;white-space:nowrap}',
      '#pnc .pnc-run .pnc-bulle{position:absolute;left:50%;top:100%;transform:translate(-50%,.8cqh);z-index:6;opacity:0;pointer-events:none;transition:opacity .12s ease;white-space:nowrap;',
      '  font:700 1.6cqh/1.35 "Big Shoulders Display","Arial Black",Impact,sans-serif;letter-spacing:.05em;color:#efe6cf;background:rgba(10,8,6,.9);border:1px solid rgba(201,162,39,.6);padding:.8cqh 1cqh;text-align:left}',
      '#pnc .pnc-run .pnc-bulle b{display:block;font-size:2cqh;letter-spacing:.1em;color:#f4efe2}',
      '#pnc .pnc-run:hover .pnc-bulle{opacity:1}',
      '#pnc .pnc-run:hover .pnc-med{border-color:#f2d27a;box-shadow:0 0 1.2cqh rgba(255,196,120,.7)}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ── la scene ──────────────────────────────────────────────────────────────────── */
  function pct(r) { return 'left:' + r.x + '%;top:' + r.y + '%;width:' + r.w + '%;height:' + r.h + '%'; }

  function poseLaVideo() {
    if (video) { video.remove(); video = null; }
    if (animationsReduites()) return;
    var v = document.createElement('video'), s = SCENE;
    v.muted = true; v.loop = true; v.autoplay = actif(); v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.poster = ART + s.fichier + '_poster.jpg';
    v.src = ART + s.fichier + (hauteQualite() ? '_loop_4K.mp4' : '_loop_2K.mp4');
    v.addEventListener('canplay', function () { v.classList.add('pret'); });
    v.addEventListener('error', function () { v.remove(); if (video === v) { video = null; repli(s); } });
    fond.appendChild(v);
    video = v;
    if (!actif()) return;
    try { var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay refuse : le poster reste */ }); } catch (e) { /* */ }
  }
  /* La scene courante : son image, sa video, son gobelin. `fondu` : par-dessus la precedente, en 2,5 s, quand l'image est la. */
  function poseLaScene(fondu) {
    var vieux = fond, vieuxGob = gobImage, s = SCENE;
    fond = document.createElement('div'); fond.className = 'pnc-fond' + (fondu ? ' vient' : ''); fond.dataset.scene = s.cle;
    var poster = new Image(); poster.className = 'pnc-poster'; poster.alt = '';
    poster.addEventListener('error', function () { repli(s); });
    gobImage = new Image(); gobImage.alt = ''; gobImage.src = ART + 'goblin_layer.webp'; gobImage.className = 'g-' + s.cle + (fondu ? ' vient' : '');
    if (vieuxGob) vieuxGob.insertAdjacentElement('afterend', gobImage); else gob.insertBefore(gobImage, gob.firstChild);
    if (vieux) vieux.insertAdjacentElement('afterend', fond); else racine.insertBefore(fond, racine.firstChild);
    var moi = fond, monGob = gobImage;
    var part = function () {   /* il ne reste que la scene courante */
      racine.querySelectorAll('.pnc-fond').forEach(function (x) { if (x !== fond) x.remove(); });
      gob.querySelectorAll('img').forEach(function (x) { if (x !== gobImage) x.remove(); });
    };
    if (fondu) {
      poster.addEventListener('load', function () {
        void moi.offsetWidth; moi.classList.remove('vient'); monGob.classList.remove('vient');
        setTimeout(part, 2700);
      });
    } else part();
    fond.appendChild(poster);
    if (fondu) video = null;   /* la video d'avant joue sous le fondu, elle part avec son fond */
    poster.src = ART + s.fichier + '_poster.jpg';
    poseLaVideo();
  }
  /* l'heure a tourne, ou je reviens d'une partie sans que la page se recharge */
  function suisLHeure() {
    if (!racine || document.hidden) return;
    var s = tireLaScene();
    if (s === SCENE || manquent[s.cle]) return;
    SCENE = s; poseLaScene(actif() && !animationsReduites());
  }

  /* S1628 - mot de Croze (03/11) : « la transition, c'est quand on BACK d'un menu, pas quand on clique DIVE / CODEX : la, direct » - tout aller depuis la scene passe `paint=false` */
  function action(cle) {
    var g = window.go;
    if (typeof g !== 'function') return;
    switch (cle) {
      case 'dive': {   /* note 751 (1) : au tout premier DIVE, le gobelin propose sa lecon, une seule fois */
        var descend = function () { g('pve', null, null, false); };
        if (!(window.LLGoblinDen && window.LLGoblinDen.question && window.LLGoblinDen.question(descend))) descend();
        break;
      }
      case 'codex': g('codex', null, null, false); break;
      case 'rules': g('rules', null, null, false); break;
      case 'boardgame': g('board', null, null, false); break;
      case 'ranking': g('ranking', null, null, false); break;
      case 'vault': g('collection', null, null, false); break;
      case 'bounty_wall': if (grade() >= 2) g('league', null, null, false); break;   /* avant le grade 2 : le survol le dit, le clic n'ouvre rien */
      case 'goblin_den': if (window.LLGoblinDen) window.LLGoblinDen.ouvre(); break;
      case 'patch_notes': { var v = document.getElementById('version'); if (v) v.click(); break; }
      case 'quit': { var q = document.getElementById('quit'); if (q) q.classList.add('on'); break; }
    }
  }

  function bâtis() {
    racine = document.createElement('div'); racine.id = 'pnc';
    racine.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="pnc-froid" color-interpolation-filters="sRGB"><feColorMatrix values=".74 .06 .02 0 0  .03 .82 .06 0 .004  .05 .12 .96 0 .018  0 0 0 1 0"/></filter></svg>');
    /* S1628 - note 468 (2), mot de Croze (03/11) : « vire le logo LICK FLOOR » - le HOME n'a plus de logo */
    /* le gobelin (§7) */
    var G = ZONES.gobelin;
    gob = document.createElement('div'); gob.className = 'pnc-gob';
    gob.style.cssText = 'left:' + G.x + '%;top:' + G.y + '%;width:' + G.w + '%';
    var halo = document.createElement('div'); halo.className = 'tu-halo'; racine.appendChild(halo);
    var yeux = document.createElement('div'); yeux.className = 'pnc-yeux'; gob.appendChild(yeux);
    racine.appendChild(gob);
    [['', 86.4, 88.2], [' b', 96.2, 86.6], [' c', 91.4, 97.4]].forEach(function (e) {
      var i = document.createElement('i'); i.className = 'tu-ecl' + e[0]; i.style.cssText = 'left:' + e[1] + '%;top:' + e[2] + '%';
      i.innerHTML = '<svg viewBox="-7 -7 14 14"><path d="M0,-7 L1.5,-1.5 L7,0 L1.5,1.5 L0,7 L-1.5,1.5 L-7,0 L-1.5,-1.5 Z" fill="#fff6d8"/></svg>';
      racine.appendChild(i);
    });
    /* les voiles et les zones des esprits (§6) */
    Object.keys(ZONES.medaillons_esprits).forEach(function (k) {
      var m = ZONES.medaillons_esprits[k];
      var box = 'left:' + (m.cx - m.rx) + '%;top:' + (m.cy - m.ry) + '%;width:' + (2 * m.rx) + '%;height:' + (2 * m.ry) + '%';
      var vo = document.createElement('div'); vo.className = 'pnc-voile'; vo.style.cssText = box;
      racine.appendChild(vo); voiles[k] = vo;
    });
    /* les zones (§4), dans l'ordre du clavier ; `runs` (les six bannieres, note 472 (3)) n'a pas de clic : `peinsLesRuns` */
    ORDRE.forEach(function (cle) {
      var z = ZONES.zones[cle]; if (!z) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pnc-z';
      b.dataset.zone = cle; b.style.cssText = pct(z.rect);
      if (z.rect.y < 12) b.classList.add('nom-bas');
      var nom = document.createElement('span'); nom.className = 'pnc-nom'; nom.textContent = z.label;
      b.appendChild(nom); b.setAttribute('aria-label', z.label);
      b.addEventListener('click', function () { if (!b.classList.contains('inactif')) action(cle); });
      if (cle === 'goblin_den') {
        b.addEventListener('mouseenter', function () { gob.classList.add('eveil'); });
        b.addEventListener('mouseleave', function () { gob.classList.remove('eveil'); });
        b.addEventListener('focus', function () { gob.classList.add('eveil'); });
        b.addEventListener('blur', function () { gob.classList.remove('eveil'); });
      }
      racine.appendChild(b); zonesEl[cle] = b;
    });
    /* les esprits cliquables, par-dessus la pierre du mur */
    Object.keys(ZONES.medaillons_esprits).forEach(function (k) {
      var m = ZONES.medaillons_esprits[k];
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pnc-z pnc-esprit';
      b.dataset.esprit = k; b.style.cssText = 'left:' + (m.cx - m.rx) + '%;top:' + (m.cy - m.ry) + '%;width:' + (2 * m.rx) + '%;height:' + (2 * m.ry) + '%';
      b.style.setProperty('--esprit', COULEURS[k]);
      /* S1841 - note 623 (4) : « où que soit ton curseur sur le wall ça met bounty wall » — le survol d'un esprit
         dit BOUNTY WALL (plus ARCANE, FROST…) ; le clic garde sa destination (le zoom de cet esprit). */
      /* S2078 - note 717 (0) : « il doit pouvoir s afficher que au top » — l'esprit n'a plus d'etiquette :
         son survol allume celle du MUR (`sur-mur`), a sa place en haut ; l'esprit garde son halo et son clic. */
      b.setAttribute('aria-label', 'BOUNTY WALL — ' + NOMS[k]); b.tabIndex = -1;
      ['mouseenter', 'focus'].forEach(function (ev) { b.addEventListener(ev, function () { racine.classList.add('sur-mur'); }); });
      ['mouseleave', 'blur'].forEach(function (ev) { b.addEventListener(ev, function () { racine.classList.remove('sur-mur'); }); });
      b.addEventListener('click', function () { if (!b.classList.contains('inactif')) ouvreLEsprit(k); });
      racine.appendChild(b); zonesEl['esprit:' + k] = b;
    });
    var scr = document.getElementById('screen');
    scr.insertBefore(racine, document.getElementById('sweep'));
    /* Echap (§8) : OPTIONS · Menu classique · QUITTER */
    panneau = document.createElement('div'); panneau.id = 'pnc-esc';
    var bx = document.createElement('div'); bx.className = 'pnc-esc-box';
    [['OPTIONS', function () { fermeLePanneau(); window.go('stub', 'Options', null, false); }],
     ['CLASSIC MENU', function () { fermeLePanneau(); poseOpt('menuClassique', true); surLaVue('title'); }],
     ['QUIT', function () { fermeLePanneau(); action('quit'); }]].forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0];
      b.addEventListener('click', x[1]); bx.appendChild(b);
    });
    panneau.appendChild(bx);
    panneau.addEventListener('click', function (e) { if (e.target === panneau) fermeLePanneau(); });
    scr.appendChild(panneau);
    poseLEngrenage();
    poseLaScene(false);
    setInterval(suisLHeure, 20000);
  }

  /* l'engrenage = OPTIONS, a cote de la deconnexion (§8) */
  function poseLEngrenage() {
    var lo = document.getElementById('hud-logout');
    if (!lo || document.getElementById('hud-gear')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'hud-gear'; b.className = 'hud-gear';
    b.title = 'OPTIONS'; b.setAttribute('aria-label', 'OPTIONS');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>' +
      '<circle cx="12" cy="12" r="6.6"/></svg>';
    b.addEventListener('click', function () { if (typeof window.go === 'function') window.go('stub', 'Options', null, false); });
    lo.insertAdjacentElement('afterend', b);
  }

  function ouvreLEsprit(k) {
    /* le BOUNTY WALL, ouvert sur la branche de cet esprit : la page lit `LLHomePnc.espritDemande` */
    api.espritDemande = ESPRITS[k];
    window.go('league', null, null, false);
  }

  function ouvreLePanneau() { if (panneau) { panneau.classList.add('on'); var b = panneau.querySelector('button'); if (b) b.focus(); } }
  function fermeLePanneau() { if (panneau) panneau.classList.remove('on'); }

  /* ── l'etat, relu a chaque arrivee (§6 synchro, §7 grade 2) ──────────────────── */
  function relis(anime) {
    if (!racine) return;
    var g2 = grade() >= 2;
    var profil = null; try { profil = window.LLProfil.lis(); } catch (e) { profil = null; }
    var BW = window.LLBountyWall;
    /* le gobelin */
    /* note 751 (1) : il est la des le premier lancement, et il BRILLE tant que la lecon 1 n'est pas faite */
    var brille = !!(window.LLGoblinDen && window.LLGoblinDen.finie && !window.LLGoblinDen.finie('the_run'));
    racine.classList.toggle('tu-brille', brille);
    racine.classList.toggle('tu-fixe', animationsReduites());
    var nomGob = zonesEl.goblin_den.querySelector('.pnc-nom'), sousGob = nomGob.querySelector('.pnc-sous');
    if (brille && !sousGob) { sousGob = document.createElement('span'); sousGob.className = 'pnc-sous'; sousGob.textContent = 'START HERE'; nomGob.appendChild(sousGob); }
    else if (!brille && sousGob) sousGob.remove();
    if (anime && !memoire('gobelin')) { gob.classList.remove('monte'); void gob.offsetWidth; gob.classList.add('monte'); memoire('gobelin', true); }
    /* le mur : avant le grade 2, ferme, et son survol le dit */
    var mur = zonesEl.bounty_wall;
    var sous = mur.querySelector('.pnc-sous');
    if (!g2) {
      if (!sous) { sous = document.createElement('span'); sous.className = 'pnc-sous'; mur.querySelector('.pnc-nom').appendChild(sous); }
      sous.textContent = 'Unlocked at grade 2';
    } else if (sous) sous.remove();
    mur.dataset.ferme = g2 ? '' : '1';
    /* les esprits, chacun le sien */
    var avant = memoire('esprits') || [];
    var ouverts = [];
    Object.keys(ESPRITS).forEach(function (k) {
      var dort = true;
      try { dort = !g2 || !BW || !profil || BW.dort(profil, ESPRITS[k]); } catch (e) { dort = true; }
      if (!dort) ouverts.push(k);
      var b = zonesEl['esprit:' + k];
      b.classList.toggle('inactif', dort);
      b.tabIndex = -1;
      voiles[k].style.transitionDelay = '0ms';
      voiles[k].classList.toggle('leve', !dort);
      /* le badge du pacte, colle au medaillon, cote exterieur (§6) */
      if (badges[k]) { badges[k].remove(); delete badges[k]; }
      var mx = 0; try { mx = BW && profil ? BW.multiplicateur(profil, ESPRITS[k]) : 0; } catch (e) { mx = 0; }
      if (!dort && mx > 1) {
        var m = ZONES.medaillons_esprits[k], bd = document.createElement('span'); bd.className = 'pnc-badge';
        bd.textContent = BW.affiche(mx) + ' · pact';
        var droite = m.cx >= 88.5;
        bd.style.top = m.cy + '%';
        if (droite) bd.style.left = (m.cx + m.rx + 0.3) + '%'; else bd.style.right = (100 - (m.cx - m.rx) + 0.3) + '%';
        racine.appendChild(bd); badges[k] = bd;
      }
    });
    /* un esprit deverrouille depuis la derniere visite s'allume sous les yeux, l'un apres l'autre */
    if (anime && !animationsReduites()) {
      var neufs = ouverts.filter(function (k) { return avant.indexOf(k) < 0; });
      neufs.forEach(function (k, i) {
        var vo = voiles[k];
        vo.style.transition = 'none'; vo.classList.remove('leve'); void vo.offsetWidth; vo.style.transition = '';
        vo.style.transitionDelay = (400 + 250 * i) + 'ms';
        vo.classList.add('leve');
      });
    }
    memoire('esprits', ouverts);
    peinsLesRuns(profil);
  }

  /* ── S1650 - note 472 (3) : LES SIX DERNIERS RUNS, sur les six bannieres ────────────
   * Phrase de Croze : « au-dessus de la herse, chaque banniere est une de mes six dernieres parties,
   * la plus recente a gauche : le medaillon du perso, un sceau vert si je suis sorti, rouge si je suis
   * mort, et mes dents ; au survol, le mode, ma place, mes points et la date ; vides et ternes tant
   * que je n'ai pas joue six parties. » La ligne est ecrite par `compteLaPartieAuProfil` (main.ts,
   * `options.derniersRuns`), lue telle quelle : aucune regle ici. */
  var MODES = { bots: 'VS BOTS', online: 'ONLINE', daily: "TODAY'S DUNGEON" };
  /* S2086 · note 727 ① — la ligne n'est écrite qu'à `GAME_ENDED` : elle est TOUJOURS une partie finie. Aucune cause de
     fin du moteur (`GAME_END_CAUSES`) n'est « abandonnée » (`ABANDON` = les autres ont quitté, la partie se classe aux
     points) : le mot UNFINISHED disparaît. Un siège vivant à la fin (l'Arcade au tour 20, une fin aux tours) a joué la
     partie entière : sceau vert, FINISHED, sa place, ses points, ses dents. */
  /* S1710 · note 541 ② — « une partie encore en cours ou quittée n'a rien à faire dans l'historique des parties jouées
     (ou alors sous « unfinished », sans dents) » : `inDungeon` se lit UNFINISHED, terne, et ses dents ne s'écrivent pas. */
  var ISSUES = { extracted: ['sorti', '✓', 'EXTRACTED'], dead: ['mort', '✝', 'DIED'], inDungeon: ['sorti', '✓', 'FINISHED'] };
  function nomDuNiveau(ch) { return String(ch || '').replace(/_/g, ' ').toUpperCase(); }
  var runsEl = [];
  function nomDuPerso(id) { return String(id || '').replace(/_/g, ' ').toUpperCase(); }
  function peinsLesRuns(profil) {
    var R = ZONES && ZONES.zones && ZONES.zones.runs;
    if (!R || !Array.isArray(R.bannieres)) return;
    if (runsEl.length === 0) {
      R.bannieres.forEach(function (r) {
        var d = document.createElement('div'); d.className = 'pnc-run vide'; d.style.cssText = pct(r);
        racine.appendChild(d); runsEl.push(d);
      });
    }
    var liste = [];
    try { var l = profil && profil.options ? profil.options.derniersRuns : null; if (Array.isArray(l)) liste = l.slice(-6).reverse(); } catch (e) { liste = []; }
    runsEl.forEach(function (d, i) {
      var x = liste[i];
      d.innerHTML = ''; d.className = 'pnc-run';
      if (!x || typeof x !== 'object') { d.classList.add('vide'); d.removeAttribute('aria-label'); return; }
      var is = ISSUES[x.issue] || null;
      if (is) d.classList.add(is[0]);
      var med = document.createElement('div'); med.className = 'pnc-med';
      /* S1710 · note 541 ② — le médaillon était VIDE : `art/personnages/<perso>.webp` manque pour le Necromancer (et tout
         perso neuf) ; `grand/` porte les vingt. L'ancien chemin reste dessous, en second calque. */
      med.style.backgroundImage = "url('/art/personnages/grand/" + String(x.perso || '') + ".webp'), url('/art/personnages/" + String(x.perso || '') + ".webp')";
      d.appendChild(med);
      if (is) { var s = document.createElement('div'); s.className = 'pnc-sceau'; s.textContent = is[1]; d.appendChild(s); }
      var finie = true;   /* S2086 · 727 ① (a) */
      if (finie && typeof x.dents === 'number') { var dn = document.createElement('div'); dn.className = 'pnc-dents'; dn.textContent = '+' + x.dents + ' 🦷'; d.appendChild(dn); }
      var bu = document.createElement('div'); bu.className = 'pnc-bulle';
      var lignes = [];
      var campagne = typeof x.campagne === 'string' && x.campagne !== '';
      lignes.push(campagne ? 'CAMPAIGN · ' + nomDuNiveau(x.campagne) : x.arcade === true ? 'ARCADE' : (MODES[x.mode] || String(x.mode || '').toUpperCase()));
      if (is) lignes.push(is[2]);
      if (finie && typeof x.place === 'number' && !(campagne && x.sieges === 1)) lignes.push('PLACE ' + x.place + (typeof x.sieges === 'number' ? ' / ' + x.sieges : ''));
      if (x.arcade === true && typeof x.scoreArcade === 'number') lignes.push(x.scoreArcade + ' PTS');   /* S2086 · 727 ① (c) : son score de run */
      else if (finie && typeof x.points === 'number') lignes.push(x.points + ' PTS');
      if (finie && typeof x.dents === 'number') lignes.push('+' + x.dents + ' TEETH');
      if (typeof x.t === 'number') { try { lignes.push(new Date(x.t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })); } catch (e) { /* */ } }
      var t = document.createElement('b'); t.textContent = nomDuPerso(x.perso); bu.appendChild(t);
      lignes.forEach(function (s) { var r = document.createElement('div'); r.textContent = s; bu.appendChild(r); });
      d.appendChild(bu);
      d.setAttribute('aria-label', nomDuPerso(x.perso) + ' · ' + lignes.join(' · '));
    });
  }

  /* ── l'arrivee : les noms 2 s, puis le fondu (§5) ─────────────────────────────── */
  function montreLesNoms() {
    clearTimeout(minuterieNoms);
    racine.classList.add('noms');
    minuterieNoms = setTimeout(function () { racine.classList.remove('noms'); }, 2000);
  }

  function cligne() {
    clearTimeout(minuterieCligne);
    minuterieCligne = setTimeout(function () {
      if (gob && racine && actif()) { gob.classList.add('cligne'); setTimeout(function () { gob.classList.remove('cligne'); }, 120); }
      cligne();
    }, 6000 + Math.floor(Math.random() * 4000));
  }

  function actif() {
    var s = document.getElementById('screen');
    return !!(s && s.classList.contains('pnc-on'));
  }

  /* Note 769 — le menu classique porte son retour a la scene, sous ses lignes */
  function poseLeRetour(la) {
    var m = document.querySelector('#v-title .foot'), b = document.getElementById('pnc-retour');
    if (!la) { if (b) b.remove(); return; }
    if (!m || b) return;
    b = document.createElement('button'); b.type = 'button'; b.id = 'pnc-retour'; b.textContent = '\u25C2 NEW HOME';
    b.addEventListener('click', function () { poseOpt('menuClassique', false); surLaVue('title'); });
    m.insertBefore(b, m.firstChild);
  }

  /* appele par `set(v)` de l'ecran titre, a chaque changement de vue */
  function surLaVue(v) {
    if (!ZONES) return;
    if (!racine) bâtis();
    var on = v === 'title' && !classique();
    var s = document.getElementById('screen');
    var etait = s.classList.contains('pnc-on');
    s.classList.toggle('pnc-on', on);
    poseLeRetour(v === 'title' && !on);
    if (!on) { fermeLePanneau(); if (video) video.pause(); return; }
    suisLHeure();
    if (video) { try { var p = video.play(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* */ } }
    relis(true);
    montreLesNoms();
    /* note 751 (1) : je sors d'une lecon — le gobelin m'attend avec mes dents (`main.ts`, la cloture) */
    try {
      if (window.sessionStorage.getItem('ll.gobelin.retour') === '1' && window.LLGoblinDen) { window.sessionStorage.removeItem('ll.gobelin.retour'); window.LLGoblinDen.ouvre(); relis(false); }
    } catch (e) { /* stockage refuse : il attend dans son coin */ }
    if (!etait) cligne();
  }

  /* Alt maintenu = tous les noms ; Echap sur la scene = le petit panneau */
  document.addEventListener('keydown', function (e) {
    if (!racine || !actif()) return;
    if (e.key === 'Alt') { e.preventDefault(); clearTimeout(minuterieNoms); racine.classList.add('noms'); return; }
    if (e.key === 'Escape') {
      var ouvert = ['quit', 'drawer', 'burn', 'notes-patch', 'gradepop'].some(function (id) {
        var el = document.getElementById(id); return el && (id === 'notes-patch' || id === 'gradepop' || el.classList.contains('on'));
      });
      if (document.querySelector('#gden-voile, #tu-q, .gd-voile, .pack-voile')) ouvert = true;
      if (ouvert) return;
      if (panneau.classList.contains('on')) fermeLePanneau(); else ouvreLePanneau();
    }
  }, true);   /* capture : lu AVANT le gestionnaire du titre, qui ferme la confirmation QUIT */
  document.addEventListener('keyup', function (e) {
    if (e.key === 'Alt' && racine) racine.classList.remove('noms');
  });
  window.addEventListener('blur', function () { if (racine) racine.classList.remove('noms'); });
  /* le profil change (un esprit, un grade) : on relit sans rejouer l'arrivee */
  window.addEventListener('storage', function () { if (actif()) relis(true); });

  /* les trois lignes d'OPTIONS (§9), posees par `peinsLaLangue` */
  function lignesOptions(box) {
    var t = document.createElement('div'); t.className = 'langue-titre'; t.textContent = 'HOME'; t.style.marginTop = '2.4cqh'; box.appendChild(t);
    [['menuClassique', 'CLASSIC MENU'], ['hq', 'HIGH QUALITY BACKGROUND (4K)'], ['reduit', 'REDUCED ANIMATIONS (still image)']].forEach(function (x) {
      var on = opts()[x[0]] === true;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'langue-btn' + (on ? ' on' : '');
      b.textContent = (on ? '■  ' : '□  ') + x[1];
      b.addEventListener('click', function () {
        poseOpt(x[0], !on);
        if (racine && (x[0] === 'hq' || x[0] === 'reduit')) poseLaVideo();
        if (typeof window.peinsLaLangue === 'function') window.peinsLaLangue();
      });
      box.appendChild(b);
    });
  }

  var api = { SCENES: SCENES, scenePour: scenePour, chanceDeNeige: chanceDeNeige, suisLHeure: suisLHeure, CLE_ISSUE: CLE_ISSUE, scene: function () { return SCENE.cle; }, CLE_SCENE_DEV: CLE_SCENE_DEV, surLaVue: surLaVue, lignesOptions: lignesOptions, relis: relis, espritDemande: null, actif: actif };
  window.LLHomePnc = api;
  style();
  /* Note 769 — un seul essai : une coupure d'une seconde au lancement laissait l'ancien HOME toute la partie. Cinq essais. */
  (function charge(n) {
    fetch(ART + 'home_zones.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (z) {
      if (!z || !z.zones) { if (n < 5) setTimeout(function () { charge(n + 1); }, 1000 * n * n); return; }
      ZONES = z;
      surLaVue(typeof window.__llVue === 'function' ? window.__llVue() : 'title');
    });
  }(1));
}());
