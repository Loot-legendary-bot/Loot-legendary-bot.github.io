/*
 * protour.js — S1676 · note 495 ① + 496 : FIND MATCH, la file du DUNGEON PRO TOUR.
 *
 * Phrase de Croze (R3) : *« on est deux connectés, chacun clique PLAY → DUNGEON PRO TOUR → FIND
 * MATCH : je vois « searching… n / 6 players » et les secondes, CANCEL me sort, et quand la table
 * est faite on est emmenés ensemble au choix des persos, sans code. »*
 *
 * Le serveur est seul juge de la file (`packages/server/src/protour.ts`, palier 1202) :
 *   POST   /protour/queue → entre   { position, trouves, attendus, secondes, match }
 *   GET    /protour/queue → l'état (toutes les 3 s ; trois appels manqués = sorti de la file)
 *   DELETE /protour/queue → CANCEL
 *   402 NO_TICKET : pas de ticket en poche (le Vault le vend, 500 dents).
 * `match` = `MATCH_FOUND { roomCode, sieges, timer, protour }`, rendu UNE fois : le salon est créé
 * par le serveur, on le rejoint comme par code (`LLSalon.entre`, mode automatique : PRÊT tout seul,
 * l'hôte que le serveur a désigné lance dès que tous les sièges sont assis et prêts).
 * Le ticket est débité AU SERVEUR au lancement ; l'écran recopie le compte du serveur dans le profil
 * local, sinon la prochaine écriture du profil (PUT /profile) rendrait le ticket.
 * Aucune règle ici : l'écran affiche ce que la file répond.
 *
 * Note 756 ⑨ (Croze, 24/12) — LE 2V2(V2) À DEUX : *« j'ouvre DUNGEON PRO TOUR, 2V2(V2), INVITE FRIEND : je clique sur
 * Benoit, il accepte de chez lui, je le vois à côté de moi, on cherche à deux et on est dans la même équipe. »*
 * Le serveur garde le duo (`packages/server/src/duos.ts`) : GET /protour/duo dit qui est là, mon ami, mes invitations ;
 * POST { invite } | { reponse: 'OUI' | 'NON' } ; DELETE = je le quitte. La file des équipes : /protour/queue?format=DUO.
 * Quand mon ami lance la recherche, mon écran y entre tout seul : on cherche à deux ou pas du tout.
 */
