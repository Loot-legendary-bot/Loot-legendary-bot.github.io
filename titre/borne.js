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
    '#borne{position:fixed;inset:0;z-index:9000;background:#050404;overflow:hidden;color:#f3e6c8;font-family:"Alegreya",Georgia,serif}' +
    '#borne *{box-sizing:border-box}' +
    '#borne .bn-scene{position:absolute;left:50%;top:50%;width:max(100vw,177.78vh);height:max(56.25vw,100vh);transform:translate(-50%,-50%) scale(1.06);transform-origin:50% 52%;container-type:size;background:url(/art/arcade/borne.webp) center/100% 100% no-repeat}' +
    '#borne .bn-lueur{position:absolute;left:19%;top:0;width:62%;height:24%;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(13cqw 8cqh at 24% 30%,rgba(255,190,80,.42),transparent),radial-gradient(13cqw 6.5cqh at 81% 70%,rgba(255,190,80,.45),transparent),radial-gradient(28cqw 11cqh at 50% 50%,rgba(255,150,40,.2),transparent);animation:bnNeon 7s linear infinite}' +
    '@keyframes bnNeon{0%,8%,12%,60%,64%,100%{opacity:1}10%{opacity:.35}62%{opacity:.55}}' +
    '#borne canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen}' +
    '#borne .bn-ecran{position:absolute;left:25.2%;top:33.1%;width:49.7%;height:45%;border-radius:3cqw/4cqh;overflow:hidden;animation:bnAllume .5s cubic-bezier(.2,.9,.2,1) both}' +
    '@keyframes bnAllume{0%{transform:scale(1,.006);filter:brightness(6)}45%{transform:scale(1,.012);filter:brightness(5)}100%{transform:none;filter:none}}' +
    '#borne .bn-ecran::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.26) 0 .16cqh,transparent .16cqh .42cqh),radial-gradient(ellipse at 50% 50%,transparent 58%,rgba(0,0,0,.55) 100%);animation:bnTube 5s steps(60) infinite}' +
    '@keyframes bnTube{0%,97%,100%{opacity:1}98%{opacity:.72}}' +
    '#borne .bn-tete{position:absolute;left:2.4%;right:2.4%;top:3%;height:11%;display:flex;align-items:center;justify-content:space-between;gap:1cqw}' +
    '#borne .bn-groupe{display:flex;gap:.3cqw}' +
    '#borne .bn-tete button{all:unset;cursor:pointer;padding:.55cqh .62cqw;font:800 1.08cqw/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;color:#b08a4e;border-radius:.25cqw;transition:color .15s,background .15s}' +
    '#borne .bn-tete .bn-periodes button{font-size:.92cqw;font-weight:700;padding:.5cqh .45cqw}' +
    '#borne .bn-tete button:hover,#borne .bn-tete button:focus-visible{color:#ffe2a0}' +
    '#borne .bn-tete button.on{color:#1a0d04;background:#ffbf4d;text-shadow:none;box-shadow:0 0 1.2cqw rgba(255,170,50,.55)}' +
    '#borne .bn-tete .bn-periodes button.on{background:none;color:#ffcf6b;box-shadow:inset 0 -.18cqw 0 #ffbf4d}' +
    '#borne .bn-liste{position:absolute;left:2.4%;right:2.4%;top:15.5%;height:67%;display:grid;grid-template-rows:repeat(8,1fr)}' +
    '#borne .bn-l{display:grid;grid-template-columns:2.2cqw 2.4cqw 1fr 13cqw 6cqw;align-items:center;gap:.7cqw;padding:0 .8cqw;font:700 1.4cqw/1 "Big Shoulders Display",sans-serif;letter-spacing:.04em;color:#ffd58a;text-shadow:0 0 .7cqw rgba(255,160,40,.5);opacity:0;animation:bnLigne .25s ease forwards;animation-delay:calc(.28s + var(--i)*.045s)}' +
    '@keyframes bnLigne{from{opacity:0;transform:translateX(-1cqw)}to{opacity:1;transform:none}}' +
    '#borne .bn-l>*{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#borne .bn-l .rg{color:#a67a3c;font-weight:800}' +
    '#borne .bn-l.p1 .rg,#borne .bn-l.p1 .sc{color:#fff3c4}#borne .bn-l.p1{font-size:1.6cqw}#borne .bn-l.p2 .rg{color:#dfe3e8}#borne .bn-l.p3 .rg{color:#e08a4a}' +
    '#borne .bn-l img{width:1.95cqw;height:1.95cqw;object-fit:cover;object-position:50% 18%;border-radius:50%;box-shadow:0 0 0 .1cqw rgba(255,190,90,.55);filter:sepia(.25) saturate(1.1)}' +
    '#borne .bn-l .pe{font:400 1.08cqw/1.2 "Alegreya",Georgia,serif;letter-spacing:0;color:#c79a5a;text-shadow:none}' +
    '#borne .bn-l .sc{text-align:right;font-weight:800;font-size:1.25em}' +
    '#borne .bn-l.moi{background:linear-gradient(90deg,rgba(190,40,30,.55),rgba(190,40,30,.18));border-radius:.3cqw;color:#fff}' +
    '#borne .bn-l.ouvrable{cursor:pointer}#borne .bn-l.ouvrable:hover,#borne .bn-l.ouvrable:focus-visible{background:rgba(255,190,80,.16);outline:none;border-radius:.3cqw}' +
    '#borne .bn-dit{position:absolute;inset:22% 8% 22%;display:grid;place-content:center;text-align:center;font:400 1.6cqw/1.4 "Alegreya",serif;color:#e8c78a}' +
    '#borne .bn-pied{position:absolute;left:0;right:0;bottom:3%;height:13%;display:grid;place-items:center}' +
    '#borne .bn-start{all:unset;cursor:pointer;font:900 2.5cqw/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.1em;color:#ff5a48;text-shadow:0 0 1.4cqw rgba(255,60,40,.85);animation:bnClign 1.15s steps(1,end) infinite}' +
    '#borne .bn-start:hover,#borne .bn-start:focus-visible{color:#fff;animation:none}' +
    '@keyframes bnClign{62%{opacity:.12}}' +
    '#borne .bn-fleche{all:unset;cursor:pointer;position:absolute;right:3%;width:3.4cqw;height:100%;display:grid;place-items:center}' +
    '#borne .bn-fleche.haut{right:7%}' +
    '#borne .bn-fleche::before{content:"";border:1.05cqw solid transparent;border-top:1.35cqw solid #ffbf4d;border-bottom:0;filter:drop-shadow(0 0 .6cqw rgba(255,170,50,.8));animation:bnPousse 1.1s ease-in-out infinite}' +
    '#borne .bn-fleche.haut::before{border-top:0;border-bottom:1.35cqw solid #ffbf4d;animation:none}' +
    '#borne .bn-fleche[hidden]{display:none}#borne .bn-fleche:hover::before,#borne .bn-fleche:focus-visible::before{filter:drop-shadow(0 0 1cqw #fff)}' +
    '@keyframes bnPousse{50%{transform:translateY(.5cqh)}}' +
    '#borne .bn-bouton{all:unset;cursor:pointer;position:absolute;left:46.6%;top:85.4%;width:6.8%;height:7.6%;border-radius:50%}' +
    '#borne .bn-bouton::before{content:"";position:absolute;inset:-60% -70%;background:radial-gradient(ellipse,rgba(255,60,30,.75),rgba(255,40,20,.2) 42%,transparent 70%);mix-blend-mode:screen;animation:bnBat 1.15s ease-in-out infinite}' +
    '#borne .bn-bouton:hover::before,#borne .bn-bouton:focus-visible::before{animation:none;opacity:1;transform:scale(1.15)}' +
    '@keyframes bnBat{0%,100%{opacity:.25;transform:scale(.85)}45%{opacity:1;transform:scale(1.08)}}' +
    '#borne .bn-coin{all:unset;cursor:pointer;position:absolute;bottom:4vh;font:800 max(16px,2.5vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#d9b36a;padding:1.3vh 1.5vw;border:2px solid rgba(217,179,106,.45);border-radius:6px;background:rgba(8,5,4,.72)}' +
    '#borne .bn-coin:hover,#borne .bn-coin:focus-visible{color:#fff1c9;border-color:#ffcf6b;box-shadow:0 0 22px rgba(255,180,70,.35)}' +
    '#borne .bn-retour{left:2.4vw}#borne .bn-points{right:2.4vw}' +
    '@media (prefers-reduced-motion:reduce){#borne *,#borne *::before,#borne *::after{animation-duration:.01s!important;animation-iteration-count:1!important}}' +
    '#bn-fiche{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72)}' +
    '#bn-fiche .bn-f{width:min(56vw,104vh);max-height:84vh;overflow:auto;padding:3.4vh 3vw;background:radial-gradient(ellipse at 50% 0,#241509,#0d0907 70%);border:2px solid #b98a3c;border-radius:10px;box-shadow:0 30px 90px rgba(0,0,0,.8),inset 0 0 60px rgba(255,160,50,.07);color:#efe6d2;' +
    'font:400 max(16px,2.3vh)/1.4 "Alegreya",Georgia,serif}' +
    '#bn-fiche h2{margin:0 0 2vh;font:900 max(24px,4vh)/1.05 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.05em;color:#f0c95a}' +
    '#bn-fiche p{margin:0 0 1.2vh}' +
    '#bn-fiche button{all:unset;cursor:pointer;margin-top:2vh;padding:1vh 1.6vw;border:2px solid #e9e4d8;font:900 max(16px,2.2vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;text-transform:uppercase}' +
    '#bn-fiche button:hover,#bn-fiche button:focus-visible{background:#a3231d;border-color:#a3231d}' +
    '#bn-fiche .bn-d{display:grid;grid-template-columns:auto 1fr auto;gap:.9vh 2vw;align-items:baseline}' +
    '#bn-fiche .bn-d .bn-fil{grid-column:1/-1;height:0;border-top:2px solid rgba(240,201,90,.35)}' +
    '#bn-fiche .bn-d .n{font:900 max(18px,2.6vh)/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;color:#a39a8a}' +
    '#bn-fiche .bn-d b{text-align:right;font:900 max(20px,3vh)/1 "Big Shoulders Display",sans-serif}' +
    '#bn-fiche .bn-d b.total{color:#f0c95a;font-size:max(28px,5vh)}' +
    '#bn-fiche .bm{position:relative;width:min(90vw,152vh);aspect-ratio:1800/1016;container-type:size;color:#f3e6c8;background:url(/art/arcade/bareme.webp) center/100% 100% no-repeat;filter:drop-shadow(0 3vh 6vh #000);animation:bmTombe .42s cubic-bezier(.2,1.25,.4,1) both}' +
    '@keyframes bmTombe{from{transform:translateY(-9vh) rotate(-.6deg);opacity:0}}' +
    '#bn-fiche .bm h2{position:absolute;left:0;right:0;top:15.6%;margin:0;text-align:center;font:900 3.5cqw/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.09em;color:#ffd36a;text-shadow:0 0 1.6cqw rgba(255,150,40,.55)}' +
    '#bn-fiche .bm-dans{position:absolute;left:7.1%;right:7.1%;top:23.2%;bottom:11.4%;display:grid;grid-template:1fr 1.02fr/1.62fr 1fr;gap:1.1cqw 1.3cqw}' +
    '#bn-fiche .bm-pan{position:relative;min-width:0;min-height:0;display:flex;flex-direction:column;padding:.75cqw 1cqw .7cqw;border-radius:.5cqw;background:linear-gradient(180deg,rgba(255,196,110,.1),rgba(255,196,110,.03));box-shadow:inset 0 0 0 .1cqw rgba(201,150,70,.38)}' +
    '#bn-fiche .bm-pan h3{display:flex;align-items:baseline;gap:.9cqw;margin:0 0 .55cqw;font:400 max(14px,1.4cqw)/1 "Alegreya",Georgia,serif;color:#d8bf92}' +
    '#bn-fiche .bm-pan h3 b{font:900 2.1cqw/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.08em;color:#ffd36a}' +
    '#bn-fiche .bm-trois{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:1cqw}' +
    '#bn-fiche .bm-art{position:relative;background-size:cover;background-position:50% 30%;border-radius:.35cqw}' +
    '#bn-fiche .bm-art.mob{background-size:121%;background-position:50% 27.6%}' +
    '#bn-fiche .bm-gain{min-height:0;display:grid;grid-template-rows:1fr auto;justify-items:center;gap:.5cqw;animation:bmPose .34s cubic-bezier(.2,1.5,.4,1) var(--q) both}' +
    '@keyframes bmPose{from{transform:scale(.6);opacity:0}}' +
    '#bn-fiche .bm-gain .bm-art{width:100%;box-shadow:inset 0 0 0 .16cqw var(--c),0 .3cqw 1.2cqw rgba(0,0,0,.6)}' +
    '#bn-fiche .bm{--c:#c9a36a;outline:0}#bn-fiche .bm-gain.sous{--c:#ff9d8f}#bn-fiche .bm-gain.boss,#bn-fiche .bm-art.gros{--c:#ff4a3a}' +
    '#bn-fiche .bm-gain em{position:absolute;left:0;right:0;bottom:0;padding:1.6cqw 0 .45cqw;text-align:center;font:900 1.65cqw/1 "Big Shoulders Display",sans-serif;letter-spacing:.09em;color:var(--c);background:linear-gradient(0deg,rgba(0,0,0,.92) 25%,transparent);border-radius:0 0 .35cqw .35cqw}' +
    '#bn-fiche .bm-pts{display:block;height:3.5cqw;filter:drop-shadow(0 0 .55cqw rgba(255,120,20,.65))}' +
    '#bn-fiche .bm-pts canvas{display:block;height:100%;width:auto}' +
    '#bn-fiche .bm-pts.grand{height:6.4cqw}#bn-fiche .bm-pts.court{height:2.7cqw}#bn-fiche .bm-pts.total{height:3.7cqw}#bn-fiche .bm-signe{font:900 2.4cqw/1 "Big Shoulders Display",sans-serif;color:#d8bf92;animation:bmPose .2s var(--q) both}' +
    '#bn-fiche .bm-quete{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:2.2cqw;animation:bmPose .34s cubic-bezier(.2,1.5,.4,1) .55s both}' +
    '#bn-fiche .bm-quete img{height:13.2cqw;border-radius:.4cqw;transform:rotate(-4deg);box-shadow:0 .5cqw 1.6cqw rgba(0,0,0,.75)}' +
    '#bn-fiche .bm-pan.combo{background:radial-gradient(60% 90% at 50% 118%,rgba(255,84,20,.42),transparent 72%),linear-gradient(180deg,rgba(255,90,40,.1),rgba(120,16,6,.28));box-shadow:inset 0 0 0 .1cqw rgba(255,110,60,.55)}' +
    '#bn-fiche .bm-combo{position:relative;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between}' +
    '#bn-fiche .bm-combo+.bm-combo::before{content:"";position:absolute;left:-.5cqw;top:4%;bottom:4%;width:.1cqw;background:rgba(255,150,90,.32)}' +
    '#bn-fiche .bm-nom{font:900 1.45cqw/1 "Big Shoulders Display",sans-serif;letter-spacing:.07em;color:#ffe9c4;white-space:nowrap}' +
    '#bn-fiche .bm-morts{display:flex;justify-content:center;gap:.3cqw;margin-top:-.2cqw}' +
    '#bn-fiche .bm-art.petit{width:5.1cqw;height:6.4cqw;background-size:auto 221%;background-position:50% 27.8%;box-shadow:inset 0 0 0 .13cqw var(--c);animation:bmTue .3s cubic-bezier(.2,1.6,.4,1) var(--q) both}' +
    '#bn-fiche .bm-art.gros{width:7.2cqw}' +
    '@keyframes bmTue{from{transform:scale(1.9) rotate(9deg);opacity:0}}' +
    '#bn-fiche .petit i{position:absolute;left:50%;transform:translateX(-50%);bottom:-.7cqw;min-width:1.9cqw;padding:.16cqw .3cqw .12cqw;text-align:center;font:900 1.5cqw/1 "Big Shoulders Display",sans-serif;color:#1c0d04;background:#ffb544;border-radius:.3cqw;box-shadow:0 0 0 .12cqw #140903}' +
    '#bn-fiche .bm-egal{display:flex;align-items:center;justify-content:center;gap:.7cqw}' +
    '#bn-fiche .bm-egal b{font:900 3.5cqw/.9 "Big Shoulders Display","Arial Black",sans-serif;color:#ff5a36;text-shadow:0 0 1.1cqw rgba(255,60,20,.75);animation:bmFrappe .32s cubic-bezier(.2,1.7,.4,1) var(--q) both,bmBat 4.5s ease-in-out calc(3s + var(--n)*1.5s) infinite}' +
    '@keyframes bmFrappe{from{transform:scale(2.6);opacity:0}}@keyframes bmBat{0%,34%,100%{transform:none}12%{transform:scale(1.22)}}' +
    '#bn-fiche .bm-cinq{flex:1;min-height:0;display:grid;grid-template-columns:repeat(5,1fr);gap:.6cqw}' +
    '#bn-fiche .bm-carte{--c:#cfc8ba;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;animation:bmPose .3s cubic-bezier(.2,1.5,.4,1) var(--q) both}' +
    '#bn-fiche .bm-carte.uncommon{--c:#6fd66f}#bn-fiche .bm-carte.rare{--c:#6ea8ff}#bn-fiche .bm-carte.epic{--c:#c07bff}#bn-fiche .bm-carte.legendary{--c:#ffa53a}' +
    '#bn-fiche .bm-carte .bm-art{width:100%;height:7.6cqw;box-shadow:inset 0 0 0 .2cqw var(--c),0 0 1cqw color-mix(in srgb,var(--c) 40%,transparent)}' +
    '#bn-fiche .bm-carte span:not(.bm-pts){font:800 max(13px,1.15cqw)/1 "Big Shoulders Display",sans-serif;letter-spacing:.02em;text-transform:uppercase;color:var(--c);white-space:nowrap}' +
    '#bn-fiche button.bm-ferme{position:absolute;right:7.1%;top:14.4%;width:3.6cqw;height:3.6cqw;margin:0;padding:0;box-sizing:border-box;border:.14cqw solid rgba(217,179,106,.55);border-radius:.4cqw;background:linear-gradient(45deg,transparent 47%,#e8c98a 47% 53%,transparent 53%) center/56% 56% no-repeat,linear-gradient(-45deg,transparent 47%,#e8c98a 47% 53%,transparent 53%) center/56% 56% no-repeat,rgba(8,5,4,.72)}' +
    '#bn-fiche button.bm-ferme:hover,#bn-fiche button.bm-ferme:focus-visible{border-color:#ffd36a;background-color:#a3231d}' +
    '@media (prefers-reduced-motion:reduce){#bn-fiche *,#bn-fiche .bm{animation-duration:.01s!important;animation-delay:0s!important}}';

  var PERIODES = [['tout', 'All time'], ['semaine', 'This week'], ['jour', 'Today']];
  /* Note 756 (7) - « il faut absolument un onglet most damage dealt in one shot et in one run » : trois tableaux, le meme ecran. */
  var TABLEAUX = [['score', 'High score', function (x) { return x.score; }],
    ['coup', 'Most damage · one shot', function (x) { return nb((x.detail || {}).plusGrosCoup); }],
    ['degats', 'Most damage · one run', function (x) { return nb((x.detail || {}).degatsDeLaRun); }]];
  var PAR_PAGE = 8;
  var etat = { periode: 'tout', tri: 'score', page: 0, lignes: [], lancer: null, arret: null };
  function tableauOuvert() { return TABLEAUX.filter(function (t) { return t[0] === etat.tri; })[0]; }

  function el(t, cls, txt) { var e = document.createElement(t); if (cls) { e.className = cls; } if (txt !== undefined && txt !== null) { e.textContent = String(txt); } return e; }
  function moi() { try { var p = window.LLProfil ? window.LLProfil.lis() : null; return p && p.pseudo ? String(p.pseudo) : ''; } catch (e) { return ''; } }
  /* S2138 - le moteur publie « weapon:Rusty Dagger » (detail.coupAvec) : l'etiquette de machine ne se montre pas. */
  function sansEtiquette(s) { return String(s || '').replace(/^[a-z_]+:/, ''); }
  function nomDuPerso(id) {
    return String(id || '').replace(/^the_/, 'the ').replace(/_/g, ' ').toUpperCase();
  }
  /* note 769 (14) - Croze, 26/12 : « arcade faut desormais qu on finisse a la fin du run 15 » (`hiscore.ts::HI_SCORE_TOURS_MAX`).
     note 773 - « les anciens record fait sur 20 tours+ […] filtre pour quils n apparaissent plus » : une run jouee au-dela du
     tour 15 est gardee par le serveur et ne se montre plus, dans aucun des trois tableaux. */
  var TOURS = 15;
  function ligne(x, i, estMoi) {
    var l = el('div', 'bn-l p' + (i + 1) + (estMoi ? ' moi' : ''));
    l.style.setProperty('--i', i % PAR_PAGE);
    l.appendChild(el('span', 'rg', i + 1));
    var img = el('img'); img.alt = ''; img.src = '/art/personnages/grand/' + String(x.personnage || '') + '.webp';   /* S2117 - 726 (6) (d) : le portrait net */
    img.onerror = function () { img.style.visibility = 'hidden'; };
    l.appendChild(img);
    l.appendChild(el('span', 'ps', x.pseudo || '?'));
    l.appendChild(el('span', 'pe', etat.tri === 'coup' && (x.detail || {}).coupAvec ? sansEtiquette(x.detail.coupAvec) : nomDuPerso(x.personnage).replace(/\w\S*/g, function (m) { return m.charAt(0) + m.slice(1).toLowerCase(); })));
    l.appendChild(el('span', 'sc', tableauOuvert()[2](x)));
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
    '1. You play alone, with any character. One run, 15 dungeon turns.',
    '2. No portal. The run ends when you die or when turn 15 ends — dying keeps your score.',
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
      l('COMBOS', suite(combos.map(function (y) { return 'turn ' + y.tour + ': ' + y.kills + (y.kills > 1 ? ' kills' : ' Boss') + ' ×' + y.facteur; })), '+' + nb(d.bonusDeCombos));
    }
    var q = nb(d['quêtes']), pq = nb(d['pointsDeQuêtes']);
    l('QUESTS', q === 0 ? '—' : q + (q * BAREME.quete === pq ? ' × ' + BAREME.quete : ''), pq);
    var rs = RARETES.filter(function (r) { return nb(c[r]) > 0; });
    var justeC = rs.reduce(function (s, r) { return s + c[r] * BAREME.raretes[r]; }, 0) === nb(d.pointsDeCoffres);
    l('CHESTS', suite(rs.map(function (r) { return c[r] + ' ' + mot(r) + (justeC ? ' × ' + BAREME.raretes[r] : ''); })), nb(d.pointsDeCoffres));
    t.appendChild(el('div', 'bn-fil'));
    if (nb(d.plusGrosCoup) > 0) {
      l('BIGGEST HIT', sansEtiquette(d.coupAvec) + (d.coupSur ? ' on ' + String(d.coupSur).replace(/_/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }) : ''), d.plusGrosCoup + ' dmg');
      l('DAMAGE DEALT', 'in the whole run', nb(d.degatsDeLaRun) + ' dmg');
      t.appendChild(el('div', 'bn-fil'));
    }
    l('SCORE', x.sortie === 'MORT' ? 'died on turn ' + x.tours : x.sortie === 'TEMPS' ? 'finished turn ' + x.tours : 'left on turn ' + x.tours, x.score).className = 'total';
    return t;
  }
  function detail(x) {
    boite(String(x.pseudo || '?') + ' — ' + nomDuPerso(x.personnage), function (b) { b.appendChild(tableau(x)); });
  }
  /* « un truc a ouvrir (genre pop up) avant de rentrer strictement en game, ou on voit d'ou viennent les points et donc
     comment axer sa run » (Croze, 23/12). Note 758 (24/12) - « j aimerais qu il s affiche de maniere plus jolie et surtout
     plus clair » : le tableau de gains d'un flipper. Une chose = une image et ses points, en points lumineux comme au
     compteur ; un combo = les mobs tues, le multiplicateur, le total. Tous les nombres viennent de BAREME. */
  var CARTES_DES_RARETES = { COMMON: 'apple_common', UNCOMMON: 'antimonium_uncommon', RARE: 'golden_fork_rare', EPIC: 'mana_orb_epic', LEGENDARY: 'king_s_crown_legendary' };
  /* un nombre en points : le texte est dessine tout petit, chaque pixel devient un point ; `v` peut monter image par image */
  function points(cls) {
    var e = el('span', 'bm-pts ' + (cls || '')), c = document.createElement('canvas'), p = document.createElement('canvas'), HAUT = 19, PAS = 8;
    c.setAttribute('aria-hidden', 'true'); e.appendChild(c);
    e.peins = function (v, signe, fin) {
      var g = p.getContext('2d', { willReadFrequently: true }), t = signe + v;
      g.font = '900 ' + (HAUT + 5) + 'px "Big Shoulders Display","Arial Black",sans-serif';
      p.width = Math.ceil(g.measureText(signe + fin).width) + 2; p.height = HAUT;   /* la place du nombre final : rien ne bouge pendant qu'il monte */
      g.font = '900 ' + (HAUT + 5) + 'px "Big Shoulders Display","Arial Black",sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(t, p.width / 2, HAUT - 1);
      var d = g.getImageData(0, 0, p.width, HAUT).data, x, y, a;
      c.width = p.width * PAS; c.height = HAUT * PAS;
      var k = c.getContext('2d');
      for (y = 0; y < HAUT; y += 1) { for (x = 0; x < p.width; x += 1) {
        a = d[(y * p.width + x) * 4 + 3] / 255; if (a < .34) { continue; }
        k.fillStyle = 'rgb(255,' + Math.round(96 + 128 * a - 34 * y / HAUT) + ',' + Math.round(20 + 70 * a * a) + ')'; k.globalAlpha = .35 + .65 * a;
        k.beginPath(); k.arc((x + .5) * PAS, (y + .5) * PAS, PAS * (.3 + .15 * a), 0, 6.29); k.fill();
      } }
      e.setAttribute('aria-label', v + ' points'); e.setAttribute('role', 'img');
    };
    return e;
  }
  function bareme() {
    style();
    var R = BAREME.rangs, C = BAREME.combo, calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var v = el('div'), t = el('div', 'bm'), dans = el('div', 'bm-dans'), nombres = [];
    v.id = 'bn-fiche'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'HOW YOU SCORE');
    var pts = function (combien, quand, cls, signe) { var e = points(cls); nombres.push([e, combien, quand, signe === undefined ? '+' : signe]); return e; };
    var art = function (chemin, cls) { var a = el('div', 'bm-art ' + (cls || '')); a.style.backgroundImage = 'url(' + chemin + ')'; return a; };
    var pan = function (cls, titre, dit) { var p = el('section', 'bm-pan ' + cls), h = el('h3'); h.appendChild(el('b', '', titre)); if (dit) { h.appendChild(el('span', '', dit)); } p.appendChild(h); dans.appendChild(p); return p; };
    t.appendChild(el('h2', '', 'HOW YOU SCORE'));

    var kill = pan('kill', 'KILL'), g = el('div', 'bm-trois'); kill.appendChild(g);
    [['magicrap', 'MOB', R.NORMAL, 'normal'], ['golden_knight', 'SUB-BOSS', R.SUBBOSS, 'sous'], ['gladiator', 'BOSS', R.BOSS, 'boss']].forEach(function (y, i) {
      var c = el('div', 'bm-gain ' + y[3]); c.style.setProperty('--q', (.15 + i * .12) + 's');
      var a = art('/art/mobs/' + y[0] + '.webp', 'mob'); a.appendChild(el('em', '', y[1])); c.appendChild(a); c.appendChild(pts(y[2], .3 + i * .12)); g.appendChild(c);
    });

    var quete = pan('quete', 'QUEST', 'each one you finish'), q = el('div', 'bm-quete'), carte = el('img'); carte.alt = ''; carte.src = '/art/quetes/blessed.webp';
    q.appendChild(carte); q.appendChild(pts(BAREME.quete, .66, 'grand')); quete.appendChild(q);

    var combo = pan('combo', 'COMBO', 'kills in the same turn'), h = el('div', 'bm-trois'); combo.appendChild(h);
    [[[['skeleton_duellist', R.NORMAL], ['trapdoor_creeper', R.NORMAL]], '2 KILLS', C.deux],
      [[['coin_flip_demon', R.NORMAL], ['eyebat', R.NORMAL], ['mimic', R.NORMAL]], '3 KILLS OR MORE', C.trois],
      [[['gladiator', R.BOSS], ['lizards', R.NORMAL]], 'A BOSS TRIPLES THE TURN', C.boss]   /* Croze, 24/12 : un combo a un seul mob ne se lisait pas ; le Boss et ce qu'on tue avec lui */
    ].forEach(function (y, i) {
      var c = el('div', 'bm-combo'), l = el('div', 'bm-morts'), depart = .95 + i * .42;
      y[0].forEach(function (m, k) { var a = art('/art/mobs/' + m[0] + '.webp', 'mob petit' + (m[1] === R.BOSS ? ' gros' : '')); a.style.setProperty('--q', (depart + k * .1) + 's'); a.appendChild(el('i', '', m[1])); l.appendChild(a); });
      c.appendChild(el('span', 'bm-nom', y[1])); c.appendChild(l);
      var e = el('div', 'bm-egal'), x = el('b', '', '×' + y[2]); x.style.setProperty('--q', (depart + .3) + 's'); e.appendChild(x); var egal = el('span', 'bm-signe', '='); egal.style.setProperty('--q', (depart + .4) + 's'); e.appendChild(egal); e.appendChild(pts(Math.floor(y[0].reduce(function (t, m) { return t + m[1]; }, 0) * y[2]), depart + .42, 'total', '')); c.appendChild(e);
      c.style.setProperty('--n', i); h.appendChild(c);
    });

    var coffre = pan('coffre', 'CHESTS', 'every card you pull'), r = el('div', 'bm-cinq'); coffre.appendChild(r);
    RARETES.forEach(function (n, i) {
      var c = el('div', 'bm-carte ' + n.toLowerCase()); c.style.setProperty('--q', (.75 + i * .08) + 's');
      c.appendChild(art('/art/loots/' + CARTES_DES_RARETES[n] + '.webp')); c.appendChild(el('span', '', mot(n))); c.appendChild(pts(BAREME.raretes[n], .85 + i * .08, 'court')); r.appendChild(c);
    });

    t.appendChild(dans);
    var part = function () { vivant = false; v.remove(); document.removeEventListener('keydown', touche, true); }, vivant = true;
    var touche = function (e) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); part(); } };
    var f = bouton('bm-ferme', '', part, 'Close'); t.appendChild(f);
    v.onclick = function (e) { if (e.target === v) { part(); } };
    v.appendChild(t); document.body.appendChild(v); document.addEventListener('keydown', touche, true); t.tabIndex = -1; t.focus({ preventScroll: true });
    /* les nombres montent l'un apres l'autre ; mouvement reduit : tout est la d'un coup */
    var t0 = performance.now(), monte = function () {
      if (!vivant) { return; }
      var s = calme ? 99 : (performance.now() - t0) / 1000, fini = true;
      nombres.forEach(function (y) { y[0].style.visibility = s < y[2] ? 'hidden' : ''; var k = Math.max(0, Math.min(1, (s - y[2]) / .35)), n = Math.max(1, Math.round(y[1] * k)); if (k < 1) { fini = false; } if (y[4] !== n) { y[4] = n; y[0].peins(n, y[3], y[1]); } });
      if (!fini) { requestAnimationFrame(monte); }
    };
    (document.fonts && document.fonts.load ? document.fonts.load('900 24px "Big Shoulders Display"', '0123456789+') : Promise.resolve()).then(monte, monte);
  }

  /* Note 756 (8) - « faire en sorte que ca defile pas vers le bas si on clic pas : on affiche juste le high score et
     eventuellement ya une fleche apres pour aller en voir + » : huit lignes, la page tient ; la fleche montre les suivantes. */
  function peinsLaListe(b, dit) {
    var vieux = b.querySelector('.bn-liste, .bn-dit'); if (vieux) { vieux.remove(); }
    var ecran = b.querySelector('.bn-ecran');
    var bas = b.querySelector('.bn-fleche.bas'), haut = b.querySelector('.bn-fleche.haut');
    var pages = Math.max(1, Math.ceil(etat.lignes.length / PAR_PAGE));
    etat.page = Math.max(0, Math.min(etat.page, pages - 1));
    bas.hidden = !!dit || etat.page >= pages - 1; haut.hidden = !!dit || etat.page === 0;
    if (dit) { ecran.insertBefore(el('div', 'bn-dit', dit), ecran.lastChild); return; }
    var nom = moi().toLowerCase(), liste = el('div', 'bn-liste');
    etat.lignes.slice(etat.page * PAR_PAGE, (etat.page + 1) * PAR_PAGE).forEach(function (x, k) {
      liste.appendChild(ligne(x, etat.page * PAR_PAGE + k, nom !== '' && String(x.pseudo).toLowerCase() === nom));
    });
    ecran.insertBefore(liste, ecran.lastChild);
  }
  function tourne(de) { var b = document.getElementById('borne'); if (b && etat.lignes.length > 0) { etat.page += de; peinsLaListe(b, null); } }

  function charge(b) {
    var c = window.LLCompte, demande = etat.periode + etat.tri;
    etat.lignes = []; etat.page = 0;
    peinsLaListe(b, 'Loading the scores…');
    if (!c || !c.session || !c.session()) { peinsLaListe(b, 'Log in (HOME → your name) to see the scores.'); return; }
    c.appel('GET', '/hiscore?periode=' + encodeURIComponent(etat.periode) + '&tri=' + etat.tri).then(function (r) {
      if (demande !== etat.periode + etat.tri || !b.isConnected) { return; }   /* un autre onglet a ete ouvert entre-temps */
      if (!r.ok) { peinsLaListe(b, r.statut === 0 ? 'The server does not answer.' : 'The scores could not be loaded (' + r.statut + ').'); return; }
      var valeur = tableauOuvert()[2];
      var l = (r.corps && Array.isArray(r.corps.hiscore) ? r.corps.hiscore : []).filter(function (x) { return !(x.tours > TOURS) && (etat.tri === 'score' || valeur(x) > 0); });
      /* un serveur d'avant `tri` rend l'ordre du score : l'ordre se refait ici sur le nombre publie, le meme resultat */
      if (etat.tri !== 'score') { l = l.slice().sort(function (x, y) { return valeur(y) - valeur(x); }); }
      if (l.length === 0) { peinsLaListe(b, etat.tri === 'score' ? 'No score yet. Be the first.' : 'No record yet. Be the first.'); return; }
      etat.lignes = l;
      peinsLaListe(b, null);
    });
  }

  /* La vie de la piece : les flammes des trois bougies et les braises, sur une toile, a la place exacte de l'illustration. */
  var BOUGIES = [[.2095, .782], [.6145, .838], [.7875, .787]];
  function anime(toile) {
    var c = toile.getContext('2d'), vivant = true, t0 = performance.now();
    if (!c || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { return function () {}; }
    var L = toile.width = 1280, H = toile.height = 720;
    var braises = []; for (var i = 0; i < 46; i++) { braises.push([Math.random(), Math.random(), .4 + Math.random(), Math.random() * 6.28, i % 2]); }
    (function pas() {
      if (!vivant || !toile.isConnected) { return; }
      var t = (performance.now() - t0) / 1000; c.clearRect(0, 0, L, H);
      BOUGIES.forEach(function (b, k) {
        var x = b[0] * L, y = b[1] * H, h = 24 + 4 * Math.sin(t * 9 + k * 2) + 3 * Math.sin(t * 23 + k), w = Math.sin(t * 3.1 + k) * 2.4;
        var g = c.createRadialGradient(x, y - 10, 0, x, y - 10, 92); g.addColorStop(0, 'rgba(255,176,70,' + (.42 + .06 * Math.sin(t * 13 + k)) + ')'); g.addColorStop(1, 'rgba(255,120,30,0)');
        c.fillStyle = g; c.fillRect(x - 92, y - 102, 184, 184);
        [[7, h, 'rgba(255,120,24,.85)'], [4.6, h * .74, 'rgba(255,206,96,.95)'], [2.4, h * .4, 'rgba(255,255,236,1)']].forEach(function (f) {
          c.fillStyle = f[2]; c.beginPath(); c.moveTo(x - f[0], y); c.quadraticCurveTo(x - f[0], y - f[1] * .5, x + w, y - f[1]); c.quadraticCurveTo(x + f[0], y - f[1] * .5, x + f[0], y); c.quadraticCurveTo(x, y + f[0] * .8, x - f[0], y); c.fill();
        });
      });
      braises.forEach(function (b) {
        var v = (b[1] + t * .035 * b[2]) % 1, x = ((b[4] ? .80 : 0) + b[0] * .20 + .012 * Math.sin(t * b[2] + b[3])) * L, y = (1.02 - v) * H;
        c.fillStyle = 'rgba(255,' + (90 + 80 * b[2] | 0) + ',30,' + (.9 * Math.sin(v * Math.PI) * (.6 + .4 * Math.sin(t * 6 + b[3]))) + ')';
        c.beginPath(); c.arc(x, y, .8 + 1.5 * b[2], 0, 6.29); c.fill();
      });
      requestAnimationFrame(pas);
    })();
    return function () { vivant = false; };
  }

  function ferme() { if (etat.arret) { etat.arret(); etat.arret = null; } var b = document.getElementById('borne'); if (b) { b.remove(); } document.removeEventListener('keydown', clavier); }
  function joue() { var f = etat.lancer; ferme(); if (f) { f(); } }
  function clavier(e) {
    if (e.key === 'Escape') { ferme(); }
    else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { joue(); }
    else if (e.key === 'ArrowDown') { tourne(1); } else if (e.key === 'ArrowUp') { tourne(-1); }
  }

  function style() { if (!document.getElementById('borne-style')) { var s = el('style'); s.id = 'borne-style'; s.textContent = CSS; document.head.appendChild(s); } }
  function bouton(cls, txt, geste, dit) { var x = el('button', cls, txt); x.type = 'button'; x.onclick = geste; if (dit) { x.setAttribute('aria-label', dit); } return x; }
  /* Note 756 (8) - la borne elle-meme : l'illustration (public/art/arcade/borne.webp), les scores DANS son ecran, son bouton rouge lance la run. */
  function ouvre(lancer) {
    etat.lancer = lancer || null;
    style();
    ferme();
    var b = el('div'); b.id = 'borne'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'ARCADE');
    var scene = el('div', 'bn-scene'), ecran = el('div', 'bn-ecran'), tete = el('div', 'bn-tete');
    var onglets = function (cls, liste, champ) {
      var g = el('div', 'bn-groupe ' + cls);
      liste.forEach(function (p) {
        var x = bouton(p[0] === etat[champ] ? 'on' : '', p[1], function () {
          etat[champ] = p[0]; g.querySelectorAll('button').forEach(function (y) { y.classList.remove('on'); }); x.classList.add('on'); charge(b);
        });
        g.appendChild(x);
      });
      return g;
    };
    tete.appendChild(onglets('bn-tableaux', TABLEAUX, 'tri'));
    tete.appendChild(onglets('bn-periodes', PERIODES, 'periode'));
    ecran.appendChild(tete);
    var pied = el('div', 'bn-pied');
    pied.appendChild(bouton('bn-start', 'PRESS START', joue));
    var haut = bouton('bn-fleche haut', '', function () { tourne(-1); }, 'Previous scores'), bas = bouton('bn-fleche bas', '', function () { tourne(1); }, 'More scores');
    haut.hidden = true; bas.hidden = true;
    pied.appendChild(haut); pied.appendChild(bas);
    ecran.appendChild(pied);
    var toile = document.createElement('canvas'); toile.setAttribute('aria-hidden', 'true');
    scene.appendChild(el('div', 'bn-lueur'));
    scene.appendChild(ecran);
    scene.appendChild(toile);
    scene.appendChild(bouton('bn-bouton', '', joue, 'Press start'));
    b.appendChild(scene);
    b.appendChild(bouton('bn-coin bn-retour', 'Back', ferme));
    b.appendChild(bouton('bn-coin bn-points', 'How you score', bareme));
    document.body.appendChild(b);
    document.addEventListener('keydown', clavier);
    etat.arret = anime(toile);
    charge(b);
  }

  window.LLBorne = { ouvre: ouvre, ferme: ferme, regles: regles, detail: detail, tableau: tableau, bareme: bareme, BAREME: BAREME };
})();
