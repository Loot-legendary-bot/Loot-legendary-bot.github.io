/*
 * mur_etoile.js — S1672 · note 490 : LE BOUNTY WALL EN ÉTOILE.
 *
 * Phrase de Croze (note 490) : *« j'ouvre le Bounty Wall : je vois toute l'étoile, je zoome jusqu'à une bounty, je
 * lis sa condition, je dézoome d'un geste. »*
 *
 * (1) LA CARTE — un canvas plein écran, parchemin et encre. Au centre le Spirit of the Dungeon (le tronc
 * `pointe: null`, ses bounties sur deux anneaux en quinconce : il en porte 29), les six esprits d'école aux six
 * pointes de l'hexagramme (`pointe` 0 = en haut, sens horaire — l'ordre de `bounty_wall.js`), chaque rang de leur
 * arbre en satellite : un rang = une bounty (sa condition, son compteur, sa récompense). Accomplie = allumée,
 * en cours = compteur, esprit endormi = ternie. La récompense s'écrit au-delà du nœud, le pacte est un anneau d'or.
 *
 * (2) LA NAVIGATION — zoom continu à la molette et au pincement (de la vue d'ensemble au nœud plein écran),
 * déplacement à la souris (ou au doigt), double-clic sur un nœud = recentrer et zoomer dessus, double-clic dans le
 * vide ou OVERVIEW = la vue d'ensemble ; clic sur une bounty = son détail (condition en phrase complète, 482 ③).
 * Échap ferme le détail, puis la carte. Tout mouvement est animé (une image par rafraîchissement), jamais un saut.
 *
 * ⚠ UNE SEULE SOURCE : `LLBountyWall.etat(profil)` — exactement ce que lit la page d'aujourd'hui. Rien n'est
 * recalculé ici : l'état d'un nœud (`a_toi` / `pret` / `lock`), le compteur (`n`), le sommeil (`dort`), le pacte
 * (`pacte`) et la phrase de la condition (`phrase`) sont ceux du module.
 *
 * Passe suivante (3) : remplacer la page BOUNTY WALL et l'ouvrir centrée sur l'esprit cliqué au HOME.
 */