(function () {
  'use strict';

  var INTERVALLE_MS = 3000;
  var PHRASES = {
    NO_TICKET: window.LL_DPT_GRATUIT === true ? 'No ticket reached the server — search again. Free entry for now.'
      : 'No Dungeon Pro Tour ticket in your pocket — the Vault sells them (500 teeth).',
    NO_PROFILE: 'Your profile is not on the server yet — play one game online, then try again.',
    UNAUTHORIZED: 'Your session ended. Log in again.',
    TOO_MANY_REQUESTS: 'The server asks us to slow down — searching again in a moment.',
    RESEAU: 'The server does not answer. Try again later.',
    NO_ACCOUNT: 'Nobody plays under that name.',
    NOT_HERE: 'Not on the home screen right now.',
    YOURSELF: 'That is you.',
    TAKEN: 'Already teamed up with someone else.',
    ALREADY_TWO: 'You already have a teammate.',
    INVITE_GONE: 'That invitation has expired.',
    NOT_FOUND: 'Teams of two open with the next server update.'
  };
  function phrase(code) {
    if (code === 'RESEAU' && window.LLCompte && window.LLCompte.sansReponse) {
      return window.LLCompte.sansReponse(window.LLCompte.serveur());
    }
    return PHRASES[code] || ('The server refused (' + code + ').');
  }

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt !== undefined) { e.textContent = txt; }
    return e;
  }
  function style() {
    if (document.getElementById('pt-style')) { return; }
    var s = document.createElement('style');
    s.id = 'pt-style';
    s.textContent =
      '#protour{position:absolute;inset:0;z-index:79;display:grid;place-items:center;overflow:hidden;background:#070605}' +
      '#protour .pt-fond{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.38) saturate(1.15)}' +
      '#protour .pt-voile{position:absolute;inset:0;background:radial-gradient(70% 60% at 50% 50%,rgba(7,6,5,.35) 0%,rgba(7,6,5,.92) 100%)}' +
      '#protour .pt-cb{position:relative;width:46cqw;padding:4.5cqh 3.2cqw;text-align:center;background:rgba(10,8,7,.86);' +
      'border:.25cqh solid rgba(163,35,29,.75);box-shadow:0 0 6cqh rgba(163,35,29,.35)}' +
      '#protour .pt-kick{font:700 1.6cqh/1 "Alegreya",Georgia,serif;letter-spacing:.24em;text-transform:uppercase;color:#cf5a4c}' +
      '#protour h2{margin:1.2cqh 0 2.4cqh;font:900 6cqh/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;' +
      'letter-spacing:.06em;text-transform:uppercase;color:#efece3}' +
      '#protour .pt-compte{font:900 9cqh/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;color:#efece3}' +
      '#protour .pt-compte i{font-style:normal;color:#8d8577}' +
      '#protour .pt-sous{margin:.6cqh 0 2.4cqh;font:400 2cqh/1.3 "Alegreya",Georgia,serif;color:#b9b0a0}' +
      '#protour .pt-jauge{height:1.2cqh;margin:0 auto 1cqh;width:80%;background:#1b1714;border:.15cqh solid #3a3631}' +
      '#protour .pt-jauge b{display:block;height:100%;width:100%;background:#a3231d;transition:width .9s linear}' +
      '#protour .pt-sec{font:700 2.2cqh/1 "Alegreya",Georgia,serif;color:#e9e4d8}' +
      '#protour .pt-dit{min-height:2.6cqh;margin:2cqh 0 0;font:400 1.9cqh/1.35 "Alegreya",Georgia,serif;color:#9d9586}' +
      '#protour .pt-dit.err{color:#e0564c}' +
      '#protour .pt-row{display:flex;gap:1.2cqw;justify-content:center;margin-top:2.6cqh}' +
      '#protour button{all:unset;cursor:pointer;padding:1.3cqh 2.4cqw;font:900 2.1cqh/1 "Big Shoulders Display","Arial Black",sans-serif;' +
      'text-transform:uppercase;letter-spacing:.06em;color:#cfc6b4;border:.2cqh solid rgba(233,228,216,.35)}' +
      '#protour button.oui{background:#a3231d;color:#f4ecda;border-color:#a3231d}' +
      '#protour button:hover{color:#fff}' +
      '#protour .pt-duo{display:flex;justify-content:center;align-items:flex-end;gap:4cqw;margin:0 0 2.2cqh}' +
      '#protour .pt-duo>span{display:block;min-width:9cqw}' +
      '#protour .pt-duo img{display:block;height:11cqh;margin:0 auto .9cqh;filter:drop-shadow(0 .6cqh 1cqh #000)}' +
      '#protour .pt-duo .loin img{filter:brightness(.35) grayscale(1)}' +
      '#protour .pt-duo b{font:800 2.6cqh/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.05em;color:#efece3}' +
      '#protour .pt-duo i{display:block;margin-top:.5cqh;font:400 1.7cqh/1 "Alegreya",Georgia,serif;color:#cf5a4c}' +
      '#pt-amis{position:absolute;inset:0;z-index:78;display:grid;place-items:center;background:rgba(4,3,3,.74)}' +
      '#pt-amis .pa{width:34cqw;padding:3cqh 2.2cqw 2.6cqh;background:linear-gradient(#17110d,#0c0908);border:.2cqh solid #6d5327;box-shadow:0 3cqh 9cqh #000,inset 0 0 6cqh rgba(0,0,0,.6)}' +
      '#pt-amis h3{margin:0 0 2cqh;font:900 4cqh/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#efece3}' +
      '#pt-amis form{display:flex;gap:.8cqw;margin:0 0 1.8cqh}' +
      '#pt-amis input{all:unset;flex:1;padding:1.2cqh 1cqw;font:400 2.1cqh/1.2 "Alegreya",Georgia,serif;color:#f3ead6;background:#0a0807;border:.15cqh solid #4a3a26}' +
      '#pt-amis input:focus{border-color:#e9c46a}' +
      '#pt-amis .pa-liste{max-height:41cqh;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#6d5327 transparent}' +
      '#pt-amis .pa-l{display:grid;grid-template-columns:4.4cqh 1fr auto;align-items:center;gap:1cqw;padding:.8cqh .6cqw;border-bottom:.1cqh solid rgba(233,196,106,.14)}' +
      '#pt-amis .pa-l img{height:4.4cqh}' +
      '#pt-amis .pa-l b{font:800 2.4cqh/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.03em;color:#efece3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#pt-amis .pa-l span{font:400 1.8cqh/1 "Alegreya",Georgia,serif;color:#b9b0a0}' +
      '#pt-amis .pa-vide{padding:1.6cqh .6cqw;font:400 2cqh/1.35 "Alegreya",Georgia,serif;color:#b9b0a0}' +
      '#pt-amis .pa-dit{min-height:2.6cqh;margin:1.4cqh 0 1.6cqh;font:400 1.9cqh/1.35 "Alegreya",Georgia,serif;color:#e9c46a}' +
      '#pt-amis .pa-dit.err{color:#e0564c}' +
      '#pt-amis button,#pt-recu button{all:unset;cursor:pointer;padding:1.1cqh 1.5cqw;font:900 1.9cqh/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#cfc6b4;border:.18cqh solid rgba(233,228,216,.35)}' +
      '#pt-amis button.oui,#pt-recu button.oui{background:#a3231d;color:#f4ecda;border-color:#a3231d}' +
      '#pt-amis button:hover,#pt-recu button:hover{color:#fff;border-color:#e9c46a}' +
      '#pt-amis button:focus-visible,#pt-recu button:focus-visible{outline:.25cqh solid #e9c46a;outline-offset:.2cqh}' +
      '#pt-recu{position:absolute;left:50%;bottom:7cqh;z-index:82;display:flex;align-items:center;gap:1.6cqw;padding:1.8cqh 2cqw;transform:translateX(-50%);' +
      'background:linear-gradient(#1c1410,#0d0a08);border:.2cqh solid #b98a3c;box-shadow:0 2cqh 7cqh #000,0 0 5cqh rgba(233,196,106,.22);animation:pt-recu .45s cubic-bezier(.2,1.3,.4,1)}' +
      '#pt-recu img{height:9cqh}' +
      '#pt-recu b{display:block;font:900 2.9cqh/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#efece3;white-space:nowrap}' +
      '#pt-recu i{display:block;margin-top:.8cqh;font:400 1.9cqh/1 "Alegreya",Georgia,serif;color:#e9c46a;white-space:nowrap}' +
      '#pt-recu div.r{display:flex;gap:.8cqw}' +
      '@keyframes pt-recu{from{opacity:0;transform:translate(-50%,6cqh)}}';
    document.head.appendChild(s);
  }

  var voile = null, minuteur = null, actif = false, fenetreS = null;
  function session() { return window.LLCompte ? window.LLCompte.session() : null; }
  var format = 'FFA';   /* 756 ⑨ : la file où je cherche, FFA ou DUO */
  function appel(m) {
    if (!window.LLCompte) { return Promise.resolve({ ok: false, statut: 0, corps: { error: 'RESEAU' } }); }
    return window.LLCompte.appel(m, '/protour/queue' + (format === 'DUO' ? '?format=DUO' : ''));
  }
  function tablier(g) {
    var i = el('img'); i.alt = '';
    i.src = '/art/grades/tablier_' + String(typeof g === 'number' && g >= 1 && g <= 33 ? Math.round(g) : 1).padStart(2, '0') + '.webp';
    return i;
  }
  function moiMeme() {
    var p = null; try { p = window.LLProfil.lis(); } catch (e) { p = null; }
    var s = session();
    return { pseudo: s ? s.pseudo : 'You', grade: p && typeof p.grade === 'number' ? p.grade : 1 };
  }

  function arrete() {
    actif = false;
    if (minuteur !== null) { clearTimeout(minuteur); minuteur = null; }
  }
  function ferme() {
    arrete();
    if (voile) { voile.remove(); voile = null; }
  }

  function cadre() {
    style();
    var ecran = document.getElementById('screen') || document.body;
    if (!voile) {
      voile = el('div');
      voile.id = 'protour';
      voile.addEventListener('keydown', function (e) { e.stopPropagation(); });
      var fond = el('img', 'pt-fond'); fond.alt = '';
      fond.src = '/art/da/fonds/protour/salle_aux_braseros.webp';
      fond.onerror = function () { this.remove(); };
      voile.appendChild(fond);
      voile.appendChild(el('div', 'pt-voile'));
      var cb = el('div', 'pt-cb'); voile.appendChild(cb);
      ecran.appendChild(voile);
    }
    var b = voile.querySelector('.pt-cb');
    b.innerHTML = '';
    return b;
  }

  /* L'écran FIND MATCH : n / N, les secondes de la fenêtre, CANCEL. */
  function peint(etat, message, erreur) {
    var b = cadre();
    b.appendChild(el('div', 'pt-kick', 'Dungeon Pro Tour · ranked'));
    b.appendChild(el('h2', '', format === 'DUO' ? 'Find 2V2(V2) match' : 'Find match'));
    var enDuo = format === 'DUO';
    if (enDuo) {
      var paire = el('div', 'pt-duo'), je = moiMeme(), lui = etatDuo.ami;
      [[je, false], [lui, !!lui && etat !== null && etat.amiCherche === false]].forEach(function (q) {
        var c1 = el('span', q[1] || !q[0] ? 'loin' : ''); c1.appendChild(tablier(q[0] ? q[0].grade : 1));
        c1.appendChild(el('b', '', q[0] ? q[0].pseudo : 'Your teammate'));
        if (q[1]) { c1.appendChild(el('i', '', 'joining…')); }
        paire.appendChild(c1);
      });
      b.appendChild(paire);
    }
    if (etat && etat.position !== null) {
      var c = el('div', 'pt-compte');
      c.appendChild(document.createTextNode(String(etat.trouves)));
      c.appendChild(el('i', '', ' / ' + etat.attendus));
      b.appendChild(c);
      b.appendChild(el('div', 'pt-sous', 'searching… ' + etat.trouves + ' / ' + etat.attendus + ' players · ' + (enDuo ? 'six start at once' : 'a full table starts at once')));
      var sec = typeof etat.secondes === 'number' ? etat.secondes : null;
      /* S2092 - note 734 (3) : le serveur lance au bout de 30 s (212db32e9) ; l'echelle de la jauge est la PREMIERE
         valeur de `secondes` qu'il rend (plus de 120 ecrit ici) : la jauge part pleine et se vide jusqu'au lancement. */
      if (sec !== null && (fenetreS === null || sec > fenetreS)) { fenetreS = Math.max(1, sec); }
      var j = el('div', 'pt-jauge'); var barre = el('b'); j.appendChild(barre); b.appendChild(j);
      barre.style.width = sec === null || fenetreS === null ? '0%' : Math.max(0, Math.min(100, 100 * sec / fenetreS)) + '%';
      b.appendChild(el('div', 'pt-sec', sec === null ? '' : sec > 0
        ? sec + ' s — then the table starts with ' + (enDuo ? '4' : '2') + ' players or more'
        : 'Starting the table…'));
    } else if (!erreur) {
      b.appendChild(el('div', 'pt-sous', 'Entering the queue…'));
    }
    b.appendChild(el('p', 'pt-dit' + (erreur ? ' err' : ''), message || (window.LL_DPT_GRATUIT === true ? 'Free entry for now.' : 'Your ticket is used only when the game starts — never for a cancelled search.')));
    var row = el('div', 'pt-row'); b.appendChild(row);
    var cancel = el('button', erreur ? '' : 'oui', erreur ? 'Back' : 'Cancel');
    cancel.type = 'button';
    cancel.addEventListener('click', annule);
    row.appendChild(cancel);
  }

  function annule() {
    var etaitActif = actif;
    ferme();
    if (etaitActif) { appel('DELETE'); }
  }

  /* MATCH_FOUND : le compte du serveur recopié, puis le salon rejoint en automatique. */
  function trouve(match) {
    arrete();
    peint(null, 'Table found — ' + match.sieges + ' players. Joining…', false);
    var poursuit = function () {
      ferme();
      if (window.LLSalon && window.LLSalon.entre) {
        window.LLSalon.entre(match.roomCode, match.mode || 'FFA', { protour: true, timer: match.timer, sieges: match.sieges, mode: match.mode || 'FFA' });
      }
    };
    if (!window.LLCompte || !window.LLProfil) { poursuit(); return; }
    window.LLCompte.appel('GET', '/profile').then(function (r) {
      var t = r.ok && r.corps && r.corps.profile && r.corps.profile.tickets;
      if (t && typeof t.dpl === 'number') {
        window.LLProfil.modifie(function (p) {
          if (typeof p.tickets !== 'object' || p.tickets === null) { p.tickets = {}; }
          p.tickets.dpl = t.dpl;
        });
      }
      poursuit();
    }, poursuit);
  }

  function lit(r) {
    if (!actif) { return; }
    if (!r.ok) {
      var code = r.corps && r.corps.error ? r.corps.error : (r.statut === 0 ? 'RESEAU' : String(r.statut));
      if (code === 'TOO_MANY_REQUESTS') { peint(null, phrase(code), false); suivant(); return; }
      arrete();
      if (code === 'UNAUTHORIZED' && window.LLCompte) { ferme(); window.LLCompte.accueil(phrase(code)); return; }
      peint(null, phrase(code), true);
      return;
    }
    var etat = r.corps;
    /* un serveur d'avant la file à deux ignore `format` et m'assoirait à une table chacun pour soi : j'en sors */
    if (format === 'DUO' && typeof etat.format !== 'string') { arrete(); appel('DELETE'); peint(null, PHRASES.NOT_FOUND, true); return; }
    if (etat.match) { trouve(etat.match); return; }
    if (etat.position === null) {
      /* sorti de la file sans table (le ticket relu au lancement, ou trop longtemps sans nouvelles) */
      arrete();
      peint(null, format === 'DUO' && etatDuo.ami ? etatDuo.ami.pseudo + ' stopped the search.' : 'You are no longer in the queue — check your ticket, then search again.', true);
      return;
    }
    peint(etat, '', false);
    suivant();
  }
  function suivant() {
    if (!actif) { return; }
    minuteur = setTimeout(function () { minuteur = null; if (actif) { appel('GET').then(lit); } }, INTERVALLE_MS);
  }

  /* L'entrée : FIND MATCH sur la page du Pro Tour. */
  function cherche(f) {
    if (!session()) {
      if (window.LLCompte) { window.LLCompte.accueil('Log in to play the Dungeon Pro Tour.'); }
      return;
    }
    if (actif) { return; }
    format = f === 'DUO' ? 'DUO' : 'FFA';
    fermeLesAmis();
    actif = true; fenetreS = null;
    peint(null, '', false);
    /* S1799 - note 606 (1), TEMPORAIRE : sans ticket, un ticket est offert, et le profil est pose sur le serveur
       AVANT d'entrer dans la file (le serveur le debite au lancement, comme aujourd'hui). */
    var P = window.LLProfil ? window.LLProfil.lis() : null;
    if (window.LL_DPT_GRATUIT === true && P && window.LLTickets && window.LLTickets.enPoche(P).dpl < 1) {
      window.LLProfil.modifie(function (p) {
        if (typeof p.tickets !== 'object' || p.tickets === null) { p.tickets = { dpl: 0, daily: 0 }; }
        p.tickets.dpl = 1;
      });
      window.LLCompte.appel('PUT', '/profile', { profile: window.LLProfil.lis() }).then(function () {
        if (actif) { appel('POST').then(lit); }
      });
      return;
    }
    appel('POST').then(lit);
  }

  /* fermer l'onglet sort de la file (le serveur l'oublie aussi au bout de 10 s) */
  window.addEventListener('pagehide', function () {
    var s = session();
    if (!s) { return; }
    /* 756 ⑨ : je quitte le HOME, je ne suis plus dans la liste ; mon ami reste lié */
    try {
      fetch(s.base + '/protour/duo', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + s.token }, body: '{"parti":true}' });
    } catch (e) { /* le serveur l'oubliera seul */ }
    if (!actif) { return; }
    try {
      fetch(s.base + '/protour/queue', { method: 'DELETE', keepalive: true, headers: { authorization: 'Bearer ' + s.token } });
    } catch (e) { /* le serveur l'oubliera seul */ }
  });

  /* ─── 756 ⑨ : MON AMI ─────────────────────────────────────────────────────── */
  var etatDuo = { ami: null, invitation: null, envoyee: null, enLigne: [] };
  var amis = null, ditAmis = null, surDuo = null, duoMinuteur = null, filtre = '';
  function duoAppel(m, corps) {
    if (!session()) { return Promise.resolve({ ok: false, statut: 401, corps: { error: 'UNAUTHORIZED' } }); }
    return window.LLCompte.appel(m, '/protour/duo', corps);
  }
  function recoitDuo(r) {
    if (!r.ok || !r.corps) { return r; }
    etatDuo = { ami: r.corps.ami || null, invitation: r.corps.invitation || null, envoyee: r.corps.envoyee || null, enLigne: r.corps.enLigne || [] };
    if (amis && etatDuo.ami) { fermeLesAmis(); }
    peintLesAmis(); peintLInvitation();
    if (surDuo) { surDuo(etatDuo); }
    /* mon ami a lancé la recherche : j'y entre aussi */
    if (etatDuo.ami && etatDuo.ami.cherche && !actif && !voile) { cherche('DUO'); }
    return r;
  }
  function pageOuverte() { var v = document.querySelector('#v-match.ranked'); return !!v && v.offsetParent !== null; }
  function passeDuo() {
    if (duoMinuteur !== null) { clearTimeout(duoMinuteur); duoMinuteur = null; }
    var suite = function () { duoMinuteur = setTimeout(passeDuo, amis || etatDuo.ami || pageOuverte() ? 3000 : 10000); };
    if (!session() || actif) { suite(); return; }
    duoAppel('GET').then(recoitDuo).then(suite, suite);
  }
  function envoie(corps, err) {
    return duoAppel('POST', corps).then(function (r) {
      if (!r.ok) {
        var code = r.corps && r.corps.error ? r.corps.error : (r.statut === 0 ? 'RESEAU' : String(r.statut));
        ditAmis = { texte: phrase(code), err: true }; if (err) { err(phrase(code)); }
        peintLesAmis(); return r;
      }
      ditAmis = null; return recoitDuo(r);
    });
  }
  function fermeLesAmis() { if (amis) { amis.remove(); amis = null; ditAmis = null; filtre = ''; } }
  function ouvreLesAmis() {
    if (!session()) { if (window.LLCompte) { window.LLCompte.accueil('Log in to invite a friend.'); } return; }
    style(); fermeLesAmis();
    amis = el('div'); amis.id = 'pt-amis';
    amis.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') { fermeLesAmis(); } });
    amis.addEventListener('mousedown', function (e) { if (e.target === amis) { fermeLesAmis(); } });
    var c = el('div', 'pa'); amis.appendChild(c);
    c.appendChild(el('h3', '', 'Invite friend'));
    var f = el('form'); var champ = el('input'); champ.type = 'text'; champ.maxLength = 24; champ.spellcheck = false; champ.autocomplete = 'off'; champ.placeholder = 'Name';
    var b1 = el('button', 'oui', 'Invite'); b1.type = 'submit';
    champ.addEventListener('input', function () { filtre = champ.value.trim().toLowerCase(); peintLesAmis(); });
    f.addEventListener('submit', function (e) { e.preventDefault(); if (champ.value.trim()) { envoie({ invite: champ.value.trim() }); } });
    f.appendChild(champ); f.appendChild(b1); c.appendChild(f);
    c.appendChild(el('div', 'pa-liste')); c.appendChild(el('div', 'pa-dit'));
    var x = el('button', '', 'Close'); x.type = 'button'; x.addEventListener('click', fermeLesAmis); c.appendChild(x);
    (document.getElementById('screen') || document.body).appendChild(amis);
    peintLesAmis(); champ.focus(); passeDuo();
  }
  function peintLesAmis() {
    if (!amis) { return; }
    var l = amis.querySelector('.pa-liste'), d = amis.querySelector('.pa-dit');
    l.innerHTML = '';
    var qui = etatDuo.enLigne.filter(function (j) { return filtre === '' || j.pseudo.toLowerCase().indexOf(filtre) >= 0; });
    if (qui.length === 0) { l.appendChild(el('div', 'pa-vide', filtre === '' ? 'Nobody else is on the home screen right now.' : 'Nobody by that name on the home screen.')); }
    qui.forEach(function (j) {
      var r = el('div', 'pa-l'); r.appendChild(tablier(j.grade)); r.appendChild(el('b', '', j.pseudo));
      var env = etatDuo.envoyee && etatDuo.envoyee.pseudo.toLowerCase() === j.pseudo.toLowerCase() ? etatDuo.envoyee : null;
      if (!j.libre) { r.appendChild(el('span', '', 'has a teammate')); }
      else if (env && !env.non) { r.appendChild(el('span', '', 'invited…')); }
      else { var b1 = el('button', 'oui', 'Invite'); b1.type = 'button'; b1.addEventListener('click', function () { envoie({ invite: j.pseudo }); }); r.appendChild(b1); }
      l.appendChild(r);
    });
    var e = etatDuo.envoyee;
    d.textContent = ditAmis ? ditAmis.texte : e ? (e.non ? e.pseudo + ' said no.' : 'Waiting for ' + e.pseudo + '…') : '';
    d.className = 'pa-dit' + (ditAmis && ditAmis.err ? ' err' : '');
  }
  function peintLInvitation() {
    var la = document.getElementById('pt-recu'), i = etatDuo.invitation;
    if (!i || etatDuo.ami) { if (la) { la.remove(); } return; }
    if (la && la.dataset.de === i.pseudo) { return; }
    if (la) { la.remove(); }
    style();
    var p = el('div'); p.id = 'pt-recu'; p.dataset.de = i.pseudo; p.setAttribute('role', 'dialog');
    p.appendChild(tablier(i.grade));
    var t = el('div'); t.appendChild(el('b', '', i.pseudo + ' invites you')); var sous = el('i', '', 'Dungeon Pro Tour · 2V2(V2)'); t.appendChild(sous); p.appendChild(t);
    var r = el('div', 'r'); p.appendChild(r);
    var oui = el('button', 'oui', 'Join'); oui.type = 'button';
    oui.addEventListener('click', function () {
      envoie({ reponse: 'OUI' }, function (m) { sous.textContent = m; }).then(function (x) {
        if (x && x.ok && window.LLOuvreLeDuo) { window.LLOuvreLeDuo(); }
      });
    });
    var non = el('button', '', 'No'); non.type = 'button';
    non.addEventListener('click', function () { p.remove(); envoie({ reponse: 'NON' }); });
    r.appendChild(oui); r.appendChild(non);
    (document.getElementById('screen') || document.body).appendChild(p);
  }
  function quitteLAmi() { return duoAppel('DELETE').then(recoitDuo); }
  setTimeout(passeDuo, 1500);

  window.LLProTour = { cherche: cherche, annule: annule, invite: ouvreLesAmis, quitteLAmi: quitteLAmi,
    duo: function () { return etatDuo; }, surDuo: function (f) { surDuo = f; }, passeDuo: passeDuo };
})();
