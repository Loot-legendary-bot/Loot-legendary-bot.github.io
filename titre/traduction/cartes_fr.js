/*
 * cartes_fr.js — LES CARTES EN FRANÇAIS, PARTOUT OÙ UNE CARTE SE MONTRE (note 800).
 *
 * Croze, 27/12, 2 h 04 : « les tiles en FR j ai tj rien si je mets le jeu en FR ».
 * Phrase : « Je passe le jeu en français : chaque carte, chaque tuile, chaque monstre est en français, partout ; je repasse en anglais, tout revient. »
 *
 * Une carte est toujours un `<img>` dont l'adresse est `/art/cartes|tuiles|mobs|pieges|quetes|armes_de_base/<id>.webp` : ce fichier
 * regarde ces images naître et changer, demande la carte française à l'atelier (`atelier.js`, à côté du jeu) et la POSE PAR-DESSUS (`content` en CSS).
 * L'adresse, elle, ne bouge pas : les foils, les survols et tout ce qui la lit marchent comme avant. Une carte sans texte français (neuve, ou dont
 * l'anglais a changé) reste en anglais. En anglais, rien ne tourne : ni liste, ni atelier, ni regard.
 *
 *   LLCartesFR.carte(adresse)  ->  Promise<adresse à afficher>   pour qui peint une carte lui-même (un canevas, une texture)
 *   LLCartesFR.texte(anglais)  ->  la phrase française, ou null   le texte entier d'une carte, tel que la donnée le porte
 */
