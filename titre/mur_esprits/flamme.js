/*
 * flamme.js — AU HOME, LE CADRE DE L'ESPRIT DU PACTE BRÛLE À SA COULEUR (note 935 ②, dépôt VFX 878 ; son dessin, `monde.js`, branche K==4).
 *
 *   LLFlammeDuPacte(parent, medaillon | null, couleur)   — `medaillon` = { cx, cy, rx, ry } en % de la scène ; `null` l'éteint.
 *
 * Une petite toile sur le médaillon, additive : elle éclaire le film du HOME sans le couvrir. 24 images par seconde, rien quand le HOME n'est pas là,
 * une seule image en LOW.
 */
const ETENDUE = 2.6;   /* la toile va jusqu'à 2,6 rayons du centre : la pointe des flammes et leur lueur y tiennent */
const FS = `precision highp float;varying vec2 q;uniform float T,W;uniform vec3 C;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float v(vec2 p){p=mod(p*32.,32.);vec2 i=floor(p),z=fract(p);z=z*z*(3.-2.*z);vec2 j=mod(i+1.,32.);return mix(mix(h(i),h(vec2(j.x,i.y)),z.x),mix(h(vec2(i.x,j.y)),h(j),z.x),z.y);}
float f(vec2 p){return v(p)*.55+v(p*2.07+.31)*.3+v(p*4.3+.7)*.15;}
void main(){float l=length(q)/1.13,an=atan(q.x,-q.y),haut=.5-.5*q.y/max(length(q),.001),n=f(vec2(an*.42+.5,l*.30-T*.42)),n2=f(vec2(an*1.1,l*.55-T*.75)+.3),lon=.16+.42*haut*haut,e=(l-1.)/lon;
 float fl=smoothstep(1.,.0,e+(1.-n)*1.15-.25)*smoothstep(-.16,-.02,l-1.),co=smoothstep(.62,.0,e+(1.-n2)*1.25)*(.35+.65*haut);
 vec3 c=(mix(C*.9,C+vec3(.55,.42,.22),co)*fl*1.25+vec3(1.,.95,.8)*co*fl*.22)*W;c+=C*exp(-pow(max(l-1.,0.)*1.5,2.))*.26*W*(.85+.3*n2)*smoothstep(-.16,.02,l-1.);
 c*=smoothstep(${ETENDUE.toFixed(1)},${(ETENDUE - .5).toFixed(1)},length(q));gl_FragColor=vec4(min(c,vec3(1.)),0.);}`;
const VS = `attribute vec2 a;varying vec2 q;void main(){q=vec2(a.x,-a.y)*${ETENDUE.toFixed(1)};gl_Position=vec4(a,0,1);}`;

let toile = null, g = null, U = null, trame = 0, allumee = 0, cle = '';
function eteint() { cancelAnimationFrame(trame); trame = 0; if (toile) toile.remove(); if (g) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } toile = g = null; cle = ''; }
function monte(parent, m) {
  toile = document.createElement('canvas'); toile.className = 'pnc-flamme'; toile.setAttribute('aria-hidden', 'true');
  toile.style.cssText = `position:absolute;pointer-events:none;left:${m.cx - m.rx * ETENDUE}%;top:${m.cy - m.ry * ETENDUE}%;width:${m.rx * 2 * ETENDUE}%;height:${m.ry * 2 * ETENDUE}%`;
  parent.appendChild(toile); g = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) { eteint(); return false; }
  const p = g.createProgram(); for (const [t, x] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) { console.warn('[flamme du pacte]', g.getShaderInfoLog(o)); eteint(); return false; } g.attachShader(p, o); }
  g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); U = Object.fromEntries(['T', 'W', 'C'].map((n) => [n, g.getUniformLocation(p, n)])); return true;
}
window.LLFlammeDuPacte = (parent, m, couleur) => {
  if (!m) { eteint(); return; }
  const k = `${m.cx} ${m.cy} ${couleur}`; if (k === cle && toile && toile.isConnected) return;
  eteint(); if (!monte(parent, m)) return; cle = k; allumee = performance.now();
  const C = [1, 3, 5].map((i) => parseInt(couleur.slice(i, i + 2), 16) / 255), calme = matchMedia('(prefers-reduced-motion: reduce)').matches; let avant = 0;
  const peins = (n) => {
    const w = Math.round(toile.clientWidth * Math.min(devicePixelRatio || 1, 1.5)), h = Math.round(toile.clientHeight * Math.min(devicePixelRatio || 1, 1.5)); if (!w || !h) return;
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; g.viewport(0, 0, w, h); }
    g.uniform1f(U.T, calme ? 3 : n / 1000 % 1000); g.uniform1f(U.W, calme ? 1 : Math.min(1, (n - allumee) / 1100)); g.uniform3fv(U.C, C); g.drawArrays(g.TRIANGLES, 0, 3);
  };
  if (calme) { requestAnimationFrame(peins); return; }
  const tour = (n) => { if (!toile) return; trame = requestAnimationFrame(tour); if (n - avant < 1000 / 24 - 4) return; avant = n; peins(n); };   /* cachée (une autre page, le mur ouvert), elle n'a pas de taille : elle ne dessine pas */
  trame = requestAnimationFrame(tour);
};