(function () {
  'use strict';
  var BW = window.LLBountyWall;
  if (!BW) { return; }

  /* La géométrie, en unités du monde ; la vue la cadre entière à l'ouverture. */
  /* S1711 · note 539 ② (a) — Croze : « the star doit être plus grande pour donner plus de place aux achievements du
     milieu DUNGEON'S SPIRIT » : les deux anneaux du Donjon +40 % de rayon (175 → 245, 290 → 406), et les six esprits
     repoussés d'autant (+116 : 500 → 616) — la distance entre l'anneau extérieur et les branches ne bouge pas. */
  var R_ESPRIT = 616;     /* centre → esprit d'école */
  var R_SAT = 175;        /* esprit → ses bounties */
  /* centre → les bounties du Donjon : DEUX anneaux en quinconce (il en porte 29 — mesuré au premier rendu, un seul
     anneau les entassait) ; l'intérieur écrit sa récompense vers le centre, l'extérieur vers les esprits */
  var R_SAT_NEUTRE = [245, 406];
  /* S2040 - B (5), note 627 (3), maquette `docs/maquettes/bounty_wall_v3.jpg` : « autour de Spirit of the Dungeon,
     TROIS anneaux — les dents (le montant écrit DANS le cercle), DUNGEON PRO TOUR (un trait plein, or, son nom sur
     l'anneau ; toutes les primes du groupe Pro Tour y sont et nulle part ailleurs), les cosmétiques » ; 624 (c) : le
     centre SANS rayons. Le groupe Pro Tour = les compteurs du Pro Tour de `bounty_wall.js` (son bloc « Dungeon Pro
     Tour », les arbres terminés y compris) ; les dents = une récompense en dents hors Pro Tour ; le reste = cosmétiques. */
  var R_ANNEAU = { dents: 190, dpt: 310, cosm: 450 };
  /* S2040 - note 599 (3) (b) : les primes de runes (`@grade`) sont du groupe Dungeon Pro Tour */
  var COMPTEURS_DPT = ['@arbres', 'parties_dpl', 'victoires_dpl', 'rang_dpl', '@grade'];
  /* S2040 - les pins de chaque grade, lus dans `runes.json` (CLASSEUR, servi a /titre/runes.json) a l'ouverture */
  var PINS = null, RUNE = {};
  function chargeLesPins() {
    if (PINS !== null) { return; }
    PINS = {};
    fetch('/titre/runes.json').then(function (r) { return r.json(); }).then(function (t) {
      (t.runes || []).forEach(function (r) { (PINS[r.grade] = PINS[r.grade] || []).push(r.id); RUNE[r.id] = r; });
      demande();
    }).catch(function () { /* sans table : le cercle garde son compteur */ });
  }
  function anneauDe(g) {
    if (COMPTEURS_DPT.indexOf(g.c) >= 0) { return 'dpt'; }
    var n0 = g.noeuds[0];
    return n0 && n0.t ? 'dents' : 'cosm';
  }
  var ARC = 200;          /* l'éventail des bounties autour d'un esprit, en degrés, tourné vers l'extérieur */
  var M_ESPRIT = 62, M_NEUTRE = 78, M_SAT = 25;
  /* S1675 · note 498 ② (c) — « il faut mettre sur fond sombre » : le parchemin devient une nuit d'encre, et
     l'ENCRE devient l'os (le trait et le texte clairs sur le fond sombre). */
  var ENCRE = '#e9dcbd', ENCRE_PALE = 'rgba(233,220,189,.32)', OR = '#d9a441';
  var FOND_NOEUD = '#231b14', TEXTE_DOUX = '#b9a684', PANNEAU = 'rgba(22,17,12,.96)';

  var images = {};
  function charge(src) {
    if (images[src]) { return images[src]; }
    var im = new Image();
    im.onload = function () { demande(); };
    im.src = src;
    images[src] = im;
    return im;
  }
  function image(id) { return charge('/art/mur/pp_' + id + '.webp'); }

  /* S1675 · note 498 ② (a) — l'image de CE QU'ON DÉBLOQUE, les chemins de la page du mur (`ecran_titre.html`
     `medaillon`) : le portrait du perso, la vitrine de la peau de dés, le curseur, le dos. Des dents, un accès ou
     l'Epic n'ont pas d'image : `null` (le nœud écrit alors sa récompense). `grand` = l'asset en grand (ESPACE). */
  function assetDe(x, grand) {
    if (!x) { return null; }
    if (x.p) { return grand ? '/art/personnages/grand/' + x.p + '.webp' : '/art/personnages/all_ico_webp_CORRECTED_ALL/200px/' + x.p + '_200px.webp'; }
    if (x.u) { return '/art/curseurs/' + x.u + '.png'; }
    if (x.k) { return '/art/dos/' + x.k + '.webp'; }
    if (x.d) { return (x.d === 'bones' || x.d === 'pierre') ? '/dice/' + x.d + '/d20_face_20.webp' : '/dice/' + x.d + '/vitrine.webp'; }
    return null;
  }

  function angleDe(pointe) { return (-90 + 60 * pointe) * Math.PI / 180; }
  function court(n) {
    n = Number(n || 0);
    if (n >= 10000) { return Math.round(n / 1000) + 'k'; }
    if (n >= 1000) { return (Math.round(n / 100) / 10) + 'k'; }
    return String(n);
  }

  /* L'état d'une bounty, lu sur le module : accomplie (tous ses nœuds sont à toi), verrouillée (l'esprit dort),
     sinon en cours (son compteur contre le seuil du prochain nœud). */
  function etatDeLaBounty(g, dort) {
    var finie = g.noeuds.every(function (x) { return x.s === 'a_toi'; });
    if (finie) { return 'allumee'; }
    if (dort) { return 'ternie'; }
    /* S1672 · 490 (3) — le seuil est atteint mais la récompense n'est pas prise (`pret` du module) : elle se
       réclame sur la page (pacte, achat, dents) — la fiche y mène */
    /* (`suivant` du module = le premier nœud VERROUILLÉ : un nœud prêt n'y est jamais — mesuré, « 23/23 » s'écrivait) */
    if (g.noeuds.some(function (x) { return x.s === 'pret'; })) { return 'prete'; }
    return 'en_cours';
  }

  /* Le plan : chaque nœud avec sa place dans le monde. Rebâti à chaque ouverture (le profil a pu changer). */
  function plan() {
    var profil = window.LLProfil ? window.LLProfil.lis() : {};
    var ofs = (profil && profil.mur && Array.isArray(profil.mur.offertes)) ? profil.mur.offertes : [];
    var troncs = BW.etat(profil, ofs);
    var pacte = BW.pacte(profil);
    var liste = [];
    troncs.forEach(function (t) {
      var neutre = t.pointe === null;
      var a = neutre ? -Math.PI / 2 : angleDe(t.pointe);
      var x = neutre ? 0 : Math.cos(a) * R_ESPRIT;
      var y = neutre ? 0 : Math.sin(a) * R_ESPRIT;
      var dort = BW.dort(profil, t.id);
      var k = t.rangs.length;
      /* S2040 - B (5) : au Donjon, chaque bounty prend sa place sur SON anneau (rang dans l'anneau, compte de l'anneau) */
      var anneaux = {}, places = t.rangs.map(function (g) {
        if (!neutre) { return null; }
        var an = anneauDe(g);
        anneaux[an] = (anneaux[an] || 0) + 1;
        return { an: an, i: anneaux[an] - 1 };
      });
      var sats = t.rangs.map(function (g, i) {
        var b, r, dedans = false, pl = places[i];
        if (neutre) {
          /* le haut de chaque anneau reste libre : son nom s'y écrit */
          b = -Math.PI / 2 + (pl.i + 0.5) * (2 * Math.PI / anneaux[pl.an]);
          r = R_ANNEAU[pl.an];
        } else {
          var ouverture = ARC * Math.PI / 180;
          b = a + (k === 1 ? 0 : -ouverture / 2 + ouverture * i / (k - 1));
          r = R_SAT;
        }
        /* la bounty montrée : le premier nœud qui n'est pas encore à toi (prêt ou verrouillé), sinon le dernier */
        var prochain = g.noeuds.filter(function (x) { return x.s !== 'a_toi'; })[0] || g.noeuds[g.noeuds.length - 1];
        return {
          g: g, x: x + Math.cos(b) * r, y: y + Math.sin(b) * r, angle: dedans ? b + Math.PI : b, neutre: neutre,
          anneau: pl ? pl.an : null,
          etat: etatDeLaBounty(g, dort), nom: prochain.nom, seuil: prochain.a, noeud: prochain,
          condition: BW.phrase(g, prochain.a), record: BW.record ? BW.record(g) : null
        };
      });
      liste.push({ t: t, x: x, y: y, a: a, neutre: neutre, dort: dort, pacte: pacte === t.id, sats: sats });
    });
    return liste;
  }

  var couche = null, toile = null, ctx = null, esprits = [], fiche = null;

  /* ── LA VUE : écran = monde × k + (ox, oy). `vue` est ce qui est peint, `cible` ce vers quoi elle glisse. ── */
  var vue = null, cible = null, image_en_cours = 0;
  function ensemble() {
    var w = toile.clientWidth, h = toile.clientHeight;
    var rayon = R_ESPRIT + R_SAT + M_SAT + 120;
    var k = Math.min(w, h) / (2 * rayon);
    return { k: k, ox: w / 2, oy: h / 2 + 18 * k };
  }
  function bornes() {
    var e = ensemble();
    var w = toile.clientWidth, h = toile.clientHeight;
    /* du recul sous la vue d'ensemble jusqu'au nœud qui remplit l'écran */
    return { min: e.k * 0.6, max: Math.min(w, h) / (2 * M_SAT * 1.25) };
  }
  function borne(k) { var b = bornes(); return Math.max(b.min, Math.min(b.max, k)); }
  function versMonde(sx, sy) { return { x: (sx - vue.ox) / vue.k, y: (sy - vue.oy) / vue.k }; }
  /* zoomer autour d'un point de l'écran : le point du monde sous le curseur reste sous le curseur */
  function zoomAutour(base, facteur, sx, sy) {
    var k = borne(base.k * facteur);
    var mx = (sx - base.ox) / base.k, my = (sy - base.oy) / base.k;
    return { k: k, ox: sx - mx * k, oy: sy - my * k };
  }
  function centreSur(x, y, k) {
    k = borne(k);
    return { k: k, ox: toile.clientWidth / 2 - x * k, oy: toile.clientHeight / 2 - y * k };
  }
  /* le glissé : 22 % du chemin restant par image — rapide, fluide, sans jamais dépasser */
  function anime() {
    image_en_cours = 0;
    if (!toile) { return; }
    /* S2040 : une image arrivée APRÈS la première peinture (`charge` → `demande`) n'était jamais peinte quand la vue
       est immobile — les médaillons des esprits restaient vides, les pins aussi. Immobile = on repeint, sans glisser. */
    if (cible === null) { dessine(); return; }
    var t = 0.22;
    var lk = Math.log(vue.k), ck = Math.log(cible.k);
    var k = Math.exp(lk + (ck - lk) * t);
    /* l'origine suit le zoom de façon à garder fixe le point que la cible garde fixe */
    var ox = vue.ox + (cible.ox - vue.ox) * t, oy = vue.oy + (cible.oy - vue.oy) * t;
    vue = { k: k, ox: ox, oy: oy };
    if (Math.abs(ck - Math.log(vue.k)) < 0.002 && Math.abs(cible.ox - vue.ox) < 0.5 && Math.abs(cible.oy - vue.oy) < 0.5) {
      vue = cible; cible = null;
    }
    dessine();
    if (cible !== null) { demande(); }
  }
  function demande() { if (toile && image_en_cours === 0) { image_en_cours = window.requestAnimationFrame(anime); } }
  function vaVers(v) { cible = v; demande(); }

  function medaillon(x, y, r, id, teinte, etat) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.closePath();
    ctx.fillStyle = FOND_NOEUD; ctx.fill();
    var im = image(id);
    if (im.complete && im.naturalWidth > 0) {
      ctx.save(); ctx.clip();
      if (etat === 'ternie') { ctx.filter = 'grayscale(1) sepia(.5) brightness(.85)'; ctx.globalAlpha = .55; }
      ctx.drawImage(im, x - r, y - r, 2 * r, 2 * r);
      ctx.restore();
    }
    ctx.lineWidth = r * 0.09; ctx.strokeStyle = etat === 'ternie' ? ENCRE_PALE : teinte; ctx.stroke();
    ctx.lineWidth = r * 0.03; ctx.strokeStyle = ENCRE; ctx.stroke();
    ctx.restore();
  }

  function texte(s, x, y, taille, couleur, graisse) {
    ctx.font = (graisse || 700) + ' ' + taille + 'px "Big Shoulders Display","Alegreya",serif';
    ctx.fillStyle = couleur; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  /* une phrase sur deux lignes au plus, coupée aux mots, centrée */
  function phrase(s, x, y, taille, couleur, largeur) {
    ctx.font = '600 ' + taille + 'px "Alegreya",serif';
    ctx.fillStyle = couleur; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var mots = String(s).split(' '), lignes = [], l = '';
    mots.forEach(function (m) {
      var essai = l === '' ? m : l + ' ' + m;
      if (ctx.measureText(essai).width > largeur && l !== '') { lignes.push(l); l = m; } else { l = essai; }
    });
    if (l !== '') { lignes.push(l); }
    lignes.slice(0, 3).forEach(function (li, i) { ctx.fillText(li, x, y + i * taille * 1.15); });
  }

  function dessine() {
    if (!toile) { return; }
    var dpr = window.devicePixelRatio || 1;
    var w = toile.clientWidth, h = toile.clientHeight;
    if (toile.width !== Math.round(w * dpr) || toile.height !== Math.round(h * dpr)) {
      toile.width = Math.round(w * dpr); toile.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* le parchemin */
    var fond = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
    fond.addColorStop(0, '#2a2018'); fond.addColorStop(0.6, '#15100b'); fond.addColorStop(1, '#060403');
    ctx.fillStyle = fond; ctx.fillRect(0, 0, w, h);

    ctx.translate(vue.ox, vue.oy); ctx.scale(vue.k, vue.k);
    /* au-delà de ce zoom, la condition de chaque bounty s'écrit sous sa récompense (lisible : ≥ ~11 px à l'écran) */
    var conditions = vue.k * 7 >= 11;

    /* S2040 - B (5), maquettes v2 et v3 (624 (b)) : l'hexagramme est RETIRÉ — aucun trait entre les esprits ni
       vers le centre ; ses deux triangles traversaient les trois anneaux du Donjon. */
    /* les liens : centre → esprit, esprit → ses bounties ; ils s'ALLUMENT (couleur de l'esprit) quand l'esprit est
       éveillé, restent en pointillé d'encre pâle quand il dort */
    esprits.forEach(function (e) {
      /* S2040 - B (5), 624 (b) (c) : AUCUN trait entre le centre et les esprits, et le Donjon sans rayons — ses
         bounties sont posées sur trois anneaux (627 (3)) : DENTS (pointillé), DUNGEON PRO TOUR (plein, or, son nom
         sur l'anneau), COSMETICS (pointillé). */
      if (e.neutre) {
        [['dents', 'TEETH'], ['dpt', 'DUNGEON PRO TOUR'], ['cosm', 'COSMETICS']].forEach(function (an) {
          var r = R_ANNEAU[an[0]], dpt = an[0] === 'dpt';
          ctx.setLineDash(dpt ? [] : [3, 9]);
          ctx.lineWidth = dpt ? 4 : 1.6; ctx.strokeStyle = dpt ? OR : ENCRE_PALE;
          ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 2 * Math.PI); ctx.stroke();
          ctx.setLineDash([]);
          /* le nom, posé SUR l'anneau : en haut (dents, Pro Tour), en bas (cosmétiques) */
          var ny = dpt || an[0] === 'dents' ? e.y - r : e.y + r;
          var taille = dpt ? 17 : 12;
          ctx.font = '900 ' + taille + 'px "Big Shoulders Display","Alegreya",serif';
          var lp = ctx.measureText(an[1]).width + (dpt ? 26 : 14);
          ctx.fillStyle = '#15100b';
          ctx.fillRect(e.x - lp / 2, ny - taille * 0.85, lp, taille * 1.7);
          if (dpt) { ctx.lineWidth = 2; ctx.strokeStyle = OR; ctx.strokeRect(e.x - lp / 2, ny - taille * 0.85, lp, taille * 1.7); }
          texte(an[1], e.x, ny + 1, taille, dpt ? OR : TEXTE_DOUX, 900);
        });
        return;
      }
      e.sats.forEach(function (s) {
        ctx.setLineDash(s.etat === 'ternie' ? [6, 8] : []);
        ctx.lineWidth = s.etat === 'allumee' ? 3 : 1.6;
        ctx.strokeStyle = s.etat === 'ternie' ? ENCRE_PALE : (e.neutre ? ENCRE : e.t.teinte);
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(s.x, s.y); ctx.stroke();
      });
    });
    ctx.setLineDash([]);

    /* les bounties : nœud + compteur dedans, récompense (puis condition, de près) au-delà */
    esprits.forEach(function (e) {
      e.sats.forEach(function (s) {
        var choisie = fiche !== null && fiche.s === s;
        ctx.save();
        if (s.etat === 'allumee' || choisie) { ctx.shadowColor = choisie ? OR : e.t.teinte; ctx.shadowBlur = 22; }
        ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT, 0, 2 * Math.PI);
        ctx.fillStyle = s.etat === 'allumee' ? e.t.teinte : s.etat === 'ternie' ? 'rgba(120,104,80,.35)' : FOND_NOEUD;
        ctx.fill();
        ctx.restore();
        /* 498 ② (a) — l'image de la récompense DANS le cercle (ternie si l'esprit dort, à peine voilée en cours) */
        var src = assetDe(s.noeud, false);
        var im = src === null ? null : charge(src);
        var aImage = im !== null && im.complete && im.naturalWidth > 0;
        if (aImage) {
          ctx.save();
          ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT - 1.5, 0, 2 * Math.PI); ctx.clip();
          if (s.etat === 'ternie') { ctx.filter = 'grayscale(1) brightness(.6)'; ctx.globalAlpha = .6; }
          else if (s.etat === 'en_cours') { ctx.globalAlpha = .85; }
          var cote = 2 * (M_SAT - 1.5);
          var rap = im.naturalWidth / im.naturalHeight;
          /* un curseur ou un dé : contenu entier ; un portrait ou un dos : couvre le cercle */
          var couvre = !!(s.noeud.p || s.noeud.k);
          var lw = couvre ? (rap >= 1 ? cote * rap : cote) : (rap >= 1 ? cote : cote * rap);
          var lh = couvre ? (rap >= 1 ? cote : cote / rap) : (rap >= 1 ? cote / rap : cote);
          if (!couvre) { lw *= 0.86; lh *= 0.86; }
          ctx.drawImage(im, s.x - lw / 2, s.y - lh / 2, lw, lh);
          ctx.restore();
        }
        /* S2040 - note 599 (3) (b) : « chaque cercle montre les pins qu'il ouvre » — en couronne dans le cercle,
           assombris tant que le grade n'est pas atteint */
        var pins = s.noeud.r && PINS !== null ? (PINS[s.noeud.r] || []) : [];
        if (pins.length > 0) {
          ctx.save();
          ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT - 1.5, 0, 2 * Math.PI); ctx.clip();
          if (s.etat !== 'allumee') { ctx.filter = 'grayscale(1) brightness(.55)'; }
          var np = pins.length, tp = np === 1 ? 2 * (M_SAT - 4) : np <= 3 ? 22 : 18, rp = np === 1 ? 0 : M_SAT - tp / 2 - 3;
          pins.forEach(function (id, j) {
            var pim = charge('/art/runes/64/' + id + '.png');
            if (!(pim.complete && pim.naturalWidth > 0)) { return; }
            var ap = -Math.PI / 2 + j * 2 * Math.PI / np;
            ctx.drawImage(pim, s.x + Math.cos(ap) * rp - tp / 2, s.y + Math.sin(ap) * rp - tp / 2, tp, tp);
          });
          ctx.restore();
          aImage = true;
        }
        ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT, 0, 2 * Math.PI);
        ctx.lineWidth = choisie ? 4 : 2.2; ctx.strokeStyle = choisie ? OR : s.etat === 'ternie' ? ENCRE_PALE : (s.etat === 'allumee' ? e.t.teinte : ENCRE); ctx.stroke();
        /* l'état en surimpression : avec une image, une pastille au bas du cercle ; sans image, au centre */
        var py = aImage ? s.y + M_SAT - 2 : s.y;
        function pastille(txt, taille, couleur) {
          if (aImage) {
            ctx.font = '800 ' + taille + 'px "Big Shoulders Display","Alegreya",serif';
            var lp = ctx.measureText(txt).width + 8;
            ctx.fillStyle = 'rgba(10,7,5,.88)';
            ctx.beginPath(); ctx.rect(s.x - lp / 2, py - taille * 0.65, lp, taille * 1.3); ctx.fill();
          }
          texte(txt, s.x, py, taille, couleur, 800);
        }
        if (s.anneau === 'dents') {
          /* S2040 - 627 (3) : sur l'anneau des dents, le MONTANT s'écrit DANS le cercle ; prête = l'anneau d'or plein,
             en cours = son arc, prise = la coche */
          var partD = s.etat === 'prete' ? 1 : Math.max(0, Math.min(1, s.g.n / Math.max(1, s.seuil)));
          if ((s.etat === 'en_cours' || s.etat === 'prete') && partD > 0) {
            ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT + 5, -Math.PI / 2, -Math.PI / 2 + partD * 2 * Math.PI);
            ctx.lineWidth = 5; ctx.strokeStyle = OR; ctx.stroke();
          }
          texte(court(s.noeud.t), s.x, s.y + 1, 15, s.etat === 'allumee' ? '#fff8e6' : s.etat === 'prete' ? OR : s.etat === 'ternie' ? ENCRE_PALE : ENCRE, 900);
          if (s.etat === 'allumee') { texte('✓', s.x + M_SAT * 0.75, s.y - M_SAT * 0.75, 13, '#fff8e6', 900); }
        } else if (s.etat === 'prete') {
          ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT + 5, 0, 2 * Math.PI);
          ctx.lineWidth = 5; ctx.strokeStyle = OR; ctx.stroke();
          /* S2043 · B (5), maquette v3 : « gold = ready » — le cercle plein d'or, CLAIM dedans (il recouvre l'image) */
          ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT, 0, 2 * Math.PI);
          ctx.fillStyle = OR; ctx.fill();
          texte('CLAIM', s.x, s.y + 1, 11, '#1a1209', 900);
        } else if (s.etat === 'en_cours') {
          var part = Math.max(0, Math.min(1, s.g.n / Math.max(1, s.seuil)));
          if (part > 0) {
            ctx.beginPath(); ctx.arc(s.x, s.y, M_SAT + 5, -Math.PI / 2, -Math.PI / 2 + part * 2 * Math.PI);
            ctx.lineWidth = 5; ctx.strokeStyle = e.neutre ? OR : e.t.teinte; ctx.stroke();
          }
          pastille(court(s.g.n) + '/' + court(s.seuil), aImage ? 11 : 13, ENCRE);
        } else if (s.etat === 'allumee') {
          if (aImage) { pastille('✓', 13, '#fff8e6'); } else { texte('✓', s.x, s.y + 1, 24, '#fff8e6', 900); }
        } else {
          if (aImage) { pastille('🔒', 10, TEXTE_DOUX); } else { texte('🔒', s.x, s.y + 1, 16, ENCRE_PALE, 400); }
        }
        var ux = Math.cos(s.angle), uy = Math.sin(s.angle);
        /* S2054 · B (5), maquette v3 (« 135 : oui ») : « small circle behind a character = his signature dice ».
           Un petit cercle au-delà du portrait, la vitrine du set dedans (lue par `LLSignatureDes`, page du HOME),
           et une seconde ligne sous le nom : « Green dice · 7 / 25 wins » · « unlock him first » · « yours ». */
        var sig = s.noeud.p && typeof window.LLSignatureDes === 'function' ? window.LLSignatureDes(s.noeud.p) : null;
        var R_SIG = 13, decal = 0;
        if (sig !== null) {
          var cx = s.x + ux * (M_SAT + R_SIG + 6), cy = s.y + uy * (M_SAT + R_SIG + 6);
          var sienne = sig.possede || sig.n >= sig.seuil;
          ctx.beginPath(); ctx.arc(cx, cy, R_SIG, 0, 2 * Math.PI);
          ctx.fillStyle = FOND_NOEUD; ctx.fill();
          var vim = charge('/dice/' + sig.d + '/vitrine.webp');
          if (vim.complete && vim.naturalWidth > 0) {
            ctx.save();
            ctx.beginPath(); ctx.arc(cx, cy, R_SIG - 1, 0, 2 * Math.PI); ctx.clip();
            if (!sienne) { ctx.globalAlpha = .55; }
            var vr = vim.naturalWidth / vim.naturalHeight, vc = 2 * (R_SIG - 1) * 0.9;
            var vw = vr >= 1 ? vc : vc * vr, vh = vr >= 1 ? vc / vr : vc;
            ctx.drawImage(vim, cx - vw / 2, cy - vh / 2, vw, vh);
            ctx.restore();
          }
          ctx.beginPath(); ctx.arc(cx, cy, R_SIG, 0, 2 * Math.PI);
          ctx.lineWidth = 1.6; ctx.strokeStyle = sienne ? OR : (s.etat === 'ternie' ? ENCRE_PALE : ENCRE); ctx.stroke();
          decal = 2 * R_SIG + 6;
        }
        var lx = s.x + ux * (M_SAT + 34 + decal), ly = s.y + uy * (M_SAT + 26 + decal);
        var ligneSig = null;
        if (sig !== null) {
          ligneSig = sig.nom + ' · ' + (sig.possede ? 'yours' : s.noeud.s !== 'a_toi' ? 'unlock first'
            : Math.min(sig.n, sig.seuil) + ' / ' + sig.seuil + ' wins');
          /* S2060 : la ligne est centrée, et plus large que le nom — à l'horizontale elle mordait sur le cercle
             (capture s2060, « 7 / 25 wins » sous le cercle de The Green) : on l'écarte de sa demi-largeur. */
          ctx.font = '600 10px "Big Shoulders Display","Alegreya",serif';
          var demi = ctx.measureText(ligneSig).width / 2;
          lx += ux * Math.max(0, demi - 18);
        }
        var pale = s.etat === 'ternie' ? ENCRE_PALE : s.etat === 'prete' ? OR : ENCRE;
        /* S2040 : une bounty de dents porte son montant dedans — pas de libellé « N teeth » au-delà */
        if (s.anneau !== 'dents') { texte(s.nom, lx, ly, s.neutre ? 12 : 14, pale, 700); }
        var ySous = 11;
        if (sig !== null) {
          texte(ligneSig, lx, ly + 14, 10, sig.n >= sig.seuil && !sig.possede ? OR : TEXTE_DOUX, 600);
          ySous = 25;
        }
        if (conditions) {
          /* la condition sous la récompense, dans le sens de lecture (toujours en dessous à l'écran) */
          phrase(s.condition, lx, ly + ySous, 7, s.etat === 'ternie' ? ENCRE_PALE : TEXTE_DOUX, 64);
        }
      });
    });

    /* les esprits par-dessus leurs liens */
    esprits.forEach(function (e) {
      var r = e.neutre ? M_NEUTRE : M_ESPRIT;
      if (e.pacte) {
        ctx.beginPath(); ctx.arc(e.x, e.y, r + 14, 0, 2 * Math.PI);
        ctx.lineWidth = 6; ctx.strokeStyle = OR; ctx.stroke();
      }
      medaillon(e.x, e.y, r, e.t.id, e.t.teinte, e.dort ? 'ternie' : 'eveille');
      /* S2042 · B (5), maquette v3 : « the number beside a spirit is the total » — un jeton d'or ×N en haut à
         droite du médaillon dès que la branche multiplie (pacte + essences, `BW.multiplicateur`, rien recalculé
         ici). Il remplace le libellé « PACT ×3 » (LE MINIMUM : le total à UN endroit ; l'anneau d'or dit le pacte). */
      var mult = e.neutre ? 1 : BW.multiplicateur(window.LLProfil ? window.LLProfil.lis() : {}, e.t.id);
      if (mult > 1) {
        var jx = e.x + r * 0.95, jy = e.y - r * 0.95, jl = 44, jh = 34;
        ctx.fillStyle = '#1a1410'; ctx.fillRect(jx - jl / 2, jy - jh / 2, jl, jh);
        ctx.lineWidth = 2; ctx.strokeStyle = OR; ctx.strokeRect(jx - jl / 2, jy - jh / 2, jl, jh);
        texte(BW.affiche(mult), jx, jy + 1, 20, OR, 900);
      }
      texte(e.neutre ? 'SPIRIT OF THE DUNGEON' : e.t.t.toUpperCase(), e.x, e.y + r + 22, e.neutre ? 22 : 20,
        e.dort ? ENCRE_PALE : ENCRE, 900);
      if (e.dort) { texte('sleeping', e.x, e.y + r + 44, 14, ENCRE_PALE, 600); }
    });
  }

  /* ── LE TOUCHER : ce qu'il y a sous un point de l'écran ── */
  function sous(sx, sy) {
    var m = versMonde(sx, sy);
    var mieux = null, d0 = Infinity;
    esprits.forEach(function (e) {
      var r = e.neutre ? M_NEUTRE : M_ESPRIT;
      var d = Math.hypot(m.x - e.x, m.y - e.y);
      if (d <= r && d < d0) { mieux = { e: e, s: null }; d0 = d; }
      e.sats.forEach(function (s) {
        var ds = Math.hypot(m.x - s.x, m.y - s.y);
        /* une marge de 8 px à l'écran : un petit nœud vu de loin reste attrapable */
        if (ds <= M_SAT + 8 / vue.k && ds < d0) { mieux = { e: e, s: s }; d0 = ds; }
      });
    });
    return mieux;
  }

  /* ── LE DÉTAIL D'UNE BOUNTY (482 ③ : la condition en phrase complète) ── */
  var panneau = null;
  function montreLaFiche(e, s) {
    fiche = { e: e, s: s };
    if (panneau === null) {
      panneau = document.createElement('div');
      panneau.style.cssText = 'position:absolute;right:18px;bottom:18px;width:min(360px,calc(100% - 36px));box-sizing:border-box;' +
        'padding:14px 16px 16px;background:' + PANNEAU + ';border:2px solid ' + ENCRE_PALE + ';border-radius:6px;' +
        'box-shadow:0 8px 28px rgba(0,0,0,.6);color:' + ENCRE + ';font:600 16px/1.3 "Alegreya",serif';
      couche.appendChild(panneau);
    }
    var etat = s.etat === 'allumee' ? 'DONE' : s.etat === 'ternie' ? 'LOCKED — the spirit sleeps'
      : s.etat === 'prete' ? 'READY TO CLAIM' : 'IN PROGRESS';
    var rec = s.record ? ' (' + s.record + ')' : '';
    panneau.innerHTML = '';
    function ligne(txt, css) { var d = document.createElement('div'); d.textContent = txt; d.style.cssText = css; panneau.appendChild(d); return d; }
    ligne((e.neutre ? 'SPIRIT OF THE DUNGEON' : e.t.t.toUpperCase()) + ' · ' + etat,
      'font:900 13px/1 "Big Shoulders Display",sans-serif;letter-spacing:.12em;color:' + (e.neutre ? OR : e.t.teinte) + ';margin-bottom:6px');
    ligne(s.nom, 'font:900 24px/1.05 "Big Shoulders Display",sans-serif;letter-spacing:.04em;margin-bottom:8px');
    ligne(s.condition + '.', 'font:600 17px/1.3 "Alegreya",serif;margin-bottom:8px');
    ligne('Progress: ' + Number(s.g.n || 0).toLocaleString('en-US') + ' / ' + Number(s.seuil || 0).toLocaleString('en-US') + rec,
      'font:700 15px/1.2 "Alegreya",serif;color:' + TEXTE_DOUX);
    var x = document.createElement('button');
    x.type = 'button'; x.textContent = '✕'; x.title = 'Close (Esc)';
    x.style.cssText = 'position:absolute;right:8px;top:6px;cursor:pointer;border:0;background:none;font:900 18px/1 sans-serif;color:' + ENCRE;
    x.addEventListener('click', fermeLaFiche);
    panneau.appendChild(x);
    /* S1841 - note 623 (1) : « le claim it on the wall ... renvoie vers une autre fenêtre obsolète » — le bouton
       appelait `options.page`, qui FERME l'étoile et ouvre l'ancienne page de branche. On prend la récompense SUR
       le mur : les nœuds prêts de cette bounty passent par la même porte que la page (`window.LLMurAchete`). */
    /* S2040 - 599 (3) (b) : « la prime du 3 offre une rune du grade 3 au choix ». Prête, son détail montre les
       runes de ce grade ; un clic en PREND une : `runes_owned` du profil (le serveur la lit au `PUT /profile`,
       RUNES §A.3) et `mur.rune_offerte`. Elle ne passe jamais par l'achat (`LLMurAchete`) : elle n'a pas de prix. */
    var offerte = s.etat === 'prete' ? s.g.noeuds.filter(function (x) { return x.s === 'pret' && x.o; })[0] : null;
    if (offerte && PINS !== null) {
      ligne('CHOOSE YOUR FREE RUNE', 'font:900 15px/1 "Big Shoulders Display",sans-serif;letter-spacing:.12em;color:' + OR + ';margin:10px 0 6px');
      (PINS[offerte.r] || []).forEach(function (id) {
        var info = RUNE[id] || { name: id, text: '' };
        var b = document.createElement('button');
        b.type = 'button'; b.dataset.rune = id;
        b.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;margin:4px 0;padding:6px 8px;cursor:pointer;text-align:left;' +
          'background:#231b14;border:1px solid ' + ENCRE_PALE + ';border-radius:4px;color:' + ENCRE + ';font:600 14px/1.25 "Alegreya",serif';
        b.innerHTML = '<img alt="" src="/art/runes/64/' + id + '.png" style="width:40px;height:40px;flex:0 0 auto">' +
          '<span><b style="font:900 15px/1 \'Big Shoulders Display\',sans-serif;letter-spacing:.04em">' + info.name + '</b><br>' + info.text + '</span>';
        b.addEventListener('click', function () {
          window.LLProfil.modifie(function (p) {
            if (!Array.isArray(p.runes_owned)) { p.runes_owned = []; }
            if (p.runes_owned.indexOf(id) < 0) { p.runes_owned.push(id); }
            if (typeof p.mur !== 'object' || p.mur === null) { p.mur = {}; }
            p.mur.rune_offerte = id;
          });
          esprits = plan(); fermeLaFiche(); demande(); peinsLeCoinDesPrimes();
        });
        panneau.appendChild(b);
      });
    }
    var prêtsIci = s.etat === 'prete' ? s.g.noeuds.filter(function (x) { return x.s === 'pret' && !x.r; }) : [];
    if (prêtsIci.length > 0 && typeof window.LLMurAchete === 'function') {
      var prix = 0;
      prêtsIci.forEach(function (x) { if (typeof window.LLMurPrix === 'function' && (x.p || x.d || x.u)) { prix += Number(window.LLMurPrix(x)) || 0; } });
      var va = document.createElement('button');
      va.type = 'button';
      va.textContent = prix > 0 ? 'CLAIM · ' + prix.toLocaleString('en-US') + ' TEETH ▸' : 'CLAIM ▸';   /* S2086 · 727 ⓪ (b) : la monnaie est la dent */
      va.style.cssText = 'margin-top:10px;cursor:pointer;padding:6px 12px;font:900 16px/1 "Big Shoulders Display",sans-serif;' +
        'letter-spacing:.08em;color:#1a120a;background:' + OR + ';border:2px solid ' + OR + ';border-radius:4px';
      va.addEventListener('click', function () {
        var pris = 0;
        prêtsIci.forEach(function (x) { if (window.LLMurAchete(x)) { pris += 1; } });
        if (pris > 0) { esprits = plan(); fermeLaFiche(); demande(); peinsLeCoinDesPrimes(); return; }
        va.disabled = true;
        va.textContent = prix > 0 ? 'NOT ENOUGH TEETH' : 'CANNOT CLAIM';
      });
      panneau.appendChild(va);
    }
    demande(); dessine();
  }
  function fermeLaFiche() {
    fiche = null;
    if (panneau !== null) { panneau.remove(); panneau = null; }
    if (toile) { dessine(); }
  }

  /* ── LES GESTES ── */
  var pointeurs = {}, glisse = null, pince = null, bouge = false;
  function pos(ev) { var r = toile.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function surMolette(ev) {
    ev.preventDefault();
    var p = pos(ev);
    /* la molette s'accumule dans la cible : plusieurs crans rapides = un seul glissé continu */
    var base = cible || vue;
    var d = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY;
    vaVers(zoomAutour(base, Math.exp(-d * 0.0018), p.x, p.y));
  }
  function surAppui(ev) {
    try { toile.setPointerCapture(ev.pointerId); } catch (e) { /* un pointeur déjà relâché : le glissé marche sans */ }
    pointeurs[ev.pointerId] = pos(ev);
    var ids = Object.keys(pointeurs);
    bouge = false;
    if (ids.length === 1) {
      glisse = { x: pointeurs[ids[0]].x, y: pointeurs[ids[0]].y, ox: vue.ox, oy: vue.oy };
    } else if (ids.length === 2) {
      var a = pointeurs[ids[0]], b = pointeurs[ids[1]];
      pince = { d: Math.hypot(a.x - b.x, a.y - b.y), vue: vue };
      glisse = null;
    }
  }
  function surMouvement(ev) {
    if (!(ev.pointerId in pointeurs)) { return; }
    pointeurs[ev.pointerId] = pos(ev);
    var ids = Object.keys(pointeurs);
    if (pince !== null && ids.length === 2) {
      var a = pointeurs[ids[0]], b = pointeurs[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      cible = null;
      vue = zoomAutour(pince.vue, d / Math.max(1, pince.d), (a.x + b.x) / 2, (a.y + b.y) / 2);
      bouge = true; dessine();
    } else if (glisse !== null) {
      var p = pointeurs[ids[0]];
      if (Math.hypot(p.x - glisse.x, p.y - glisse.y) > 4) { bouge = true; }
      if (bouge) {
        cible = null;
        vue = { k: vue.k, ox: glisse.ox + p.x - glisse.x, oy: glisse.oy + p.y - glisse.y };
        dessine();
      }
    }
  }
  function surRelâche(ev) {
    var p = pointeurs[ev.pointerId];
    delete pointeurs[ev.pointerId];
    if (Object.keys(pointeurs).length < 2) { pince = null; }
    if (Object.keys(pointeurs).length === 0) {
      if (!bouge && p) {
        /* un clic sans glissé : une bounty ouvre son détail, un esprit se recentre */
        var h = sous(p.x, p.y);
        if (h !== null && h.s !== null) { montreLaFiche(h.e, h.s); }
        else if (h !== null) { vaVers(centreSur(h.e.x, h.e.y, Math.max(vue.k, ensemble().k * 2.2))); }
      }
      glisse = null;
    }
  }
  function surDoubleClic(ev) {
    var p = pos(ev);
    var h = sous(p.x, p.y);
    var w = toile.clientWidth, hh = toile.clientHeight;
    if (h !== null && h.s !== null) {
      /* la bounty remplit un tiers de l'écran, récompense et condition lisibles */
      vaVers(centreSur(h.s.x, h.s.y, Math.min(w, hh) / (2 * (M_SAT + 95))));
      montreLaFiche(h.e, h.s);
    } else if (h !== null) {
      var r = (h.e.neutre ? R_ANNEAU.cosm : R_SAT) + M_SAT + 70;
      vaVers(centreSur(h.e.x, h.e.y, Math.min(w, hh) / (2 * r)));
    } else {
      vaVers(ensemble());
    }
  }

  function ferme() {
    if (!couche) { return; }
    fermeLaFiche();
    if (image_en_cours) { window.cancelAnimationFrame(image_en_cours); image_en_cours = 0; }
    couche.remove(); couche = null; toile = null; ctx = null; cible = null; coinDesPrimes = null;
    window.removeEventListener('resize', auRedimensionnement);
    document.removeEventListener('keydown', touche, true);
    document.removeEventListener('keyup', toucheRelâchée, true);
    window.removeEventListener('blur', cacheLAsset);
    loupe = null; survol = null;
  }
  /* S1675 · note 498 ② (b) — « une touche enfoncée où l'on voit l'asset » : ESPACE maintenu montre en grand, au
     centre, la récompense de la bounty SURVOLÉE (sinon celle de la fiche ouverte) ; relâché, il se referme. */
  var survol = null, loupe = null;
  function surSurvol(ev) { if (toile) { var p = pos(ev); var h = sous(p.x, p.y); survol = h !== null && h.s !== null ? h : null; } }
  function montreLAsset() {
    var h = survol || fiche;
    if (!h || !couche || loupe !== null) { return; }
    var s = h.s, src = assetDe(s.noeud, true);
    loupe = document.createElement('div');
    loupe.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'gap:14px;background:rgba(5,3,2,.82);pointer-events:none;z-index:2';
    if (src !== null) {
      var im = document.createElement('img');
      im.src = src; im.alt = s.nom;
      im.style.cssText = 'max-width:min(calc(62vw / var(--uz,1)),720px);max-height:calc(66vh / var(--uz,1));object-fit:contain;filter:drop-shadow(0 12px 40px rgba(0,0,0,.8))' +
        (s.etat === 'ternie' ? ';filter:grayscale(1) brightness(.7)' : '');
      /* le grand portrait manque : le 200 px, plutôt qu'une image cassée */
      im.addEventListener('error', function () { var p = assetDe(s.noeud, false); if (p !== null && im.src.indexOf(p) < 0) { im.src = p; } });
      loupe.appendChild(im);
    } else {
      var v = document.createElement('div');
      v.textContent = s.noeud && s.noeud.t ? court(s.noeud.t) + ' 🦷' : (s.noeud && s.noeud.x ? 'DPT' : '?');
      v.style.cssText = 'font:900 120px/1 "Big Shoulders Display",sans-serif;color:' + OR;
      loupe.appendChild(v);
    }
    var n = document.createElement('div');
    n.textContent = s.nom;
    n.style.cssText = 'font:900 32px/1 "Big Shoulders Display",sans-serif;letter-spacing:.08em;color:' + ENCRE;
    loupe.appendChild(n);
    couche.appendChild(loupe);
  }
  function cacheLAsset() { if (loupe !== null) { loupe.remove(); loupe = null; } }
  function toucheRelâchée(ev) { if (ev.key === ' ' || ev.code === 'Space') { cacheLAsset(); } }
  function touche(ev) {
    if (ev.key === ' ' || ev.code === 'Space') {
      ev.stopPropagation(); ev.preventDefault();
      if (!ev.repeat) { montreLAsset(); }
      return;
    }
    if (ev.key === 'Escape') {
      ev.stopPropagation(); ev.preventDefault();
      if (fiche !== null) { fermeLaFiche(); } else { retour(); }
    }
  }
  /* S1672 · 490 (3) — BACK et Échap : là d'où l'on vient (le HOME, quand la page l'a fourni), sinon la page */
  function retour() { if (options.retour) { options.retour(); } else { ferme(); } }
  function auRedimensionnement() { if (toile) { vue = ensemble(); cible = null; dessine(); } }

  /* S1830 · 599 ② (c) — « je réclame ce qui est prêt ». Les nœuds `pret` du module qui se PRENNENT sans or (des
     dents, l'accès DPT, un dos, un palier d'Exploration) passent par la MÊME porte que la page (`window.LLMurAchete`) ;
     ceux qui s'achètent (un personnage, un dé, un curseur) restent sur la page, et se comptent à part. */
  function prêtsDuMur(profil) {
    var prêts = [], àAcheter = 0;
    BW.etat(profil, (profil && profil.mur && Array.isArray(profil.mur.offertes)) ? profil.mur.offertes : [])
      .forEach(function (t) {
        t.rangs.forEach(function (g) {
          g.noeuds.forEach(function (x) {
            if (x.s !== 'pret' || x.r) { return; }   /* S2040 : la rune offerte se choisit dans son détail */
            if (!x.p && !x.d && !x.u && (x.t || x.x || x.k)) { prêts.push(x); } else if (!x.e) { àAcheter += 1; }
          });
        });
      });
    return { prêts: prêts, àAcheter: àAcheter };
  }
  /* S2042 · B (5), maquette v3 (627 ③) — en bas à droite : « N rewards wait on the wall, in gold. » et CLAIM ALL N.
     Absent quand rien n'attend. Le geste est celui de S1830 (la même porte que la page), repeint après. */
  var coinDesPrimes = null;
  function peinsLeCoinDesPrimes() {
    if (!couche) { return; }
    if (coinDesPrimes) { coinDesPrimes.remove(); coinDesPrimes = null; }
    if (typeof window.LLMurAchete !== 'function') { return; }
    var prêts = prêtsDuMur(window.LLProfil ? window.LLProfil.lis() : {}).prêts;
    if (prêts.length === 0) { return; }
    coinDesPrimes = document.createElement('div');
    coinDesPrimes.style.cssText = 'position:absolute;right:18px;bottom:92px;width:300px;text-align:left';
    var dit = document.createElement('div');
    dit.textContent = String(prêts.length) + (prêts.length > 1 ? ' rewards wait' : ' reward waits') + ' on the wall.';   /* S2086 · 727 ⓪ (b) : « je ne lis jamais le mot GOLD » */
    dit.style.cssText = 'font:600 16px/1.3 "Alegreya",serif;color:' + ENCRE + ';margin-bottom:8px';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'CLAIM ALL ' + String(prêts.length);
    b.title = 'Claim every reward that is ready and costs nothing.';
    b.style.cssText = 'display:block;width:100%;cursor:pointer;padding:12px 0;font:900 22px/1 "Big Shoulders Display","Arial Black",sans-serif;' +
      'letter-spacing:.12em;color:#1a120a;background:' + OR + ';border:2px solid ' + OR + ';border-radius:4px';
    b.addEventListener('click', function () {
      var pris = 0;
      prêts.forEach(function (x) { if (window.LLMurAchete(x)) { pris += 1; } });
      if (pris > 0) { esprits = plan(); demande(); }
      peinsLeCoinDesPrimes();
    });
    coinDesPrimes.appendChild(dit);
    coinDesPrimes.appendChild(b);
    couche.appendChild(coinDesPrimes);
  }

  function bouton(txt, titre, gauche, css) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = txt; b.title = titre;
    b.style.cssText = 'position:absolute;top:14px;' + (gauche ? 'left' : 'right') + ':18px;cursor:pointer;padding:6px 14px;' +
      'font:900 18px/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.1em;color:' + ENCRE + ';' +
      'background:rgba(22,17,12,.85);border:2px solid ' + ENCRE_PALE + ';border-radius:4px;' + (css || '');
    couche.appendChild(b);
    return b;
  }

  /* S1711 · note 539 ② (b) — Croze : « il faut aussi un encadré sur le côté offrande qu'on peut déplier pour voir
     toutes les offrandes possibles disponibles + pacte ». Replié par défaut ; un clic le déplie. Il LIT le module
     (`sac`, `brulent`, `pacte`, `essencesDe`, `OFFRANDES`) : rien n'est recalculé ici, rien ne s'offre ici (le geste
     reste sur la page, PACTS & OFFERINGS). */
  function poseLEncadréDesOffrandes() {
    var profil = window.LLProfil ? window.LLProfil.lis() : {};
    var boite = document.createElement('div');
    boite.id = 'mur-offrandes';
    boite.style.cssText = 'position:absolute;right:18px;top:102px;width:330px;max-height:calc(100% - 150px);overflow:auto;' +
      'background:' + PANNEAU + ';border:2px solid ' + ENCRE_PALE + ';border-radius:4px;color:' + ENCRE + ';' +
      'font:600 14px/1.3 "Alegreya",serif';
    var tete = document.createElement('button');
    tete.type = 'button';
    tete.style.cssText = 'display:block;width:100%;text-align:left;cursor:pointer;padding:6px 12px;background:none;border:none;' +
      'font:900 18px/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.1em;color:' + ENCRE;
    var corps = document.createElement('div');
    corps.style.cssText = 'display:none;padding:0 12px 10px';
    var déplié = false;
    function peinsLaTête() { tete.textContent = (déplié ? '▾ ' : '▸ ') + 'OFFERINGS'; }
    tete.title = 'Every offering you can make, and your pact';
    tete.addEventListener('click', function () { déplié = !déplié; corps.style.display = déplié ? 'block' : 'none'; peinsLaTête(); });
    peinsLaTête();
    /* S1810 · note 599 ② (c) — « sans quitter l'étoile : j'offre une essence à un esprit, je jure ou je romps mon
       pacte, je lance un charm ». Les MÊMES portes que la page (`passeLePacte`, `romps`, `offre`, `utiliseLeCharme`) :
       rien n'est recalculé ici. Un geste qui coûte des dents demande deux clics (le premier écrit le prix). La lecture
       de « ce qui multiplie » n'est PAS réécrite ici (LE MINIMUM) : elle vit près du pseudo (`#whobuff`) et sur le
       badge du médaillon au HOME. */
    function geste(txt, prix, faire, titre, éteint) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mur-geste';
      b.textContent = txt;
      b.title = titre || '';
      b.style.cssText = 'cursor:pointer;margin-left:8px;padding:1px 8px;white-space:nowrap;' +
        'font:800 12px/1.4 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.06em;color:' + ENCRE + ';' +
        'background:rgba(22,17,12,.85);border:1px solid ' + ENCRE_PALE + ';border-radius:3px';
      var dents = profil && typeof profil.dents === 'number' ? profil.dents : 0;
      if (éteint || prix > dents) {
        b.disabled = true; b.style.opacity = '.45'; b.style.cursor = 'default';
        if (!éteint) { b.title = 'Not enough teeth: ' + String(prix - dents) + ' short.'; }
        return b;
      }
      var armé = prix === 0;
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (!armé) { armé = true; b.textContent = 'confirm · ' + String(prix) + ' teeth'; return; }
        if (faire()) {
          if (typeof window.paintHUD === 'function') { try { window.paintHUD(true); } catch (e) { /* le HUD n'est pas là */ } }
          peinsLeCorps();
        }
      });
      return b;
    }
    function rangée(gauche, droite) {
      var l = document.createElement('div');
      l.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin:2px 0';
      l.appendChild(gauche);
      if (droite) { l.appendChild(droite); }
      return l;
    }
    function peinsLeCorps() {
      profil = window.LLProfil ? window.LLProfil.lis() : {};
      corps.textContent = '';
      var idPacte = BW.pacte(profil);
      /* S2042 · B (5), maquette v3 : le pacte se lit sur SON esprit (« FIRE ×6 · PACT ×3 · BREAK ») — plus de ligne
         PACT à part (LE MINIMUM). */
      /* les charms : celui qui court, puis le stock (un seul court à la fois) */
      var court = BW.chance(profil);
      var stock = BW.stockDesCharmes(profil);
      var ligneCharm = document.createElement('span');
      ligneCharm.style.cssText = 'color:' + OR;
      ligneCharm.textContent = court === null ? 'CHARM: none running'
        : 'CHARM: ' + court.nom + ' · teeth ' + BW.affiche(court.dents) + ' · essence drops ' + BW.affiche(court.essences) +
          ' · ' + String(court.restant) + (court.restant > 1 ? ' games left' : ' game left');
      corps.appendChild(rangée(ligneCharm, null));
      /* S1830 · 599 ② (c) — « je réclame ce qui est prêt ». Les nœuds `pret` du module qui se PRENNENT sans or (des
         dents, l'accès DPT, un dos, un palier d'Exploration) passent par la MÊME porte que la page
         (`window.LLMurAchete`) ; ceux qui s'achètent (un personnage, un dé, un curseur) restent sur la page, et la
         ligne les compte. */
      /* S2042 · B (5) : ce qui se réclame sans or est au coin du mur (CLAIM ALL N, la maquette v3) — ici, seulement
         ce qui s'achète sur la page (LE MINIMUM : un compte à un endroit). */
      var àAcheter = prêtsDuMur(profil).àAcheter;
      if (àAcheter > 0) {
        var lignePrêts = document.createElement('span');
        lignePrêts.style.cssText = 'color:' + OR;
        lignePrêts.textContent = 'READY: ' + String(àAcheter) + ' to buy on the page';
        corps.appendChild(rangée(lignePrêts, null));
      }
      BW.SORTES_CHANCE.forEach(function (id) {
        if (!(stock[id] > 0)) { return; }
        var nom = document.createElement('span');
        nom.textContent = BW.CHANCES[id].nom + ' ×' + String(stock[id]) + ' in stock';
        corps.appendChild(rangée(nom, geste('use', 0, function () { return BW.utiliseLeCharme(id); },
          court === null ? 'Start this charm now.' : 'One charm at a time: it starts when the running one ends.', court !== null)));
      });
      var sac = BW.sac(profil);
      BW.TRONCS.forEach(function (t) {
        var sortes = BW.essencesDe(t.id);
        if (sortes.length === 0) { return; }
        /* S2042 · B (5), maquette v3 (627 ③) — LA COLONNE PACT & OFFERINGS : par esprit, son nom et son total ×N, le
           pacte (SWEAR, ou PACT ×3 · BREAK), ses trois essences en cases « ×taille n » (un clic en brûle une), et ce qui
           brûle. Les mêmes portes qu'avant (`passeLePacte`, `romps`, `offre`) : rien n'est recalculé ici. */
        var titre = document.createElement('span');
        titre.textContent = t.t.toUpperCase() + '  ' + BW.affiche(BW.multiplicateur(profil, t.id));
        titre.style.cssText = 'font:900 18px/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.08em;color:' +
          (t.teinte || ENCRE) + (BW.dort(profil, t.id) ? ';opacity:.5' : '');
        var àDroite = null;
        if (idPacte === t.id) {
          àDroite = geste('PACT ' + BW.affiche(BW.PACTE) + ' · BREAK', BW.ROMPRE, function () { return BW.romps(); },
            'Break your pact: its path goes back to ×1.');
          àDroite.style.color = OR; àDroite.style.borderColor = OR;
        } else if (!BW.dort(profil, t.id)) {
          var prix = BW.prixDuPacte(profil, t.id);
          àDroite = geste(prix === 0 ? 'SWEAR · free' : 'SWEAR', prix, function () { return BW.passeLePacte(t.id); },
            'Swear to ' + t.t + ': this path counts ' + BW.affiche(BW.PACTE) + '.');
        }
        var tête = rangée(titre, àDroite);
        tête.style.cssText += ';margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08)';
        corps.appendChild(tête);
        var feu = BW.brulent(profil, t.id);
        var cases = document.createElement('div');
        cases.style.cssText = 'display:flex;gap:6px;margin:6px 0 2px';
        sortes.forEach(function (s) {
          var o = BW.OFFRANDES[s];
          var n = sac[s] || 0;
          var pourquoi = BW.refus(profil, t.id, s);
          var c = geste(BW.affiche(o.x) + ' ' + String(n), 0, function () { return BW.offre(t.id, s); },
            o.nom + ' — ' + (pourquoi !== null ? pourquoi : n > 0 ? 'burn one: this path earns ' + BW.affiche(o.x) + ' for ' + String(o.duree) + ' games.'
              : 'you have none — essences drop in games.'), n === 0 || pourquoi !== null);
          c.style.marginLeft = '0';
          c.style.padding = '4px 10px';
          c.style.fontSize = '14px';
          c.style.borderColor = t.teinte || ENCRE_PALE;
          cases.appendChild(c);
        });
        corps.appendChild(cases);
        if (feu.length > 0) {
          var brûle = document.createElement('div');
          brûle.style.cssText = 'font:600 13px/1.3 "Alegreya",serif;color:' + (t.teinte || OR);
          brûle.textContent = 'essence ' + BW.affiche(BW.OFFRANDES[feu[0].sorte].x) + ' burning · ' + String(feu[0].restant) +
            (feu[0].restant > 1 ? ' games left' : ' game left');
          corps.appendChild(brûle);
        }
      });
    }
    peinsLeCorps();
    boite.appendChild(tete);
    boite.appendChild(corps);
    couche.appendChild(boite);
  }

  var options = {};
  /* `ouvre(espritId, { retour, page })` — S1672 · 490 (3) : la carte EST le Bounty Wall. `espritId` = l'esprit
     cliqué au HOME (la carte part de l'étoile entière et glisse sur sa branche) ; `retour()` = BACK / Échap ;
     `page(id)` = les gestes que seule la page sait faire (pacte, offrandes, réclamer, charmes, contrats). */
  function ouvre(espritId, opts) {
    if (couche) { return; }
    options = opts || {};
    esprits = plan();
    chargeLesPins();
    couche = document.createElement('div');
    couche.id = 'mur-etoile';
    couche.setAttribute('role', 'dialog');
    couche.setAttribute('aria-label', 'Bounty Wall — the star');
    couche.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#0b0806';
    /* S2121 - note 750 (5) : les boutons et les panneaux posés sur l'étoile suivent la fenêtre (`--uz`, bugbox.js) ;
       la toile, elle, se dessine déjà à la taille de la fenêtre. */
    var ech = document.createElement('style');
    ech.textContent = '#mur-etoile>*:not(canvas){zoom:var(--uz,1)}';
    couche.appendChild(ech);
    toile = document.createElement('canvas');
    toile.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab';
    couche.appendChild(toile);
    var titre = document.createElement('div');
    titre.textContent = 'BOUNTY WALL';
    titre.style.cssText = 'position:absolute;left:0;right:0;top:14px;text-align:center;pointer-events:none;' +
      'font:900 34px/1 "Big Shoulders Display","Arial Black",sans-serif;letter-spacing:.14em;color:' + ENCRE;
    couche.appendChild(titre);
    var aide = document.createElement('div');
    aide.textContent = 'Scroll or pinch to zoom · drag to move · click a bounty to read it · double-click to focus · hold SPACE to see the reward';
    aide.style.cssText = 'position:absolute;left:18px;bottom:14px;pointer-events:none;font:600 14px/1.2 "Alegreya",serif;color:' + ENCRE_PALE;
    couche.appendChild(aide);
    bouton('⟵ BACK', 'Back (Esc)', true).addEventListener('click', retour);
    bouton('⤢ OVERVIEW', 'See the whole star (or double-click an empty spot)', false)
      .addEventListener('click', function () { vaVers(ensemble()); });
    if (options.page) {
      bouton('PACTS & OFFERINGS ▸', 'Pacts, offerings, rewards to claim and contracts — on the wall', false, 'top:58px')
        .addEventListener('click', function () { options.page(fiche !== null ? fiche.e.t.id : null); });
    }
    poseLEncadréDesOffrandes();
    peinsLeCoinDesPrimes();
    document.body.appendChild(couche);
    ctx = toile.getContext('2d');
    vue = ensemble(); cible = null;
    toile.addEventListener('wheel', surMolette, { passive: false });
    toile.addEventListener('pointerdown', surAppui);
    toile.addEventListener('pointermove', surMouvement);
    toile.addEventListener('pointerup', surRelâche);
    toile.addEventListener('pointercancel', surRelâche);
    toile.addEventListener('dblclick', surDoubleClic);
    window.addEventListener('resize', auRedimensionnement);
    document.addEventListener('keydown', touche, true);
    document.addEventListener('keyup', toucheRelâchée, true);
    window.addEventListener('blur', cacheLAsset);
    toile.addEventListener('pointermove', surSurvol);
    toile.addEventListener('pointerleave', function () { survol = null; });
    dessine();
    if (espritId) { vise(espritId); }
  }
  function vise(id) {
    var e = esprits.filter(function (x) { return x.t.id === id; })[0];
    if (!e || !toile) { return; }
    var r = (e.neutre ? R_ANNEAU.cosm : R_SAT) + M_SAT + 70;
    vaVers(centreSur(e.x, e.y, Math.min(toile.clientWidth, toile.clientHeight) / (2 * r)));
  }

  window.LLMurEtoile = {
    ouvre: ouvre, ferme: ferme, plan: plan,
    /* pour la passe (3) et les preuves : la vue courante, et viser un esprit */
    vue: function () { return vue; },
    vise: vise, ouverte: function () { return couche !== null; }
  };
})();