(function () {
  'use strict';
  var SORTE = { cartes: 'loot', tuiles: 'tile', mobs: 'mob', pieges: 'trap', quetes: 'quest', armes_de_base: 'loot' };
  var ADRESSE = /\/art\/(cartes|tuiles|mobs|pieges|quetes|armes_de_base)\/([^\/?]+)\.webp(?:\?.*)?$/;
  var ICI = '/titre/traduction/';
  var allumé = false, livre = null, atelier = null, regard = null, œil = null;
  var peintes = new Map();      // clé -> { u, im } ; `im` garde l'image décodée au chaud
  var perdues = new Set();      // l'atelier n'a pas su : l'anglaise reste
  var visibles = new Map();     // clé -> les images qu'on voit et qui l'attendent
  var file = [], enCours = null, suites = new Map();

  function français() { try { return !!(window.LLLangue && window.LLLangue.cible() === 'FR'); } catch (e) { return false; } }
  function cleDe(adresse) {
    var m = ADRESSE.exec(adresse || ''); if (m === null) return null;
    var id = m[2]; try { id = decodeURIComponent(id); } catch (e) { /* telle quelle */ }
    var c = SORTE[m[1]] + '/' + id + (m[1] === 'armes_de_base' ? '_base' : ''); return livre !== null && livre.cartes[c] ? c : null;
  }
  function ôte(im) { if (im.dataset.fr !== undefined) { delete im.dataset.fr; im.style.removeProperty('content'); } }
  function pose(im, cle) { if (im.dataset.fr === cle) return; im.dataset.fr = cle; im.style.setProperty('content', 'url("' + peintes.get(cle).u + '")'); }

  function regarde(im) {
    var cle = cleDe(im.getAttribute('src'));
    if (cle === null) { ôte(im); return; }
    if (peintes.has(cle)) { pose(im, cle); return; }
    if (im.dataset.fr !== undefined && im.dataset.fr !== cle) ôte(im);
    if (!perdues.has(cle)) œil.observe(im);
  }
  function vu(l) {
    l.forEach(function (x) {
      var im = x.target, cle = cleDe(im.getAttribute('src'));
      visibles.forEach(function (s, c) { if (c !== cle || !x.isIntersecting) s.delete(im); });
      if (cle === null || peintes.has(cle)) { œil.unobserve(im); if (cle !== null) pose(im, cle); return; }
      if (!x.isIntersecting) return;
      if (!visibles.has(cle)) visibles.set(cle, new Set());
      visibles.get(cle).add(im); demande(cle, im.getAttribute('src'), false);
    });
  }
  /* La dernière demandée passe la première : c'est celle que je regarde. */
  function demande(cle, url, deCôté) {
    if (peintes.has(cle) || perdues.has(cle) || (enCours !== null && enCours.cle === cle)) return;
    file = file.filter(function (d) { return d.cle !== cle; }); file.push({ cle: cle, url: url, deCôté: deCôté }); suivante();
  }
  function suivante() {
    if (enCours !== null || !allumé) return;
    var d = null;
    while (file.length > 0 && d === null) { d = file.pop(); var s = visibles.get(d.cle); if (!d.deCôté && (s === undefined || s.size === 0)) d = null; }
    if (d === null) return;
    enCours = d; atelier.postMessage({ cle: d.cle, url: new URL(d.url, location.href).href, sorte: d.cle.split('/')[0], entrees: livre.cartes[d.cle], version: livre.version });
  }
  function reçois(ev) {
    var m = ev.data; enCours = null; suivante();
    if (!m.blob) { perdues.add(m.cle); fini(m.cle); return; }
    var u = URL.createObjectURL(m.blob), im = new Image(); im.src = u;
    var pousse = function () {
      peintes.set(m.cle, { u: u, im: im }); visibles.delete(m.cle); fini(m.cle);
      if (allumé) Array.prototype.forEach.call(document.images, function (i) { if (cleDe(i.getAttribute('src')) === m.cle) { œil.unobserve(i); pose(i, m.cle); } });
    };
    im.decode().then(pousse, pousse);
  }
  function fini(cle) { (suites.get(cle) || []).forEach(function (f) { f(); }); suites.delete(cle); }

  function allume() {
    if (allumé) return; allumé = true;
    (livre !== null ? Promise.resolve(livre) : fetch(ICI + 'fr_cartes.gen.json').then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })).then(function (l) {
      if (livre === null && window.LLLangue && window.LLLangue.ajoute) window.LLLangue.ajoute(l.textes);
      livre = l; if (!allumé) return;
      if (atelier === null) { atelier = new Worker(ICI + 'atelier.js'); atelier.onmessage = reçois; atelier.onerror = function () { enCours = null; }; }
      œil = new IntersectionObserver(vu, { rootMargin: '240px' });
      regard = new MutationObserver(function (lot) {
        lot.forEach(function (m) {
          if (m.type === 'attributes') { if (m.target.nodeName === 'IMG') regarde(m.target); return; }
          Array.prototype.forEach.call(m.addedNodes, function (n) {
            if (n.nodeType !== 1) return;
            if (n.nodeName === 'IMG') regarde(n); else Array.prototype.forEach.call(n.getElementsByTagName('img'), regarde);
          });
        });
      });
      /* `data-fr` aussi : le jeu regreffe ses rendus et retire les attributs qu'il n'a pas écrits ; on la repose avant l'image suivante. */
      regard.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'data-fr'] });
      Array.prototype.forEach.call(document.images, regarde);
      window.dispatchEvent(new Event('ll-cartes-fr'));   /* les phrases sont là : le jeu se redessine */
    }).catch(function () { allumé = false; });
  }
  function éteins() {
    if (!allumé) return; allumé = false; file = []; visibles.clear();
    if (regard !== null) { regard.disconnect(); œil.disconnect(); regard = null; œil = null; }
    Array.prototype.forEach.call(document.images, ôte);
  }
  function règle() { if (français()) allume(); else éteins(); }

  window.LLCartesFR = {
    texte: function (anglais) { return allumé && livre !== null && livre.textes[anglais] || null; },
    carte: function (adresse) {
      var cle = allumé ? cleDe(adresse) : null;
      if (cle === null || perdues.has(cle)) return Promise.resolve(adresse);
      if (peintes.has(cle)) return Promise.resolve(peintes.get(cle).u);
      return new Promise(function (ok) {
        var f = function () { ok(peintes.has(cle) ? peintes.get(cle).u : adresse); };
        if (!suites.has(cle)) suites.set(cle, []); suites.get(cle).push(f); demande(cle, adresse, true);
      });
    },
    état: function () { return { allumé: allumé, peintes: peintes.size, perdues: Array.from(perdues), file: file.length, version: livre && livre.version }; }
  };
  /* `langue.js` écrit la langue de la page à chaque bascule : c'est le signal. */
  if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof IntersectionObserver === 'function') {
    new MutationObserver(règle).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); règle();
  }
})();
