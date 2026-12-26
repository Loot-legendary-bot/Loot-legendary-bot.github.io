/*
 * professeur.js — LE PREMIER PERSONNAGE, PRÉSENTÉ PAR LE GOBELIN (note 776 ; remplace la planche « Choose your first character »
 * du S1348). Croze, 26/12 : « perso ok simple + persos varié pour tous les gouts » ; « tu les fait présenté par […] notre gobelin
 * qui est déguisé en professeur […] tu recréé la scene sauf qu'ici on choisi parmis les 3 ».
 *
 * « Première ouverture du jeu : le gobelin, déguisé en professeur, me présente trois aventuriers en bocal, feu, poison, givre.
 *   Je passe la souris sur un bocal, le tableau noir me dit qui c'est. J'en prends un, sa moustache tombe, et je suis au HOME. »
 *
 * UNE SCÈNE À NOUS, en clin d'œil : notre gobelin, notre cave, nos trois écoles dans des bocaux. Rien d'un autre jeu.
 *
 * Ce qui se retouche sans toucher au code : TEXTES (ce qu'il dit, ce qui s'écrit au tableau), FR (la même chose en français).
 * Le trio vit dans `profil.js` (`TRIO_DE_DEPART`) ; l'ordre des bocaux est PEINT : feu, poison, givre. Un autre trio garde cet ordre.
 *
 * Les fichiers (`/art/professeur/`) : `poster.webp` (la peinture, première image de la boucle), `attend.mp4` et `parle.mp4` (deux
 * boucles sans saut), `moustache.mp4` (une fois, la dernière image tient). Un clip manque : la peinture reste, tout se joue.
 * La voix (`/snd/voix/prof_1.ogg` à `prof_8.ogg`) : du charabia de gobelin, le même en anglais et en français. Manquante : muet.
 */
