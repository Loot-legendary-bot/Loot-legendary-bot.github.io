/*
 * NOTE 800 — L'ATELIER : il peint les cartes françaises à côté du jeu (un worker), jamais dans son image. `carte_traduite.js` est écrit pour une page :
 * les trois objets qu'il y prend (une toile, une police, une image) sont prêtés ici, le module n'est pas touché.
 *   reçoit { cle, url, sorte, entrees }  ->  rend { cle, blob } ou { cle, raison }
 * Une carte peinte est rangée dans le cache du navigateur, sous l'empreinte de SON image anglaise et de sa mise en page : la fois d'après elle est là
 * tout de suite, et une image que Croze change se repeint seule.
 */
'use strict';
self.document = { createElement: function () { return new OffscreenCanvas(1, 1); }, fonts: self.fonts };
self.Image = function () {
  var moi = this;
  Object.defineProperty(this, 'src', { set: function (u) {
    fetch(u).then(function (r) { return r.blob(); }).then(createImageBitmap).then(function (b) { moi.plan = b; moi.onload(); }, function (e) { moi.onerror(e); });
  } });
};
(function () {
  var P = OffscreenCanvasRenderingContext2D.prototype, vraie = P.drawImage;
  P.drawImage = function (s) { if (s && s.plan) arguments[0] = s.plan; return vraie.apply(this, arguments); };
})();
importScripts('carte_traduite.js');

var RANGEMENT = 'll-cartes-fr-', prete = null, rangement = null;
/* Un rangement par version des textes ; ceux d'avant partent à la première carte. Hors d'une adresse sûre (https, localhost), pas de rangement. */
function ouvreLeRangement(version) {
  if (typeof caches === 'undefined' || !self.crypto || !crypto.subtle) return Promise.resolve(null);
  if (rangement === null) rangement = caches.keys().then(function (l) {
    return Promise.all(l.filter(function (n) { return n.indexOf(RANGEMENT) === 0 && n !== RANGEMENT + version; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return caches.open(RANGEMENT + version); }).catch(function () { return null; });
  return rangement;
}
function hexa(tampon) { return Array.prototype.map.call(new Uint8Array(tampon), function (o) { return (o + 256).toString(16).slice(1); }).join(''); }
async function peins(m) {
  var r = await fetch(m.url); if (!r.ok) throw new Error('image ' + r.status);
  var octets = await r.arrayBuffer(), rangee = await ouvreLeRangement(m.version), cle = '';
  if (rangee) {
    var pose = new TextEncoder().encode(JSON.stringify(m.entrees)), tout = new Uint8Array(octets.byteLength + pose.byteLength);
    tout.set(new Uint8Array(octets), 0); tout.set(pose, octets.byteLength);
    cle = '/traduction/peinte/' + hexa(await crypto.subtle.digest('SHA-1', tout)) + '.jpg';
    var deja = await rangee.match(cle); if (deja) return deja.blob();
  }
  prete = prete || CarteTraduite.polices('polices/'); await prete;
  var image = await createImageBitmap(new Blob([octets])), t = new OffscreenCanvas(1, 1);
  if (!CarteTraduite.peindre(t, image, m.entrees, m.sorte)) throw new Error('rien à peindre');
  var blob = await t.convertToBlob({ type: 'image/jpeg', quality: 0.93 });
  if (rangee) try { await rangee.put(cle, new Response(blob, { headers: { 'Content-Type': 'image/jpeg' } })); } catch (e) { /* plus de place : elle se repeindra */ }
  return blob;
}
self.onmessage = async function (ev) {
  var m = ev.data;
  try { self.postMessage({ cle: m.cle, blob: await peins(m) }); } catch (e) { self.postMessage({ cle: m.cle, raison: String(e && e.message || e) }); }
};
