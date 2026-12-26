/*
 * rayon_musique.js — LE RAYON MUSIC DU VAULT (note 773, Croze, 26/12).
 *
 * *« Sur les musiques faut qu'on les ait aussi dans le vault »*. Phrase : *« Au Vault, je clique MUSIC : tous les morceaux du jeu ;
 * j'en choisis un, le disque tourne, je lis son titre et ses paroles. »*
 *
 * Un morceau = une ligne de `snd/album.json` (titre, phrase, rayon, durée, étiquette du disque) ; son fichier et son mixage viennent
 * de `snd/sons.csv`, ses paroles de `snd/paroles/<id>.json`. Rien n'est écrit ici : une ligne ajoutée aux données paraît au rayon,
 * dans l'ordre du fichier.
 *
 * Écouter fait taire la musique du menu (`LLMusiqueDuHome`) ; elle reprend où elle en était quand j'arrête ou que je sors du Vault.
 * Le bras de lecture dit où en est le morceau : il va du bord à l'étiquette. Changer de rayon n'arrête rien.
 */
(function () {
  'use strict';
  const CLE = 'll.options.son';
  const SORTIE_MS = 600;
  const BRAS_REPOS = -3, BRAS_DEBUT = 10.2, BRAS_COURSE = 24.6;   /* degrés : hors du disque, au premier sillon, puis jusqu'à l'étiquette */

  const ICO = {
    joue: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4.4v16H6zM13.6 4H18v16h-4.4z" fill="currentColor"/></svg>',
    apres: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l9 7-9 7z" fill="currentColor"/><rect x="16" y="5" width="3" height="14" fill="currentColor"/></svg>',
    avant: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5l-9 7 9 7z" fill="currentColor"/><rect x="5" y="5" width="3" height="14" fill="currentColor"/></svg>',
    volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8.2a5.4 5.4 0 0 1 0 7.6M18.7 5.4a9.3 9.3 0 0 1 0 13.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  /* le bras : un os, et une dent pour saphir */
  const BRAS = '<svg class="mz-bras" viewBox="-16 -26 32 236" aria-hidden="true"><defs><linearGradient id="mz-os" x1="0" x2="1"><stop offset="0" stop-color="#8f8267"/><stop offset=".35" stop-color="#f1e6cd"/><stop offset="1" stop-color="#a5977a"/></linearGradient></defs>' +
    '<circle r="13" fill="#17130f" stroke="#5b503d" stroke-width="2"/>' +
    '<path d="M-3.4 6C-2.6 60-2.6 120-3.6 172c-4.6-.6-7.4 3-6 6.6 1 2.6 3.6 3.6 6 2.8 1.6 2.6 5.6 2.6 7.2 0 2.4.8 5-.2 6-2.8 1.4-3.6-1.4-7.2-6-6.6C2.6 120 2.6 60 3.4 6c4.8.4 7.6-3.2 6.2-6.8-1-2.6-3.6-3.6-6-2.8C2-6.2-2-6.2-3.6-3.6c-2.4-.8-5 .2-6 2.8C-11 2.8-8.2 6.4-3.4 6z" transform="translate(0 -1)" fill="url(#mz-os)" stroke="#2a2318" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M-5 181h10c.8 6-.2 11-2 17-.6 2-1.6 2-2 .2l-1-6-1 6c-.4 1.8-1.4 1.8-2-.2-1.8-6-2.8-11-2-17z" fill="#f7f1e2" stroke="#2a2318" stroke-width="1.1" stroke-linejoin="round"/></svg>';

  let titre = '', artiste = '', morceaux = [];
  let choisi = null, son = null, el = null, trame = 0, sortie = 0;
  const textes = {};   /* paroles lues, par morceau */

  const options = () => { try { const r = JSON.parse(localStorage.getItem(CLE) || 'null'); return r && typeof r === 'object' ? r : {}; } catch { return {}; } };
  const borne = (v, sinon) => (typeof v === 'number' && isFinite(v) ? Math.min(1, Math.max(0, v)) : sinon);
  /* le même volume que la musique du menu : le mixage du morceau, MUSIC, MASTER, et la moitié du maître */
  const volume = () => { const r = options(); return Math.min(1, (choisi ? choisi.vol : 1) * borne(r.volMusique, 1) * borne(r.volMaster, .5) * .5); };
  const temps = (s) => { const t = Math.max(0, Math.floor(s)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const enLecture = () => son !== null && !son.paused;

  function style() {
    if (document.getElementById('mz-style')) return;
    const s = document.createElement('style'); s.id = 'mz-style';
    s.textContent = `
@font-face{font-family:"Dela Gothic One";src:url(/snd/paroles/paroles.woff2) format("woff2");font-display:swap;unicode-range:U+3000-30FF,U+4E00-9FFF,U+FF00-FFEF}
#v-collection .grid.music{grid-template-columns:36% minmax(0,1fr);grid-template-rows:100%;gap:0 2.2cqw;align-items:stretch;align-content:stretch;overflow:hidden;padding:2.2cqh 1cqw 1cqh;background:rgba(8,7,6,.7)}
.mz-plat{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;text-align:center;color:#e8dfcf}
.mz-tour{position:relative;flex:none;width:31.4cqh;height:31.4cqh}
.mz-disque{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 .3cqh #050505,0 0 0 .42cqh #3a342b,0 1.6cqh 3.4cqh rgba(0,0,0,.85);
  background:conic-gradient(from 18deg,transparent 0 4%,rgba(255,255,255,.2) 9%,transparent 15% 50%,rgba(255,255,255,.0) 54%,rgba(255,255,255,.15) 59%,transparent 65%),
   radial-gradient(circle,transparent 0 34.6%,#070708 34.8% 35.6%,transparent 35.8% 42.4%,#070708 42.6% 43.2%,transparent 43.4% 67%,#050506 67.4%),
   repeating-radial-gradient(circle,#0a0a0b 0 .1cqh,#232226 .13cqh .23cqh)}
.mz-disque i{position:absolute;inset:31%;border-radius:50%;box-shadow:0 0 0 .22cqh #0a0a0b,0 0 0 .34cqh #37312a;
  background:#d33a2c url(/art/dos/lick_floor.webp) 46.6% 63.2%/144% auto;background-blend-mode:multiply;animation:mz-tourne 1.8s linear infinite paused}
.mz-disque i.carte{background-size:auto 132%;background-blend-mode:normal;background-color:#0a0a0b}
.mz-disque::after{content:"";position:absolute;inset:48.4%;border-radius:50%;background:#050505;box-shadow:0 0 0 .1cqh rgba(232,223,207,.55)}
.mz-plat.joue .mz-disque i{animation-play-state:running}
@keyframes mz-tourne{to{transform:rotate(1turn)}}
.mz-bras{position:absolute;left:99.5%;top:-2%;height:72.5%;overflow:visible;transform-origin:50% 11.02%;transform:rotate(var(--bras,-3deg));transition:transform .8s cubic-bezier(.3,.7,.3,1);filter:drop-shadow(-.3cqh .5cqh .5cqh rgba(0,0,0,.75))}
.mz-titre{margin:2cqh 0 0;font:900 max(20px,4cqh)/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;letter-spacing:.03em;text-transform:uppercase;color:#f3ecdb}
.mz-dit{margin:.7cqh 0 0;min-height:2.6em;font:400 max(14px,1.9cqh)/1.3 "Alegreya",Georgia,serif;color:#cfc5b3;max-width:25cqw}
.mz-temps{display:grid;grid-template-columns:4.4cqh 1fr 4.4cqh;align-items:center;gap:.6cqw;width:100%;margin-top:1cqh;font:700 max(14px,1.7cqh)/1 "Alegreya",Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:#b9b0a0}
.mz-temps span:last-child{text-align:right}
.mz-jauge{appearance:none;-webkit-appearance:none;display:block;width:100%;height:2.4cqh;margin:0;background:transparent;cursor:pointer}
.mz-jauge::-webkit-slider-runnable-track{height:.5cqh;border-radius:.3cqh;background:linear-gradient(90deg,#d8402f var(--v,0%),#3b362e var(--v,0%))}
.mz-jauge::-webkit-slider-thumb{-webkit-appearance:none;width:1.5cqh;height:1.5cqh;margin-top:-.5cqh;border-radius:50%;background:#f3ecdb;box-shadow:0 0 0 .2cqh #0a0807}
.mz-jauge::-moz-range-track{height:.5cqh;border-radius:.3cqh;background:linear-gradient(90deg,#d8402f var(--v,0%),#3b362e var(--v,0%))}
.mz-jauge::-moz-range-thumb{width:1.5cqh;height:1.5cqh;border:0;border-radius:50%;background:#f3ecdb}
.mz-jauge:focus-visible{outline:2px solid #f0cf7a;outline-offset:2px;border-radius:4px}
.mz-gestes{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:100%;margin-top:.6cqh}
.mz-gestes>div{display:flex;align-items:center;gap:1.2cqw}
.mz-gestes button{all:unset;cursor:pointer;display:grid;place-items:center;width:4.4cqh;height:4.4cqh;border-radius:50%;color:#d8cdb8}
.mz-gestes button svg{width:2.8cqh;height:2.8cqh}
.mz-gestes button:hover{color:#fff}
.mz-gestes button:focus-visible{outline:2px solid #f0cf7a;outline-offset:2px}
.mz-gestes .mz-va{width:6cqh;height:6cqh;background:#b3261e;color:#fff6e8;box-shadow:0 0 0 .2cqh #0a0807,0 0 0 .34cqh #7c2a22}
.mz-gestes .mz-va:hover{background:#d8402f}
.mz-gestes .mz-va svg{width:3.2cqh;height:3.2cqh}
.mz-vol{justify-self:end;gap:.4cqw!important;color:#b9b0a0}
.mz-vol svg{flex:none;width:2.2cqh;height:2.2cqh}
.mz-vol .mz-jauge{width:5cqw}
.mz-paroles{flex:1 1 0;min-height:0;width:100%;margin-top:1.4cqh;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:.5cqh;overflow:hidden}
.mz-paroles p{margin:0;font:800 max(16px,2.5cqh)/1.16 "Big Shoulders Display","Arial Black",Impact,sans-serif;letter-spacing:.03em;color:#fffaf0;text-wrap:balance}
.mz-paroles p[lang=ja]{font:400 max(15px,2.2cqh)/1.24 "Dela Gothic One","Yu Gothic UI","Yu Gothic","Hiragino Sans","Noto Sans JP",sans-serif}
.mz-paroles p.lu{font:700 max(14px,1.8cqh)/1.2 "Alegreya",Georgia,serif;letter-spacing:.01em;color:#ffd98a}
.mz-paroles p.loin{font-size:max(14px,1.7cqh);opacity:.42}
.mz-liste{min-width:0;min-height:0;height:100%;overflow-y:auto;scrollbar-width:none;border-left:1px solid #2a2722;padding-left:1.6cqw;box-sizing:border-box}
.mz-liste::-webkit-scrollbar{display:none}
.mz-liste>div{column-count:2;column-gap:1.4cqw}
.mz-groupe{break-inside:avoid;margin-top:1.4cqh}
.mz-groupe:first-child{margin-top:0}
.mz-liste h4{margin:0;padding:0 0 .5cqh .6cqw;font:800 max(14px,1.45cqh)/1 "Big Shoulders Display","Arial Black",Impact,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#b3a998}
.mz-piste{all:unset;box-sizing:border-box;cursor:pointer;break-inside:avoid;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:.6cqw;width:100%;height:2.66cqh;min-height:17px;padding:0 .6cqw;border-left:3px solid transparent;color:#d8cdb8}
.mz-piste b{font:700 max(14px,1.95cqh)/1.1 "Big Shoulders Display","Arial Black",Impact,sans-serif;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mz-piste span{font:400 max(14px,1.6cqh)/1 "Alegreya",Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:#a39a89}
.mz-piste:hover{background:rgba(232,223,207,.08);color:#fff}
.mz-piste:focus-visible{outline:2px solid #f0cf7a;outline-offset:-2px}
.mz-piste.on{background:linear-gradient(90deg,rgba(179,38,30,.5),rgba(179,38,30,0));border-left-color:#d8402f;color:#fff}
.mz-piste.on span{color:#efe6d2}
@media (prefers-reduced-motion:reduce){.mz-disque i{animation:none}.mz-bras{transition:none}}`;
    document.head.appendChild(s);
  }

  /* ── les données ── */
  function litLeManifeste(t) {
    const l = t.split(/\r?\n/).filter((x) => x.trim() !== ''), e = (l.shift() || '').split(',').map((x) => x.trim());
    const i = e.indexOf('sound_id'), f = e.indexOf('fichier'), g = e.indexOf('gain_db'), sons = {};
    if (i < 0 || f < 0 || g < 0) return sons;
    for (const x of l) { const c = x.split(','), db = parseFloat(c[g]); sons[(c[i] || '').trim()] = { fichier: (c[f] || '').trim(), vol: isFinite(db) ? Math.min(1, Math.pow(10, db / 20)) : 1 }; }
    return sons;
  }
  function litLesParoles(m) {
    if (m.paroles !== true || textes[m.id] !== undefined) return;
    textes[m.id] = [];
    fetch('/snd/paroles/' + m.id + '.json').then((r) => r.json()).then((p) => {
      textes[m.id] = (Array.isArray(p.lignes) ? p.lignes : []).filter((l) => Array.isArray(l) && typeof l[0] === 'number' && typeof l[2] === 'string');
      dessine();
    }).catch(() => { /* pas de paroles : le disque tourne quand même */ });
  }

  /* ── les gestes ── */
  function lance(m) {
    if (!m) return;
    if (son === null) {
      son = new Audio(); son.preload = 'auto';
      son.addEventListener('ended', () => { lance(voisin(1)); });
      for (const x of ['play', 'pause', 'seeked', 'loadedmetadata']) son.addEventListener(x, dessine);
    }
    clearInterval(sortie);
    if (choisi !== m || son.src === '') { choisi = m; son.src = '/snd/' + encodeURI(m.fichier); litLesParoles(m); }
    if (window.LLMusiqueDuHome) window.LLMusiqueDuHome.tait();
    son.volume = volume();
    const p = son.play(); if (p && p.catch) p.catch(() => { dessine(); });
    dessine();
  }
  function bascule() {
    if (enLecture()) { son.pause(); if (window.LLMusiqueDuHome) window.LLMusiqueDuHome.reprend(); } else lance(choisi || morceaux[0]);
  }
  const voisin = (d) => { const i = morceaux.indexOf(choisi); return morceaux[(i + d + morceaux.length) % morceaux.length]; };
  /* « précédent » reprend d'abord le morceau à son début, comme tout lecteur */
  const recule = () => { if (son !== null && son.currentTime > 3) { son.currentTime = 0; lance(choisi); } else lance(voisin(-1)); };

  /* ── l'écran ── */
  function bouton(cls, ico, dit, geste) {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.title = dit; b.setAttribute('aria-label', dit); b.innerHTML = ico; b.onclick = geste; return b;
  }
  function jauge(dit, max, geste) {
    const j = document.createElement('input'); j.type = 'range'; j.className = 'mz-jauge'; j.min = '0'; j.max = String(max); j.setAttribute('aria-label', dit);
    j.oninput = () => { teinte(j); geste(Number(j.value)); }; return j;
  }
  const teinte = (j) => { j.style.setProperty('--v', (100 * Number(j.value) / (Number(j.max) || 1)) + '%'); };
  const para = (l, cls) => { const p = document.createElement('p'); p.textContent = l[2]; p.className = cls; if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(l[2])) p.lang = 'ja'; return p; };

  function peins(grille) {
    style();
    if (morceaux.length === 0) return;   /* les données arrivent : `charge` repeint */
    if (choisi === null) { choisi = morceaux[0]; litLesParoles(choisi); }
    const plat = document.createElement('section'); plat.className = 'mz-plat'; plat.setAttribute('aria-label', 'Now playing');
    plat.innerHTML = '<div class="mz-tour"><div class="mz-disque"><i></i></div>' + BRAS + '</div><h3 class="mz-titre"></h3><p class="mz-dit"></p>';
    const tps = document.createElement('div'); tps.className = 'mz-temps';
    const deja = document.createElement('span'), total = document.createElement('span');
    const pos = jauge('Position in the track', 1000, (v) => { if (son !== null && isFinite(son.duration)) son.currentTime = v / 1000 * son.duration; });
    tps.append(deja, pos, total);
    const gestes = document.createElement('div'); gestes.className = 'mz-gestes';
    const milieu = document.createElement('div'), va = bouton('mz-va', '', '', bascule);
    milieu.append(bouton('mz-avant', ICO.avant, 'Previous track', recule), va, bouton('mz-apres', ICO.apres, 'Next track', () => { lance(voisin(1)); }));
    const vol = document.createElement('div'); vol.className = 'mz-vol'; vol.innerHTML = ICO.volume;
    const niveau = jauge('Music volume', 100, (v) => {
      const r = options(); r.volMusique = v / 100;
      try { localStorage.setItem(CLE, JSON.stringify(r)); } catch { /* le réglage vaut pour cette page */ }
      if (window.LLVolumeMusique) window.LLVolumeMusique(v / 100);
      if (son !== null) son.volume = volume();
    });
    niveau.value = String(Math.round(borne(options().volMusique, 1) * 100)); teinte(niveau); vol.appendChild(niveau);
    gestes.append(document.createElement('div'), milieu, vol);
    const dits = document.createElement('div'); dits.className = 'mz-paroles';
    plat.append(tps, gestes, dits);

    const liste = document.createElement('section'); liste.className = 'mz-liste'; liste.setAttribute('aria-label', artiste + (titre === '' ? '' : ' — ' + titre));
    const colonnes = document.createElement('div'); liste.appendChild(colonnes);
    let rayon = null, groupe = null; const lignes = new Map();
    for (const m of morceaux) {
      if (m.rayon !== rayon) {
        rayon = m.rayon; groupe = document.createElement('div'); groupe.className = 'mz-groupe'; colonnes.appendChild(groupe);
        const h = document.createElement('h4'); h.textContent = m.rayon; groupe.appendChild(h);
      }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mz-piste';
      const n = document.createElement('b'), d = document.createElement('span'); n.textContent = m.titre; d.textContent = temps(m.duree || 0); b.append(n, d);
      b.onclick = () => { if (m === choisi && enLecture()) bascule(); else lance(m); };
      groupe.appendChild(b); lignes.set(m, b);
    }
    grille.replaceChildren(plat, liste);
    el = { plat, va, pos, deja, total, dits, niveau, lignes, vu: null, dite: undefined };
    dessine();
  }

  function dessine() {
    cancelAnimationFrame(trame);
    if (el === null || !el.plat.isConnected || choisi === null) return;
    const joue = enLecture(), m = choisi, t = son !== null ? son.currentTime : 0;
    const duree = son !== null && isFinite(son.duration) && son.duration > 0 ? son.duration : (m.duree || 0);
    if (el.vu !== m) {
      el.vu = m; el.dite = undefined;
      el.plat.querySelector('.mz-titre').textContent = m.titre; el.plat.querySelector('.mz-dit').textContent = m.dit || '';
      const i = el.plat.querySelector('.mz-disque i'); i.className = m.image ? 'carte' : ''; i.style.backgroundImage = m.image ? 'url("' + m.image + '")' : '';
      for (const [k, b] of el.lignes) { b.classList.toggle('on', k === m); if (k === m) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
      el.total.textContent = temps(duree);
    }
    if (el.plat.classList.contains('joue') !== joue || el.va.innerHTML === '') {
      el.plat.classList.toggle('joue', joue); el.va.innerHTML = joue ? ICO.pause : ICO.joue; el.va.title = joue ? 'Pause' : 'Play'; el.va.setAttribute('aria-label', el.va.title);
    }
    const part = duree > 0 ? Math.min(1, t / duree) : 0;
    el.deja.textContent = temps(t);
    if (!el.pos.matches(':active')) { el.pos.value = String(Math.round(part * 1000)); teinte(el.pos); }
    el.plat.querySelector('.mz-bras').style.setProperty('--bras', (joue || t > 0 ? BRAS_DEBUT + BRAS_COURSE * part : BRAS_REPOS).toFixed(2) + 'deg');
    /* les paroles : la ligne chantée, sa lecture, et la suivante en dessous */
    const l = textes[m.id] || [], k = joue || t > 0 ? l.findIndex((x) => t >= x[0] && t < x[1]) : -1, apres = l.find((x) => x[0] > t);
    const cle = l.length === 0 ? null : k + '|' + (apres ? apres[0] : '');
    if (cle !== el.dite) {
      el.dite = cle; el.dits.replaceChildren();
      if (k >= 0) { el.dits.appendChild(para(l[k], '')); if (typeof l[k][3] === 'string') { const r = document.createElement('p'); r.className = 'lu'; r.textContent = l[k][3]; el.dits.appendChild(r); } }
      if (apres && (joue || t > 0)) el.dits.appendChild(para(apres, 'loin'));
    }
    if (joue) trame = requestAnimationFrame(dessine);
  }

  /** On sort du Vault : le morceau s'efface, la musique du menu revient. */
  function quitte() {
    if (!enLecture()) return;
    const de = son.volume, pas = 40; let n = 0;
    clearInterval(sortie);
    sortie = setInterval(() => { n += pas; son.volume = Math.max(0, de * (1 - n / SORTIE_MS)); if (n >= SORTIE_MS) { clearInterval(sortie); son.pause(); } }, pas);
    if (window.LLMusiqueDuHome) window.LLMusiqueDuHome.reprend();
  }
  /** Un volume a bougé dans OPTIONS. */
  function regle() { if (son !== null) son.volume = volume(); if (el !== null && el.niveau.isConnected && !el.niveau.matches(':active')) { el.niveau.value = String(Math.round(borne(options().volMusique, 1) * 100)); teinte(el.niveau); } }

  window.LLRayonMusique = { peins, quitte, regle, compte: () => (morceaux.length === 0 ? '' : String(morceaux.length)), etat: () => ({ id: choisi && choisi.id, joue: enLecture(), t: son && son.currentTime, volume: son && son.volume }), va: (t) => { if (son !== null) son.currentTime = t; } };

  Promise.all([fetch('/snd/album.json').then((r) => r.json()), fetch('/snd/sons.csv').then((r) => r.text())]).then(([a, csv]) => {
    const sons = litLeManifeste(csv);
    artiste = typeof a.artiste === 'string' ? a.artiste : ''; titre = typeof a.titre === 'string' ? a.titre : '';
    morceaux = (Array.isArray(a.morceaux) ? a.morceaux : []).filter((m) => m && typeof m.id === 'string' && typeof m.titre === 'string' && sons[m.id] !== undefined).map((m) => Object.assign({}, m, sons[m.id]));
    if (typeof refreshTabs === 'function') refreshTabs();
    if (typeof tab !== 'undefined' && tab === 'music' && typeof fillGrid === 'function') fillGrid('music');
  }).catch(() => { /* pas d'album : le rayon reste vide */ });
}());