(function () {
  'use strict';
  var ART = '/art/professeur/', VOIX = '/snd/voix/prof_', NB_VOIX = 8;

  var TEXTES = {
    nom: 'The Professor',
    passe: 'Skip', suite: 'Click to continue', oui: 'Yes, this one', non: 'Let me look again',
    lecon: 'Lesson zero', devise: 'Do not die.', choisis: 'Pick one',
    intro: [
      'Ah. A fresh one! Come in, come in. Mind the stain.',
      'They call me the Professor. Nobody ever checked.',
      'Below us: a dungeon. Loot, monsters, and other players who want your loot.',
      'You need somebody to send down there. Somebody who is not you. Much safer.',
      'Three adventurers, freshly bottled. Fire. Poison. Frost. One is yours.'
    ],
    sur: '{nom}? Is that your final answer? I do not do refunds.',
    fin: [
      '{nom} it is. Excellent taste! I say that to everyone.',
      '…You saw nothing.',
      'The other two hang on the Bounty Wall. Go and earn them.',
      'The first lesson is free. Bottom right corner, ask for the goblin. No relation.'
    ],
    facile: 'Easy', moyen: 'Medium', dur: 'Hard',
    persos: {
      the_cook: { ecole: 'Fire', dit: 'The Cook. He burns the whole room, then he feeds it.',
        points: ['Hits hard, up close.', 'Burns everyone on his tile.', 'Then heals them all.'] },
      the_poisoner: { ecole: 'Poison', dit: 'The Poisoner. Every potion makes her worse. For the others.',
        points: ['Fast. The whip first.', 'Every consumable feeds her poison.', 'One lucky roll hits the whole tile.'] },
      /* `read` : la moitié juste de sa phrase du Vault (« Bad mob? Reroll it. » ne correspond plus à sa carte ; signalé à Croze) */
      the_necromancer: { ecole: 'Frost', cadre: '37% 50%', read: 'Dead player? Visit them.', dit: 'The Necromancer. He sends skeletons to other people’s fights. Lovely manners.',
        points: ['Throws ice. It can stun.', 'Scares players off his tile.', 'Raises a skeleton in any fight.'] }
    }
  };
  var FR = {
    'The Professor': 'Le Professeur', 'Skip': 'Passer', 'Click to continue': 'Clique pour continuer', 'Yes, this one': 'Oui, lui',
    'Let me look again': 'Je regarde encore', 'Lesson zero': 'Leçon zéro', 'Do not die.': 'Ne pas mourir.', 'Pick one': 'Choisis',
    'Easy': 'Facile', 'Medium': 'Moyen', 'Hard': 'Difficile', 'Fire': 'Feu', 'Poison': 'Poison', 'Frost': 'Givre',
    'Ah. A fresh one! Come in, come in. Mind the stain.': 'Ah. De la chair fraîche ! Entre, entre. Attention à la tache.',
    'They call me the Professor. Nobody ever checked.': 'On m’appelle le Professeur. Personne n’a jamais vérifié.',
    'Below us: a dungeon. Loot, monsters, and other players who want your loot.': 'Sous nos pieds : un donjon. Du butin, des monstres, et d’autres joueurs qui veulent le tien.',
    'You need somebody to send down there. Somebody who is not you. Much safer.': 'Il te faut quelqu’un à envoyer en bas. Quelqu’un qui n’est pas toi. C’est plus prudent.',
    'Three adventurers, freshly bottled. Fire. Poison. Frost. One is yours.': 'Trois aventuriers, fraîchement mis en bocal. Feu. Poison. Givre. L’un d’eux est à toi.',
    '{nom}? Is that your final answer? I do not do refunds.': '{nom} ? C’est ton dernier mot ? Je ne rembourse pas.',
    '{nom} it is. Excellent taste! I say that to everyone.': 'Va pour {nom}. Excellent choix ! Je dis ça à tout le monde.',
    '…You saw nothing.': '…Tu n’as rien vu.',
    'The other two hang on the Bounty Wall. Go and earn them.': 'Les deux autres t’attendent au Bounty Wall. À toi de les gagner.',
    'The first lesson is free. Bottom right corner, ask for the goblin. No relation.': 'La première leçon est gratuite. En bas à droite, demande le gobelin. Aucun lien de parenté.',
    'The Cook. He burns the whole room, then he feeds it.': 'The Cook. Il brûle toute la salle, puis il la nourrit.',
    'The Poisoner. Every potion makes her worse. For the others.': 'The Poisoner. Chaque potion la rend pire. Pour les autres.',
    'The Necromancer. He sends skeletons to other people’s fights. Lovely manners.': 'The Necromancer. Il envoie des squelettes dans les combats des autres. Très poli.',
    'Hits hard, up close.': 'Frappe fort, de près.', 'Burns everyone on his tile.': 'Brûle tout le monde sur sa tuile.', 'Then heals them all.': 'Puis soigne tout le monde.',
    'Fast. The whip first.': 'Rapide. Le fouet d’abord.', 'Every consumable feeds her poison.': 'Chaque consommable nourrit son poison.', 'One lucky roll hits the whole tile.': 'Un bon jet touche toute la tuile.',
    'Throws ice. It can stun.': 'Lance de la glace. Elle peut étourdir.', 'Scares players off his tile.': 'Fait fuir les joueurs de sa tuile.', 'Raises a skeleton in any fight.': 'Relève un squelette dans n’importe quel combat.',
    'You heal everyone. Nobody heals you.': 'Tu soignes tout le monde. Personne ne te soigne.',
    'Lucky and slippery. Somehow still alive.': 'Chanceuse, insaisissable. Toujours en vie, va savoir.',
    'Dead player? Visit them.': 'Un joueur mort ? Rends-lui visite.'
  };
  function fr() { try { return !!(window.LLLangue && window.LLLangue.lis() === 'FR'); } catch (e) { return false; } }
  function tr(t) { return fr() && FR[t] ? FR[t] : t; }

  /* où sont les choses dans la peinture, en % du cadre 16:9 : le centre du bocal, et la couleur de son école */
  var BOCAUX = [{ x: 50.3, c: '255,140,40' }, { x: 68.8, c: '120,220,50' }, { x: 87.5, c: '130,205,255' }];
  var BOCAL = { l: 11.4, haut: 50.2, h: 35.6 }, TABLEAU = { x: 42.4, l: 50.6 };
  var CRAIE = ['#ffb469', '#b8e986', '#a9dcff'];

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (txt !== undefined) { e.textContent = txt; } return e; }
  function calme() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  /* le volume des EFFETS du joueur, lu, jamais écrit d'ici (la même lecture que le clic des menus) */
  function volume() {
    var allume = true, v = 1;
    try {
      var r = JSON.parse(window.localStorage.getItem('ll.options.son') || 'null');
      if (r && typeof r === 'object') {
        if (typeof r.effets === 'boolean') { allume = r.effets; }
        if (typeof r.volInterface === 'number' && isFinite(r.volInterface)) { v = Math.min(1, Math.max(0, r.volInterface)); }
        if (typeof r.volMaster === 'number' && isFinite(r.volMaster)) { v *= Math.min(1, Math.max(0, r.volMaster)); }
      }
    } catch (e) { /* les réglages illisibles : le volume plein */ }
    return allume ? v : 0;
  }

  var STYLE =
    '@font-face{font-family:"Craie Titre";src:url("/art/professeur/craie_titre.woff2") format("woff2");font-weight:700;font-display:swap}' +
    '@font-face{font-family:"Craie";src:url("/art/professeur/craie.woff2") format("woff2");font-weight:400;font-display:swap}' +
    '#premier-choix{position:absolute;inset:0;z-index:70;overflow:hidden;background:#050403;cursor:pointer;user-select:none;-webkit-user-select:none;outline:none}' +
    /* le cadre du HOME va de 16:9 à 2,45:1 (l'écran de Croze) : la scène garde 16:9, elle déborde de 4 % au plus en haut et en bas,
       et les côtés qui restent sont la même peinture, floue et sombre. Tout ce qui suit est en % de la scène. */
    '#premier-choix{--h:min(56.25cqw,108cqh)}' +
    '#premier-choix .lab-fond{position:absolute;inset:-4%;width:108%;height:108%;object-fit:cover;filter:blur(3.4cqh) brightness(.34);opacity:0;transition:opacity 1.4s ease-in}#premier-choix.la .lab-fond{opacity:1}' +
    '#premier-choix .lab-plateau{position:absolute;left:50%;top:50%;height:var(--h);width:calc(var(--h)*16/9);transform:translate(-50%,-50%);container-type:size}' +
    '#premier-choix .lab-devant{position:absolute;top:0;bottom:0;left:50%;width:min(100%,calc(var(--h)*16/9));transform:translateX(-50%);pointer-events:none}' +
    /* son nom et SKIP viennent après la peinture ; tant qu'il attend derrière la porte du compte, rien ne transparaît */
    '#premier-choix .lab-devant{opacity:0;transition:opacity .5s .9s}#premier-choix.la .lab-devant{opacity:1}' +
    '#premier-choix .lab-scene,#premier-choix .lab-scene>*{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '@container (min-aspect-ratio:1.93){#premier-choix .lab-plateau{-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 96%,transparent);mask-image:linear-gradient(90deg,transparent,#000 6%,#000 96%,transparent)}}' +
    /* `isolation` : les clips montent l'un sur l'autre DANS la peinture, jamais par-dessus les bocaux */
    '#premier-choix .lab-scene{isolation:isolate;pointer-events:none;opacity:0;transition:opacity 1.4s ease-in}#premier-choix.la .lab-scene{opacity:1}' +
    '#premier-choix video{opacity:0;transition:opacity .2s linear}#premier-choix video.la{opacity:1}' +
    /* le tableau noir */
    '#premier-choix .lab-tableau{position:absolute;left:' + TABLEAU.x + '%;top:8.2%;width:' + TABLEAU.l + '%;height:39.4%;color:#ece8dc;pointer-events:none;opacity:0;transition:opacity .5s}' +
    '#premier-choix.la .lab-tableau{opacity:1}' +
    '#premier-choix .lab-page{position:absolute;inset:0;display:grid;align-items:center}' +
    '#premier-choix .lab-page.lecon{place-content:center;justify-items:center;text-align:center;gap:1.4cqh}' +
    '#premier-choix .lab-page.fiche{grid-template-columns:auto 1fr;gap:2.2cqw}' +
    '#premier-choix .lab-craie,#premier-choix .lab-grain{filter:url(#lab-grain)}#premier-choix .lab-craie{animation:lab-ecrit .5s ease-out both}' +
    '#premier-choix .lab-t1{font:700 max(20px,9.4cqh)/.95 "Craie Titre","Big Shoulders Display",sans-serif;letter-spacing:.02em;text-transform:uppercase}' +
    '#premier-choix .lab-t2{font:400 max(16px,4.6cqh)/1.1 "Craie","Alegreya",cursive;opacity:.92}' +
    '#premier-choix .lab-fleches{position:absolute;left:0;right:0;bottom:1cqh;height:9cqh;animation:lab-pointe 1.1s ease-in-out infinite alternate}' +
    '#premier-choix .lab-fleches svg{position:absolute;top:0;width:5.4cqh;height:9cqh;margin-left:-2.7cqh;overflow:visible;fill:none;stroke:#ece8dc;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}' +
    '#premier-choix .lab-portrait{height:37cqh;aspect-ratio:4/5;position:relative;transform:rotate(-1.6deg);box-shadow:0 1cqh 2.2cqh rgba(0,0,0,.75);background:#0c0a08;animation:lab-pose .28s ease-out both}' +
    '#premier-choix .lab-portrait img,#premier-choix .lab-portrait video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:.55cqh solid #d8cba9;box-sizing:border-box;transition:opacity .25s}' +
    '#premier-choix .lab-portrait::after{content:"";position:absolute;left:50%;top:.2cqh;width:1.7cqh;height:1.7cqh;margin-left:-.85cqh;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f3d98a,#8a6420 60%,#3a2708);box-shadow:0 .3cqh .5cqh rgba(0,0,0,.7)}' +
    '#premier-choix .lab-nom{font:700 max(20px,6.6cqh)/.95 "Craie Titre","Big Shoulders Display",sans-serif;text-transform:uppercase;letter-spacing:.01em;white-space:nowrap}#premier-choix .lab-nom.long{font-size:max(18px,5.7cqh)}' +
    '#premier-choix .lab-ecole{margin:.9cqh 0 1.3cqh;font:400 max(15px,3.5cqh)/1 "Craie",cursive;letter-spacing:.03em}' +
    '#premier-choix .lab-ecole i{font-style:normal;color:#ece8dc;opacity:.75}' +
    '#premier-choix .lab-read{margin:0 0 1.5cqh;padding:0 0 1.3cqh;border-bottom:.25cqh dashed rgba(236,232,220,.45);font:400 max(15px,3.3cqh)/1.12 "Craie",cursive;text-wrap:balance}' +
    '#premier-choix .lab-points{list-style:none;margin:0;padding:0;font:400 max(15px,3.1cqh)/1.22 "Craie",cursive}' +
    '#premier-choix .lab-points li{position:relative;padding-left:1.05em}#premier-choix .lab-points li::before{content:"";position:absolute;left:.12em;top:.46em;width:.36em;height:.3em;border-radius:46% 54% 60% 40%;background:currentColor;opacity:.8}' +
    /* les bocaux */
    '#premier-choix .lab-bocal{all:unset;box-sizing:border-box;position:absolute;top:' + BOCAL.haut + '%;width:' + BOCAL.l + '%;height:' + BOCAL.h + '%;transform:translateX(-50%);cursor:default;pointer-events:none}' +
    '#premier-choix.choix .lab-bocal{pointer-events:auto;cursor:pointer}' +
    '#premier-choix .lab-halo{position:absolute;left:-75%;right:-75%;top:-26%;bottom:-34%;pointer-events:none;mix-blend-mode:screen;opacity:0;transition:opacity .25s;' +
    'background:radial-gradient(closest-side,rgba(var(--e),.62),rgba(var(--e),.2) 46%,rgba(var(--e),0) 100%)}' +
    '#premier-choix.choix .lab-halo{opacity:.22;animation:lab-bat 2.2s ease-in-out infinite}#premier-choix .lab-bocal.vu .lab-halo{opacity:.95!important;animation:none!important}' +
    '#premier-choix .lab-ombre{position:absolute;inset:-12% -9% -6%;pointer-events:none;border-radius:12%;background:radial-gradient(closest-side,rgba(5,4,3,.72) 60%,rgba(5,4,3,0));opacity:0;transition:opacity .3s}' +
    '#premier-choix.un .lab-bocal:not(.vu) .lab-ombre{opacity:.72}#premier-choix.pris .lab-bocal:not(.vu) .lab-ombre{opacity:1}' +
    '#premier-choix .lab-etiq{position:absolute;left:50%;bottom:21%;transform:translateX(-50%) rotate(-1.2deg);white-space:nowrap;padding:.7cqh .9cqw .6cqh;background:#d9caa2;color:#22180c;' +
    'font:900 max(13px,2.15cqh)/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.05em;text-transform:uppercase;box-shadow:0 .4cqh .9cqh rgba(0,0,0,.6);opacity:0;transition:opacity .35s}' +
    '#premier-choix.choix .lab-etiq,#premier-choix.pris .lab-bocal.vu .lab-etiq{opacity:1}#premier-choix.un .lab-bocal:not(.vu) .lab-etiq{opacity:.55}' +
    '#premier-choix .lab-bocal:focus-visible .lab-etiq{outline:.35cqh solid #f6eedd;outline-offset:.35cqh}' +
    '#premier-choix canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
    /* ce qu'il dit */
    '#premier-choix .lab-bas{position:absolute;left:0;right:0;bottom:0;height:22%;pointer-events:none;background:linear-gradient(0deg,rgba(4,3,2,.94) 0,rgba(4,3,2,.86) 52%,rgba(4,3,2,0) 100%);opacity:0;transition:opacity .5s}' +
    '#premier-choix.la .lab-bas{opacity:1}' +
    '#premier-choix .lab-dit{position:absolute;left:4%;right:4%;bottom:3.2cqh;display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:2cqw}' +
    '#premier-choix .lab-dit>div{align-self:end}' +
    '#premier-choix .lab-qui{display:block;margin:0 0 .7cqh;font:900 max(14px,2.3cqh)/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#d9b65a}' +
    '#premier-choix .lab-texte{margin:0;font:italic 400 max(17px,3.75cqh)/1.18 "Alegreya",Georgia,serif;color:#f1e7cb;text-shadow:0 .2cqh .6cqh #000}' +
    '#premier-choix .lab-texte span{opacity:0}' +
    '#premier-choix .lab-suite{align-self:end;font:400 max(14px,1.9cqh)/1 "Alegreya",Georgia,serif;letter-spacing:.06em;color:#b9ae98;opacity:0;transition:opacity .3s}' +
    '#premier-choix .lab-suite b{color:#d9b65a;margin-left:.6em;display:inline-block;animation:lab-pointe .7s ease-in-out infinite alternate}#premier-choix.attend .lab-suite{opacity:1}' +
    '#premier-choix .lab-boutons{display:none;gap:1cqw;pointer-events:auto}#premier-choix.sur .lab-boutons{display:flex}#premier-choix.sur .lab-suite,#premier-choix.choix .lab-suite{display:none}' +
    '#premier-choix button.lab-b{all:unset;box-sizing:border-box;cursor:pointer;white-space:nowrap;padding:1.7cqh 2cqw;font:900 max(16px,3cqh)/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.05em;text-transform:uppercase;transition:background .15s,transform .15s}' +
    '#premier-choix button.lab-b.oui{background:#a3231d;color:#f6eedd;box-shadow:0 0 3cqh rgba(190,40,30,.5)}#premier-choix button.lab-b.oui:hover{background:#c22d25;transform:scale(1.03)}' +
    '#premier-choix button.lab-b.non{color:#d8cfbb;box-shadow:inset 0 0 0 .22cqh rgba(233,228,216,.4)}#premier-choix button.lab-b.non:hover{color:#fff}' +
    '#premier-choix button.lab-b:focus-visible{outline:.3cqh solid #f6eedd;outline-offset:.4cqh}' +
    '#premier-choix .lab-passe{all:unset;box-sizing:border-box;cursor:pointer;pointer-events:auto;position:absolute;left:1.6%;top:2.4%;padding:1cqh 1.2cqw;background:rgba(0,0,0,.55);box-shadow:inset 0 0 0 .15cqh rgba(233,228,216,.35);' +
    'font:900 max(14px,2cqh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#e9e4d8;opacity:.8}#premier-choix .lab-passe:hover,#premier-choix .lab-passe:focus-visible{opacity:1;box-shadow:inset 0 0 0 .2cqh #e9e4d8}' +
    '#premier-choix.choix .lab-passe,#premier-choix.sur .lab-passe,#premier-choix.pris .lab-passe{display:none}' +
    '#premier-choix .lab-noir{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .7s ease-in}#premier-choix.part .lab-noir{opacity:1}' +
    '#premier-choix.va{opacity:0;transition:opacity .6s ease-out;pointer-events:none}' +
    '@keyframes lab-ecrit{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 -5% 0 0)}}@keyframes lab-pose{from{opacity:0;transform:rotate(3deg) scale(1.12)}to{opacity:1;transform:rotate(-1.6deg)}}' +
    '@keyframes lab-bat{0%,100%{opacity:.12}50%{opacity:.42}}@keyframes lab-pointe{from{transform:translateY(-.35cqh)}to{transform:translateY(.55cqh)}}' +
    '@media (prefers-reduced-motion:reduce){#premier-choix *{animation:none!important;transition:none!important}}';

  /**
   * Joue la scène dans `ecran` (le cadre 16:9 du titre). `cartes` : [{ id, nom, diff, read }], dans l'ordre des bocaux.
   * `prend(id)` : le joueur a dit oui (la possession s'écrit là, AVANT le petit mot de la fin : fermer la page ne la perd pas).
   */
  function joue(ecran, cartes, prend) {
    var s = el('style'); s.textContent = STYLE; document.head.appendChild(s);
    var doux = calme();
    var v = el('div'); v.id = 'premier-choix'; v.tabIndex = -1;
    v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Choose your first character');

    /* la peinture */
    var scene = el('div', 'lab-scene'), peinture = el('img'); peinture.src = ART + 'poster.webp'; peinture.alt = ''; scene.appendChild(peinture);
    var clips = {};
    if (!doux) {
      ['attend', 'parle', 'moustache'].forEach(function (n) {
        var c = document.createElement('video'); c.muted = true; c.playsInline = true; c.preload = 'auto'; c.loop = n !== 'moustache';
        c.setAttribute('muted', ''); c.setAttribute('playsinline', ''); c.src = ART + n + '.mp4';
        c.onerror = function () { c.remove(); delete clips[n]; };
        clips[n] = c; scene.appendChild(c);
      });
    }
    /** montre un clip par-dessus celui qui joue : le neuf fond, l'ancien ne s'éteint qu'après (jamais un creux de lumière) */
    var dessus = 1, vu = null;
    function montre(n) {
      var c = clips[n]; if (!c || vu === n) { return; }
      vu = n; if (n === 'moustache') { c.currentTime = 0; }
      var p = c.play(); if (p && p.catch) { p.catch(function () { /* refusé : la peinture reste */ }); }
      c.style.zIndex = String(dessus += 1); c.classList.add('la');
      window.setTimeout(function () { if (vu !== n) { return; } Object.keys(clips).forEach(function (k) { if (k !== n && clips[k]) { clips[k].classList.remove('la'); clips[k].pause(); } }); }, 260);
    }
    var fond = el('img', 'lab-fond'), plateau = el('div', 'lab-plateau'), devant = el('div', 'lab-devant'); fond.src = peinture.src; fond.alt = '';
    v.appendChild(fond); v.appendChild(plateau); plateau.appendChild(scene);

    /* le grain de la craie */
    var svg = el('div'); svg.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lab-grain" x="-2%" y="-5%" width="104%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.3 2.02" result="g"/>' +
      '<feComposite in="SourceGraphic" in2="g" operator="in"/></filter></svg>'; v.appendChild(svg);
    var tableau = el('div', 'lab-tableau'); plateau.appendChild(tableau);
    var toile = el('canvas'); plateau.appendChild(toile);

    var goutte = null;                                        /* le portrait qui se peint, au « oui » (le geste du choix de personnage) */
    function page(cls) { tableau.textContent = ''; var p = el('div', 'lab-page ' + cls); tableau.appendChild(p); return p; }
    function pageLecon() { var p = page('lecon'), c = el('div', 'lab-craie'); c.appendChild(el('div', 'lab-t1', tr(TEXTES.lecon))); c.appendChild(el('div', 'lab-t2', tr(TEXTES.devise))); p.appendChild(c); }
    function pageChoix() {
      var p = page('lecon'), c = el('div', 'lab-craie'), f = el('div', 'lab-fleches'); c.appendChild(el('div', 'lab-t1', tr(TEXTES.choisis))); p.appendChild(c);
      f.className += ' lab-grain';
      f.innerHTML = BOCAUX.map(function (b, i) { return '<svg viewBox="0 0 60 100" style="left:' + ((b.x - TABLEAU.x) / TABLEAU.l * 100).toFixed(2) + '%;stroke:' + CRAIE[i] + '"><path d="M31 4C27 30 34 58 30 90M10 68C17 77 24 84 30 92 37 82 44 76 52 70"/></svg>'; }).join('');
      tableau.lastChild.appendChild(f);
    }
    function pageFiche(i) {
      var k = cartes[i], d = TEXTES.persos[k.id], p = page('fiche'), cadre = el('div', 'lab-portrait'), im = el('img');
      im.alt = ''; im.src = '/art/personnages/grand/' + k.id + '.webp'; cadre.appendChild(im);
      if (d.cadre) { im.style.objectPosition = d.cadre; }
      if (!doux) { goutte = document.createElement('video'); goutte.muted = true; goutte.playsInline = true; goutte.preload = 'auto'; goutte.src = '/art/personnages/hero/' + k.id + '.webm'; if (d.cadre) { goutte.style.objectPosition = d.cadre; } cadre.appendChild(goutte); }
      p.appendChild(cadre);
      var c = el('div', 'lab-craie'); c.appendChild(el('div', 'lab-nom' + (k.nom.length > 13 ? ' long' : ''), k.nom));
      var e = el('div', 'lab-ecole', tr(d.ecole)); e.style.color = CRAIE[i]; e.appendChild(el('i', '', '  ·  ' + tr(k.diff <= 2 ? TEXTES.facile : k.diff === 3 ? TEXTES.moyen : TEXTES.dur))); c.appendChild(e);
      var phraseDuVault = d.read || k.read; if (phraseDuVault) { c.appendChild(el('p', 'lab-read', tr(phraseDuVault))); }
      var u = el('ul', 'lab-points'); d.points.forEach(function (x) { u.appendChild(el('li', '', tr(x))); }); c.appendChild(u); p.appendChild(c);
    }

    /* les trois bocaux */
    var bocaux = cartes.map(function (k, i) {
      var b = el('button', 'lab-bocal'); b.type = 'button'; b.dataset.perso = k.id; b.style.left = BOCAUX[i].x + '%'; b.style.setProperty('--e', BOCAUX[i].c); b.tabIndex = -1;
      b.setAttribute('aria-label', k.nom); b.appendChild(el('span', 'lab-ombre')); b.appendChild(el('span', 'lab-halo')); b.appendChild(el('span', 'lab-etiq', k.nom)); plateau.appendChild(b); return b;
    });

    /* ce qu'il dit */
    v.appendChild(el('div', 'lab-bas')); v.appendChild(devant);
    var dit = el('div', 'lab-dit'), bloc = el('div'), texte = el('p', 'lab-texte'), suite = el('div', 'lab-suite', tr(TEXTES.suite)), boutons = el('div', 'lab-boutons');
    texte.setAttribute('aria-live', 'polite'); suite.appendChild(el('b', '', '▼'));
    bloc.appendChild(el('span', 'lab-qui', tr(TEXTES.nom))); bloc.appendChild(texte);
    var oui = el('button', 'lab-b oui', tr(TEXTES.oui)), non = el('button', 'lab-b non', tr(TEXTES.non)); oui.type = non.type = 'button'; boutons.appendChild(oui); boutons.appendChild(non);
    dit.appendChild(bloc); var droite = el('div'); droite.appendChild(suite); droite.appendChild(boutons); dit.appendChild(droite); devant.appendChild(dit);
    var passe = el('button', 'lab-passe', tr(TEXTES.passe)); passe.type = 'button'; devant.appendChild(passe);
    v.appendChild(el('div', 'lab-noir'));

    /* sa voix : des bouts de charabia à la suite, tant qu'il parle */
    var voix = [], bout = -1, tour = Math.floor(Math.random() * NB_VOIX), parleT = 0;
    for (var n = 1; n <= NB_VOIX; n += 1) { (function (a) { a.preload = 'auto'; a.onerror = function () { a.mort = true; }; voix.push(a); }(new Audio(VOIX + n + '.ogg'))); }
    function chut() { window.clearTimeout(parleT); if (bout >= 0) { var a = voix[bout], v0 = a.volume, k = 0; bout = -1; var t = window.setInterval(function () { k += 1; a.volume = Math.max(0, v0 * (1 - k / 5)); if (k >= 5) { window.clearInterval(t); a.pause(); } }, 24); } }
    function marmonne() {
      var g = volume(); if (g <= 0) { return; }
      for (var k = 0; k < NB_VOIX; k += 1) { tour = (tour + 3) % NB_VOIX; if (!voix[tour].mort) { break; } }
      var a = voix[tour]; if (a.mort) { return; }
      bout = tour; a.currentTime = 0; a.volume = g * .7; a.onended = function () { if (bout >= 0) { parleT = window.setTimeout(marmonne, 90); } };
      var p = a.play(); if (p && p.catch) { p.catch(function () { bout = -1; }); }
    }

    /* il écrit lettre à lettre ; les lettres à venir gardent leur place (rien ne se recoupe en cours de phrase) */
    var frappe = 0, phrase = '', apres = null;
    function finis() { window.clearTimeout(frappe); frappe = 0; texte.textContent = phrase; chut(); if (vu === 'parle') { montre('attend'); } var f = apres; apres = null; if (f) { f(); } }
    function parle(t, ensuite, garde) {
      window.clearTimeout(frappe); chut(); phrase = t; apres = ensuite || null; v.classList.remove('attend');
      if (doux) { finis(); return; }
      if (!garde) { montre('parle'); }
      marmonne();
      var i = 0, la = document.createTextNode(''), reste = el('span'); texte.textContent = ''; texte.appendChild(la); texte.appendChild(reste);
      (function pas() {
        i += 1; la.data = t.slice(0, i); reste.textContent = t.slice(i);
        if (i >= t.length) { finis(); return; }
        var c = t.charAt(i - 1), suit = t.charAt(i);
        frappe = window.setTimeout(pas, suit === ' ' && '.!?…'.indexOf(c) >= 0 ? 260 : suit === ' ' && ',:'.indexOf(c) >= 0 ? 120 : 26);
      }());
    }

    /* les étincelles, les bulles, les flocons qui montent du bocal vers le tableau */
    var grains = [], encours = false, dernier = 0, g2 = doux ? null : toile.getContext('2d');
    function seme(i, combien) { if (!g2) { return; } for (var k = 0; k < combien; k += 1) { grains.push({ e: i, x: BOCAUX[i].x + (Math.random() - .5) * 6, y: 53 + Math.random() * 4, vx: (Math.random() - .5) * 3, vy: -(9 + 16 * Math.random()), t: 0, d: .9 + 1.1 * Math.random(), r: .16 + .34 * Math.random(), p: Math.random() * 6.3 }); } if (!encours) { encours = true; dernier = performance.now(); window.requestAnimationFrame(peins); } }
    function peins(t) {
      if (!v.isConnected) { return; }
      var dt = Math.min(.05, (t - dernier) / 1000), L = plateau.clientWidth, H = plateau.clientHeight; dernier = t;
      if (toile.width !== L || toile.height !== H) { toile.width = L; toile.height = H; }
      if (montré >= 0 && Math.random() < dt * 26) { seme(montré, 1); }
      g2.clearRect(0, 0, L, H); g2.globalCompositeOperation = 'lighter';
      grains = grains.filter(function (q) { q.t += dt; return q.t < q.d; });
      grains.forEach(function (q) {
        var a = q.t / q.d, x = (q.x + q.vx * q.t + Math.sin(q.p + q.t * 5) * .5) / 100 * L, y = (q.y + q.vy * q.t * (q.e === 1 ? .7 : 1)) / 100 * H, r = q.r / 100 * L * (q.e === 1 ? .6 + a : 1 - a * .5), o = Math.min(1, a * 6) * (1 - a);
        g2.beginPath();
        if (q.e === 1) { g2.arc(x, y, r, 0, 6.3); g2.strokeStyle = 'rgba(' + BOCAUX[1].c + ',' + (o * .9) + ')'; g2.lineWidth = Math.max(1, r * .3); g2.stroke(); }
        else if (q.e === 2) { g2.strokeStyle = 'rgba(' + BOCAUX[2].c + ',' + o + ')'; g2.lineWidth = Math.max(1, r * .28); for (var k = 0; k < 3; k += 1) { var w = q.p + q.t + k * 1.047; g2.moveTo(x - Math.cos(w) * r, y - Math.sin(w) * r); g2.lineTo(x + Math.cos(w) * r, y + Math.sin(w) * r); } g2.stroke(); }
        else { g2.arc(x, y, r * .55, 0, 6.3); g2.fillStyle = 'rgba(255,' + Math.round(200 - 90 * a) + ',' + Math.round(110 - 90 * a) + ',' + o + ')'; g2.fill(); }
      });
      if (grains.length > 0 || montré >= 0) { window.requestAnimationFrame(peins); } else { encours = false; g2.clearRect(0, 0, L, H); }
    }

    /* ─── le déroulé ─── */
    var etat = 'noir', rang = 0, montré = -1, pris = null, fini = false;
    function nomDit(t) { return tr(t).replace('{nom}', pris.nom); }
    function attends() { v.classList.add('attend'); }
    function intro(i) { rang = i; etat = 'intro'; parle(tr(TEXTES.intro[i]), i === TEXTES.intro.length - 1 ? choix : attends); }
    function choix() {
      if (etat === 'choix') { return; }
      etat = 'choix'; v.classList.remove('attend', 'sur', 'un'); v.classList.add('choix'); montré = -1; bocaux.forEach(function (b) { b.classList.remove('vu'); b.tabIndex = 0; });
      pageChoix(); passe.blur();
    }
    function regarde(i, tout) {
      if (etat !== 'choix' || (montré === i && !tout)) { return; }
      montré = i; v.classList.add('un'); bocaux.forEach(function (b, k) { b.classList.toggle('vu', k === i); });
      pageFiche(i); seme(i, 14); parle(tr(TEXTES.persos[cartes[i].id].dit));
    }
    function prends(i) {
      if (etat !== 'choix') { return; }
      if (montré !== i) { regarde(i); }
      etat = 'sur'; pris = cartes[i]; seme(i, 40); v.classList.remove('choix'); v.classList.add('sur', 'un'); bocaux.forEach(function (b) { b.tabIndex = -1; });
      parle(nomDit(TEXTES.sur)); oui.focus({ preventScroll: true });
    }
    function renonce() { if (etat !== 'sur') { return; } var i = montré; etat = 'retour'; v.classList.remove('sur'); choix(); regarde(i, true); bocaux[i].focus({ preventScroll: true }); }
    function accepte() {
      if (etat !== 'sur') { return; }
      etat = 'fin'; rang = 0; v.classList.remove('sur'); v.classList.add('pris'); try { prend(pris.id); } catch (e) { /* le profil dira ce qu'il a gardé */ }
      if (goutte) { goutte.classList.add('la'); var q = goutte.play(); if (q && q.catch) { q.catch(function () { /* le portrait reste en couleur */ }); } }
      montre('moustache'); parle(nomDit(TEXTES.fin[0]), null, true);
      /* la moustache tombe à 2 s, il la recolle à 4 s : « tu n'as rien vu » arrive avec son sourire */
      window.setTimeout(function () { if (etat === 'fin' && rang === 0) { fin(1); } }, clips.moustache ? 4100 : 3200);
    }
    function fin(i) { rang = i; if (i >= TEXTES.fin.length) { sors(); return; } parle(nomDit(TEXTES.fin[i]), attends, true); }
    function sors() {
      if (fini) { return; } fini = true; etat = 'sorti'; chut(); window.clearTimeout(frappe); montré = -1;
      document.removeEventListener('keydown', clavier, true); v.classList.add('part');
      window.setTimeout(function () { v.classList.add('va'); }, doux ? 0 : 720);
      window.setTimeout(function () { v.remove(); s.remove(); Object.keys(clips).forEach(function (k) { clips[k].removeAttribute('src'); }); }, doux ? 30 : 1380);
    }
    function avance() {
      if (frappe) { finis(); return; }                       /* un clic pendant qu'il parle : la phrase entière, tout de suite */
      if (etat === 'intro') { intro(rang + 1); } else if (etat === 'fin') { fin(rang + 1); }
    }
    passe.addEventListener('click', function (e) { e.stopPropagation(); if (etat !== 'intro') { return; } apres = null; window.clearTimeout(frappe); frappe = 0; rang = TEXTES.intro.length - 1; etat = 'saute'; parle(tr(TEXTES.intro[rang]), null); choix(); });
    bocaux.forEach(function (b, i) {
      b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { regarde(i); } });
      b.addEventListener('focus', function () { if (b.matches(':focus-visible')) { regarde(i); } });
      /* au doigt, le premier appui montre, le second prend */
      b.addEventListener('click', function (e) { e.stopPropagation(); if (etat !== 'choix') { return; } if (e.pointerType === 'touch' && montré !== i) { regarde(i); return; } prends(i); });
    });
    oui.addEventListener('click', function (e) { e.stopPropagation(); accepte(); });
    non.addEventListener('click', function (e) { e.stopPropagation(); renonce(); });
    v.addEventListener('click', avance);
    function clavier(e) {
      if (!v.isConnected || e.ctrlKey || e.metaKey || e.altKey) { return; }
      var k = e.key;
      if (k === 'Escape') { if (etat === 'sur') { renonce(); } else if (etat === 'intro') { passe.click(); } }   /* Échap saute le discours, jamais le choix */
      else if ((k === 'ArrowLeft' || k === 'ArrowRight') && etat === 'choix') { var i = montré < 0 ? (k === 'ArrowRight' ? 0 : 2) : (montré + (k === 'ArrowRight' ? 1 : 2)) % 3; bocaux[i].focus({ preventScroll: true }); regarde(i); }
      else if ((k === 'ArrowLeft' || k === 'ArrowRight') && etat === 'sur') { (document.activeElement === oui ? non : oui).focus({ preventScroll: true }); }
      else if (k === 'Enter' || k === ' ') { if (document.activeElement && document.activeElement !== v && v.contains(document.activeElement)) { return; } if (e.repeat) { return; } avance(); }
      else { if (k === 'Tab') { return; } e.stopImmediatePropagation(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
    }
    document.addEventListener('keydown', clavier, true);

    ecran.appendChild(v);
    if (cartes.length !== 3) { v.classList.add('la'); }
    /* il attend que l'écran soit à lui : la vidéo d'intro, la porte du compte, puis le logo */
    (function guette() {
      if (!v.isConnected) { return; }
      var logo = typeof window.__introLogo === 'function' ? window.__introLogo() : { posee: true, fini: true };
      var libre = !window.LLIntroEnCours && !document.getElementById('compte') && !document.getElementById('ll-intro-logo') && (logo.fini || !logoAttendu());
      if (!libre) { window.setTimeout(guette, 120); return; }
      v.classList.add('la'); v.focus({ preventScroll: true }); montre('attend');
      /* la peinture sort du noir, puis la craie écrit, puis il parle */
      window.setTimeout(function () { if (etat === 'noir') { pageLecon(); } }, doux ? 0 : 800);
      window.setTimeout(function () { if (etat === 'noir') { intro(0); } }, doux ? 0 : 1700);
    }());
    window.__professeur = function () { return { etat: etat, rang: rang, montre: montré, clip: vu, texte: phrase, frappe: frappe !== 0 }; };
    return v;
  }
  function logoAttendu() { try { return sessionStorage.getItem('ll.intro.logo.vue') !== '1' && !/[?&](vue|etat)=/.test(location.search); } catch (e) { return false; } }

  window.LLProfesseur = { joue: joue, TEXTES: TEXTES, FR: FR };
}());
