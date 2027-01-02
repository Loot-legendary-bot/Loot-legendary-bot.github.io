/*
 * ouvre.js — LE MUR DES ESPRITS, BRANCHÉ SUR LE VRAI PROFIL (note 935 ②, dépôt VFX 878 §3).
 *
 *   LLMurDesEsprits.allume()              — OPTIONS → BOUNTY WALL : NEW ? (à tout le monde depuis la 980 ⑦ ; BEFORE, à l'atelier, rend le mur d'avant)
 *   LLMurDesEsprits.ouvre(hote, { esprit, fini, secours })
 *
 * TOUT ce que la page montre vient de `LLBountyWall.etat(profil)` ; tout ce qu'elle prend passe par la porte du mur d'avant (`LLMurAchete`).
 * Aucun compteur, aucun prix, aucune règle n'est écrit ici.
 */
import { STYLE, PAGE } from './page.js';
import { monte } from './esprits.js';

const CLE = 'll.options.murDesEsprits', CLE_VISITES = 'll.esprits.visites';
const BW = () => window.LLBountyWall, profil = () => window.LLProfil.lis();
const francais = () => !!window.LLLangue && window.LLLangue.cible() === 'FR';
const tr = (s) => { try { return s ? window.LLLangue.traduis(s) : ''; } catch { return s; } };

/** Pourquoi un esprit dort, dans les mots du mur d'avant ; '' quand il est éveillé. */
function dort(k) {
  const p = profil(), W = BW();
  if (k === 'vinyles' || k === 'gladiator' || k === 'fontaine') k = 'neutre';
  if (!W.dort(p, k)) return '';
  if (W.verrouVictoire(p, k)) return francais() ? 'Gagne une partie : les esprits s’ouvrent.' : 'Win a game to open the spirits.';
  if (k === 'neutre') return francais() ? 'Il s’éveille à ta première partie.' : 'It wakes at your first game.';
  return francais() ? `Inflige ou prends une fois des dégâts ${W.nomDe(k)} : il s’éveille.` : `Deal or take ${W.nomDe(k)} damage once to wake it.`;
}

/** Une prime = un nœud du mur. `e` l'esprit, `g` le coin où elle se range, `t` sa sorte, `val`/`n` son compteur, `etat` : moi, prete ou en route. */
function primes() {
  const W = BW(), L = [];
  for (const t of W.etat(profil(), ['bones', 'pierre'])) {
    const sommeil = dort(t.id);
    for (const g of t.rangs) for (const x of g.noeuds) {
      const s = x.p ? 'perso' : x.d ? 'de' : x.k ? 'dos' : x.t ? 'dents' : x.r ? 'rune' : x.m ? 'compagnon' : null;
      if (s === null) continue;   /* un curseur n'est plus une prime du mur (Croze, 29/12) ; un accès n'a pas de carte */
      const n = Number(x.a) || 0, val = Math.min(n, Number(g.n) || 0), prix = x.p || x.d ? Number(window.LLMurPrix(x)) || 0 : 0;
      L.push({
        id: x.cle, e: t.id, g: g.g, t: s, r: x.p || x.d || x.k || x.t || x.r || x.m,
        nom: x.nom.replace(/ \(Epic\)$/, ''), txt: W.phrase(g, x.a), n, val, part: n ? val / n : 0, prix, offre: x.o, dort: sommeil, noeud: x,
        etat: x.s === 'a_toi' ? 'moi' : x.s === 'pret' && sommeil === '' ? 'prete' : '',
      });
    }
  }
  return L;
}

/** Le HOME tel qu'il est à l'écran : la scène du moment (film ou affiche), les médaillons éteints, mon compagnon. On part de cette image-là. */
function leHome() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 2560; c.height = 1440;
  const P = document.getElementById('pnc'), ici = P && P.getBoundingClientRect();
  if (!P || !ici.width) { g.fillRect(0, 0, 2560, 1440); return c; }
  const ou = (e) => { const b = e.getBoundingClientRect(); return [(b.x - ici.x) / ici.width * 2560, (b.y - ici.y) / ici.height * 1440, b.width / ici.width * 2560, b.height / ici.height * 1440]; };
  const affiche = P.querySelector('.pnc-fond:last-of-type .pnc-poster') || P.querySelector('.pnc-poster'), film = P.querySelector('video.pret');
  try { if (affiche && affiche.naturalWidth) g.drawImage(affiche, 0, 0, 2560, 1440); if (film && film.readyState >= 2) g.drawImage(film, 0, 0, 2560, 1440); } catch { /* l'affiche seule, ou le noir */ }
  for (const v of P.querySelectorAll('.pnc-voile:not(.leve)')) {
    const [x, y, w, h] = ou(v); g.save(); g.translate(x + w / 2, y + h / 2); g.scale(w / 2, h / 2);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(.62, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
  }
  const gob = P.querySelector('.pnc-gob img');
  if (gob && gob.naturalWidth) { g.save(); try { const f = getComputedStyle(gob).filter, F = getComputedStyle(gob.parentNode).filter; g.filter = [f, F].filter((x) => x && x !== 'none').join(' ') || 'none'; g.drawImage(gob, ...ou(gob)); } catch { /* sans lui */ } g.restore(); }
  return c;
}

