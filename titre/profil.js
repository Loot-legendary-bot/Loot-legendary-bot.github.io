/*
 * profil.js — LE PROFIL DU JOUEUR, LOCAL (S1299 · P-1, note 183).
 *
 * Croze : *« ya pas de profil utilisateur »*. Phrase : *« Au titre je vois mon
 * pseudo, mes dents et mon Sang, mon rang, et ils sont encore là quand je
 * relance le jeu. »*
 *
 * Décision du classeur (note 183) : profil LOCAL d'abord, UN fichier JSON
 * versionné (`schema_version`), lu au lancement, écrit à chaque changement ;
 * `localStorage` sous la clé unique `ll.profil.v1` tant qu'on est dans le
 * navigateur (`userData` sous Electron, plus tard, derrière le MÊME module).
 *
 * ⚑ **UN SEUL MODULE, ET IL EST ICI** — sur le patron de `curseur.js` : un
 * script classique, chargé en tête par le titre (`ecran_titre.html`) ET par le
 * jeu (`index.html`), parce que le titre lit son profil de façon SYNCHRONE dès
 * sa première ligne. `src/profil.ts` n'est que sa façade typée pour `main.ts` :
 * il ne connaît ni la clé ni le schéma.
 *
 * Les valeurs de départ ne sont pas inventées : la bourse de départ est
 * `docs/MONNAIE.md §14` (300 dents — Croze, 12/10 ; S1427) ; le Sang s'ACHÈTE (§4, reco A) : 0 ;
 * le pseudo et le rang sont ceux que le titre affichait en dur (aucune règle de
 * rang n'existe encore — une ligne de file, pas une invention).
 */
/* S1466 - note 349 (1) : LE SON A 50 % PAR DEFAUT. Le volume MAITRE (`volMaster` de `ll.options.son`)
   passe a 0,5 quand il n'a jamais ete pose ; un reglage reste a l'ancien defaut (1) est ramene a 0,5
   UNE fois (la marque `maitre50`), puis le curseur d'OPTIONS fait foi pour toujours. Ici parce que ce
   script est charge en tete par le titre ET par le jeu, avant tout lecteur du volume. */
(function () {
  try {
    var r = JSON.parse(window.localStorage.getItem('ll.options.son') || 'null');
    if (r === null || typeof r !== 'object') r = {};
    if (r.maitre50 === true) return;
    if (typeof r.volMaster !== 'number' || !isFinite(r.volMaster) || r.volMaster >= 1) r.volMaster = 0.5;
    r.maitre50 = true;
    window.localStorage.setItem('ll.options.son', JSON.stringify(r));
  } catch (e) { /* stockage refuse : le defaut du lecteur vaut */ }
})();