function volumes() {
  let r = {}; try { r = JSON.parse(localStorage.getItem('ll.options.son') || 'null') || {}; } catch { /* les réglages d'usine */ }
  const v = (x, d) => (typeof x === 'number' && isFinite(x) ? Math.min(1, Math.max(0, x)) : d), m = v(r.volMaster, .5);
  return { effets: m * v(r.volEffets, 1) * 2, musique: m * v(r.volMusique, 1) };   /* la maquette a été réglée à l'oreille à plein volume : MASTER à moitié la rend telle quelle */
}

let page = null, runes = null;
async function ouvre(hote, { esprit, fini, secours }) {
  if (page) return;
  const boite = document.createElement('div'); boite.id = 'mur-des-esprits'; boite.style.cssText = 'position:absolute;inset:0;z-index:60;opacity:0';
  const SH = boite.attachShadow({ mode: 'open' }), style = document.createElement('style'), mode = window.LLRegime ? window.LLRegime.mode() : 'FULL';
  const curseur = document.getElementById('ll-curseur'), main = document.createElement('style'); main.textContent = curseur ? curseur.textContent : '';   /* le curseur équipé, ici aussi */
  style.textContent = STYLE; SH.innerHTML = PAGE; SH.prepend(style, main); hote.appendChild(boite);
  const moi = page = { boite, vue: null }, musique = window.LLMusiqueDuHome;
  const ferme = () => { if (page !== moi) return; page = null; if (moi.vue) moi.vue.ferme(); boite.remove(); if (musique) musique.reprend(); };
  const peinsLeHud = () => { try { window.paintHUD(true); } catch { /* le HUD n'est pas là */ } };
  moi.ferme = ferme;
  try {
    moi.vue = await monte(SH, SH.getElementById('r'), {
      fr: francais(), tr, primes, dort, home: leHome, volumes,
      calme: matchMedia('(prefers-reduced-motion: reduce)').matches, pas: mode === 'FULL' ? 0 : mode === 'MEDIUM' ? 1000 / 24 : 100,
      compagnon: () => window.LLProfil.compagnon(), dents: () => profil().dents,
      pacte: () => BW().pacte(profil()), prixDuPacte: (k) => (BW().pacte(profil()) === k ? BW().ROMPRE : BW().prixDuPacte(profil(), k)),
      signe: (k) => { const ok = BW().passeLePacte(k); peinsLeHud(); return ok; }, romps: () => { const ok = BW().romps(); peinsLeHud(); return ok; },
      prends: (x) => window.LLMurAchete(x.noeud) === true,
      runes: async (grade) => { runes ||= (await (await fetch('/titre/runes.json')).json()).runes || []; return runes.filter((q) => q.grade === grade && !BW().runeRetiree(q.id)); },
      prendsLaRune: (id) => window.LLProfil.modifie((p) => { if (!Array.isArray(p.runes_owned)) p.runes_owned = []; if (!p.runes_owned.includes(id)) p.runes_owned.push(id); if (typeof p.mur !== 'object' || p.mur === null) p.mur = {}; p.mur.rune_offerte = id; }),
      /* note 991 : le juke-box EST le rayon MUSIC du Vault, ses titres, son disque et son karaoké ; rien n'est rejoué ici */
      disque: window.LLRayonMusique ? { ...window.LLRayonMusique.interne, quitte: () => window.LLRayonMusique.quitte(), micro: window.LLKaraoke ? window.LLKaraoke.MICRO : '', crane: window.LLKaraoke ? window.LLKaraoke.CRANE : '' } : null,
      chante: () => !!window.LLKaraoke && window.LLKaraoke.ouvert(),
      /* *« une zik qui sera joué quand on y arrive la 1ere fois puis toutes les 12 fois. puis une autre zik qui sera en loop apres cette zik rare »* (`sons.csv`, lieux `MUR:12` et `MUR`) */
      theme: () => { const q = window.LLRayonMusique && window.LLRayonMusique.interne.duMur(); if (!q) return null; let n = 0; try { n = Number(localStorage.getItem(CLE_VISITES)) || 0; localStorage.setItem(CLE_VISITES, String(n + 1)); } catch { /* sans mémoire, chaque visite est la première */ } return { rare: q.rare && n % q.tous === 0 ? q.rare : null, boucle: q.boucle }; },
      part: () => { /* il s'en va : le HOME attend dessous */ },
      fini: () => { fini(); boite.style.pointerEvents = 'none'; boite.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(ferme, ferme); },
    });
    if (page !== moi) { if (moi.vue) moi.vue.ferme(); return; }
    if (!moi.vue) throw new Error('WebGL2');
    if (musique) musique.tait();
    boite.style.opacity = '1'; SH.getElementById('r').focus({ preventScroll: true }); moi.vue.entre(esprit || 'neutre');
  } catch (e) { console.warn('[mur des esprits]', e); ferme(); secours(); }
}

window.LLMurDesEsprits = {
  CLE, ouvre, primes, ferme: () => { if (page) page.ferme(); }, ouverte: () => page !== null, get vue() { return page && page.vue; },
  allume: () => { try { return localStorage.getItem(CLE) !== 'BEFORE'; } catch { return true; } },
};