(function () {
  'use strict';
  var CLE = 'll.profil.v1';
  var SCHEMA = 1;

  /* S1348 · BW-6 (note 199, verdict #45 A de Croze) — le profil NEUF ne porte
     AUCUN personnage : le premier lancement en fait choisir UN parmi le trio
     (écran titre, `lePremierLancement`), les deux autres se gagnent sur le mur.
     Un profil déjà écrit garde ce qu'il a : `complete` ne vide jamais une liste. */
  var PERSOS_DE_DEPART = [];
  /* S1514 - note 379 (verdict Croze 25/10) : « the cook, the mailman ou the necromancer, dans cet ordre » ;
     The Green sort du trio et se gagne au mur comme les autres. Un profil qui l'a deja le garde. */
  /* Note 776 (Croze, 26/12) : The Poisoner prend la place de The Mailman — feu, poison, givre, trois façons de jouer ; c'est elle
     que les leçons apprennent. L'ordre est celui des bocaux peints de `professeur.js`. The Mailman se gagne au mur. */
  var TRIO_DE_DEPART = ['the_cook', 'the_poisoner', 'the_necromancer'];

  function neuf() {
    return {
      schema_version: SCHEMA,
      pseudo: 'Croze',
      dents: 300,
      sang: 0,
      rang: 'Bronze III',
      personnages: {},
      /* S1340 · PR-1 (note 194) — `persos` : les personnages possédés (ids du
         jeu). Au départ, les six que le Vault montrait déjà possédés (Q-PR1,
         veto d'un mot). `des` : les peaux achetées — `bones` l'est d'office. */
      possede: { persos: PERSOS_DE_DEPART.slice(), des: [], curseurs: [], dos: [], peaux: [], foils: [], tapis: [], colonnes: [] },  /* S1426 - FL-1 : les Foils (ids de cartes de loot) ; S1607 - 445 (2) : les tapis du bac */
      equipe: { de: null, curseur: null, dos: null, tapis: null, colonne: null },   /* colonne : null = le marbre */   /* tapis : null = le vert (le serveur lit `equipe.tapis`, salons.ts) */
      bounty: {},
      today: [],
      options: {},
      /* S1411 - CX-1 (note 229, CODEX 2) : ce que le jeu t'a montre face
         visible, par famille ; ecrit par le jeu (`noteLesDecouvertes`). */
      codex: { seen: { tiles: [], traps: [], mobs: [], chests: [], loots: [], quests: [] } }
    };
  }

  /* Un profil lu est COMPLÉTÉ champ à champ par le neuf : un profil écrit par
     une version plus ancienne garde tout ce qu'il a, et gagne ce qui manque. */
  function complete(p) {
    var n = neuf();
    if (p === null || typeof p !== 'object') return n;
    for (var k in n) {
      if (!(k in p) || p[k] === null && n[k] !== null) p[k] = n[k];
    }
    /* S1340 · PR-1 — un profil d'avant PR-1 gagne ses sous-listes manquantes. */
    if (typeof p.possede !== 'object' || p.possede === null) p.possede = n.possede;
    for (var s in n.possede) {
      if (!Array.isArray(p.possede[s])) p.possede[s] = n.possede[s];
    }
    /* S1411 - CX-1 : un profil d'avant le CODEX gagne ses listes vides. */
    if (typeof p.codex !== 'object' || p.codex === null || typeof p.codex.seen !== 'object' || p.codex.seen === null) {
      p.codex = n.codex;
    }
    for (var f in n.codex.seen) {
      if (!Array.isArray(p.codex.seen[f])) p.codex.seen[f] = [];
    }
    if (typeof p.dents !== 'number' || !isFinite(p.dents)) p.dents = n.dents;
    if (typeof p.sang !== 'number' || !isFinite(p.sang)) p.sang = n.sang;
    /* S1419 - note 241 (8) : Croze a encore des offrandes x13 d'avant les essences —
       elles retombent a zero UNE fois, au premier lancement qui lit ce profil. */
    if (typeof p.migrations !== 'object' || p.migrations === null) p.migrations = {};
    if (p.migrations.offrandes_241 !== true) {
      p.offrandes = [];
      if (p.mur && typeof p.mur === 'object') p.mur.offertes = [];
      p.migrations.offrandes_241 = true;
      pose(p);   /* ecrit tout de suite, fichier du dossier compris */
    }
    /* S1428 - note 265 (1) : le depart etait 2048 dents jusqu'au 12/10 (MONNAIE 14 : 300).
       Un profil ecrit avant, jamais depense ni gagne (exactement 2048), est un profil
       NEUF d'avant la regle : il repart a 300, UNE fois. Un solde gagne n'est pas touche. */
    if (p.migrations.depart_300_265 !== true) {
      if (p.dents === 2048) p.dents = 300;
      p.migrations.depart_300_265 = true;
      pose(p);
    }
    p.schema_version = SCHEMA;
    return p;
  }

  function lis() {
    var brut = null;
    try { brut = window.localStorage.getItem(CLE); } catch (e) { brut = null; }
    if (brut === null) {
      var p0 = neuf();
      pose(p0);   /* le premier lancement ÉCRIT : le second relit la même chose */
      return p0;
    }
    try { return complete(JSON.parse(brut)); } catch (e) { return neuf(); }
  }

  /* S1779 - note 588 (1) : UN PERSO DEBLOQUE NE TENAIT PAS. Un achat ecrivait le profil
     DEUX fois dans le meme tick (`PROFILE.gold -=` puis `gardeLesPossessions()`), et chaque
     ecriture partait en `fetch keepalive` vers `/__profil` (et vers le serveur, connecte).
     Chrome plafonne a 64 Kio la somme des corps keepalive EN VOL : la derniere - celle qui
     porte `possede.persos` - etait rejetee sans bruit ; deux PUT en vol pouvaient aussi
     arriver dans le desordre. Au chargement suivant le fichier gagnait : les dents etaient
     parties, le perso revenait sous cadenas. Desormais :
       - les ecritures d'un meme tick se FONDENT en une (micro-tache) : un achat = une ecriture ;
       - UNE ecriture en vol par canal (fichier, serveur), la derniere en attente gagne ;
       - une ecriture rejetee repart SANS keepalive, et une qui echoue est retentee ;
       - le profil porte `ecrit_le` : au chargement, un fichier (ou un compte) plus VIEUX que
         la copie du navigateur ne l'efface pas - c'est la copie qui repart vers lui. */
  var CANAUX = {};
  var aFondre = null;
  function horodate(p) {
    var t = Date.now();
    var avant = typeof p.ecrit_le === 'number' && isFinite(p.ecrit_le) ? p.ecrit_le : 0;
    p.ecrit_le = t > avant ? t : avant + 1;
  }
  function canal(nom) {
    if (!CANAUX[nom]) CANAUX[nom] = { enVol: false, attente: null, essais: 0 };
    return CANAUX[nom];
  }
  function part(nom, envoi, sansKeepalive) {
    var c = canal(nom);
    c.enVol = true;
    var garde = !sansKeepalive && envoi.corps.length < 28000;   /* deux canaux en vol < 64 Kio */
    var fini = function (ok) {
      c.enVol = false;
      if (c.attente !== null) { var s = c.attente; c.attente = null; c.essais = 0; part(nom, s, false); return; }
      if (!ok && c.essais < 3) { c.essais += 1; c.attente = null; setTimeout(function () { if (!c.enVol && c.attente === null) part(nom, envoi, true); }, 400 * c.essais); return; }
      c.essais = 0;
    };
    try {
      fetch(envoi.url, { method: 'PUT', body: envoi.corps, keepalive: garde, headers: envoi.entetes })
        .then(function (r) { fini(r.ok || (r.status >= 400 && r.status < 500)); },
          function () {
            /* rejete (plafond keepalive, ou hors ligne) : il repart SANS keepalive */
            if (garde) { c.enVol = false; if (c.attente === null) { part(nom, envoi, true); } else { fini(false); } return; }
            fini(false);
          });
    } catch (e) { c.enVol = false; }
  }
  function envoie(nom, envoi) {
    var c = canal(nom);
    if (c.enVol) { c.attente = envoi; return; }
    part(nom, envoi, false);
  }
  function expedie(p) {
    /* S1424 · NET-1 (note 249 ①) — connecté, le profil part au serveur à CHAQUE
       écriture (le titre comme la page de jeu : la session porte l'adresse). */
    try {
      var cpt = JSON.parse(window.localStorage.getItem('ll.compte.v1') || 'null');
      if (cpt && cpt.pret === true && typeof cpt.token === 'string' && typeof cpt.base === 'string') {
        envoie('serveur', { url: cpt.base + '/profile', corps: JSON.stringify({ profile: p }),
          entetes: { 'content-type': 'application/json', authorization: 'Bearer ' + cpt.token } });
      }
    } catch (e) { /* pas de session lisible */ }
    /* S1379 · PK-1 (note 210 ②) — dans le PAQUET PORTABLE, le profil vit aussi
       dans `profil.json`, à côté du `JOUER.bat`. */
    if (window.LL_PORTABLE === true || window.LL_FICHIER_PROFIL === true) {
      envoie('fichier', { url: '/__profil', corps: JSON.stringify(p), entetes: { 'content-type': 'application/json' } });
    }
  }

  function pose(p) {
    horodate(p);
    try { window.localStorage.setItem(CLE, JSON.stringify(p)); }
    catch (e) { /* un navigateur peut refuser le stockage : la page vit quand même */ }
    /* L'écran de jeu lit le pseudo sous cette clé depuis S1202 : elle suit. */
    try { window.localStorage.setItem('ll.profil.pseudo', String(p.pseudo || '')); } catch (e) { /* idem */ }
    /* les ecritures d'un meme tick se fondent : la derniere part, une seule fois */
    var premier = aFondre === null;
    aFondre = p;
    if (premier) {
      Promise.resolve().then(function () { var q = aFondre; aFondre = null; if (q !== null) expedie(q); });
    }
  }
  /* la page s'en va avec une ecriture en attente : elle part en keepalive, une par canal */
  try {
    window.addEventListener('pagehide', function () {
      for (var nom in CANAUX) {
        var c = CANAUX[nom];
        if (c.attente !== null && c.attente.corps.length < 28000) {
          try { fetch(c.attente.url, { method: 'PUT', body: c.attente.corps, keepalive: true, headers: c.attente.entetes }); } catch (e) { /* rien */ }
          c.attente = null;
        }
      }
    });
  } catch (e) { /* pas de fenetre */ }
  function ecritLe(brut) {
    try { var o = JSON.parse(brut); return o && typeof o.ecrit_le === 'number' && isFinite(o.ecrit_le) ? o.ecrit_le : 0; }
    catch (e) { return 0; }
  }

  /* PK-1 — au chargement, le fichier du dossier fait foi (un autre port, une
     autre machine : le profil suit le dossier, pas le navigateur) — SAUF s'il est
     plus VIEUX que la copie du navigateur (S1779 - 588 (1)) : une ecriture perdue
     en route ne remet plus le cadenas, c'est la copie qui repart vers le fichier. */
  if (window.LL_PORTABLE === true || window.LL_FICHIER_PROFIL === true) {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', '/__profil', false);
      x.send(null);
      if (x.status === 200) {
        JSON.parse(x.responseText);
        var ici = null;
        try { ici = window.localStorage.getItem(CLE); } catch (e) { ici = null; }
        if (ici !== null && ecritLe(ici) > ecritLe(x.responseText)) {
          envoie('fichier', { url: '/__profil', corps: ici, entetes: { 'content-type': 'application/json' } });
        } else {
          window.localStorage.setItem(CLE, x.responseText);
        }
      }
    } catch (e) { /* pas de fichier lisible : on part de la copie du navigateur */ }
  }

  function modifie(f) {
    var p = lis();
    f(p);
    pose(p);
    return p;
  }

  /* La vue du titre : ses noms d'hier (`gold`, `rank`) branchés sur le profil.
     `PROFILE.gold -= prix` ÉCRIT donc le solde — le titre n'a pas une ligne de
     plus à changer pour que ses achats restent au relancement. */
  function vueDuTitre() {
    var v = {};
    Object.defineProperty(v, 'pseudo', { get: function () { return lis().pseudo; },
      set: function (x) { modifie(function (p) { p.pseudo = String(x); }); } });
    Object.defineProperty(v, 'gold', { get: function () { return lis().dents; },
      set: function (x) { modifie(function (p) { p.dents = Math.max(0, Math.round(Number(x) || 0)); }); } });
    Object.defineProperty(v, 'sang', { get: function () { return lis().sang; },
      set: function (x) { modifie(function (p) { p.sang = Math.max(0, Math.round(Number(x) || 0)); }); } });
    Object.defineProperty(v, 'rank', { get: function () { return lis().rang; },
      set: function (x) { modifie(function (p) { p.rang = String(x); }); } });
    return v;
  }

  /* `VOIR-PREMIER-LANCEMENT.bat` (note 196 : « un profil vide »). ⚠ SEULEMENT sur
     le port du raccourci (5254 — le stockage est propre à chaque port : le profil
     de Croze n'est jamais touché), et UNE fois par onglet : après le choix, le
     profil vit normalement. Posé ICI parce que ce fichier se charge avant la page. */
  try {
    if (new URLSearchParams(window.location.search).get('profil_de_test') === 'vide'
        && window.location.port === '5254' && !window.sessionStorage.getItem('ll.test.vide')) {
      window.localStorage.removeItem(CLE);
      window.sessionStorage.setItem('ll.test.vide', '1');
    }
  } catch (e) { /* stockage refusé : le raccourci montre le profil tel qu'il est */ }

  /* S1379 · note 210 ① — le bandeau MODE RICHE, discret, en haut, sur les DEUX
     pages tant que le profil porte `options.riche` (posé par `?riche=1` sur le
     port de VOIR-RICHE.bat, `ecran_titre.html`). */
  function bandeauRiche() {
    var p = lis();
    if (!(p && p.options && (p.options.profilDeTest === true || p.options.riche === true))) { return; }
    if (document.getElementById('ll-mode-riche')) { return; }
    var b = document.createElement('div');
    b.id = 'll-mode-riche';
    b.textContent = 'TEST PROFILE';   /* S1393 - note 215 (1) : TOUT DEVERROUILLER */
    b.style.cssText = 'position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:2147483000;'
      + 'pointer-events:none;font:700 11px/1 monospace;letter-spacing:.3em;padding:4px 12px;'
      + 'color:#e8d9a8;background:rgba(40,8,8,.72);border:1px solid rgba(232,217,168,.45)';
    document.body.appendChild(b);
  }
  if (document.body) { bandeauRiche(); }
  else { document.addEventListener('DOMContentLoaded', bandeauRiche); }

  window.LLProfil = { CLE: CLE, SCHEMA: SCHEMA, ecritLe: ecritLe, TRIO_DE_DEPART: TRIO_DE_DEPART, neuf: neuf, lis: lis, pose: pose, modifie: modifie, vueDuTitre: vueDuTitre };
})();
