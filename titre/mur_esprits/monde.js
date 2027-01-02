/*
 * monde.js — LE MONDE DES ESPRITS, LE DESSIN (fenêtre VFX, 29/12/2026).
 *
 * Des peintures, une caméra, et ce qui vit dedans : la fumée des esprits, le jet qui monte, l'eau, les torches des sept trous.
 * Une image à la fois ou deux qui se croisent : `dessine(T, [couche, …])`, de la plus loin à la plus proche.
 *   couche = { im, c: [x, y] centre visé (0 à 1), z: agrandissement, a: opacité, l: lumière, fondu: [haut, bas] bords qui s'effacent,
 *              sorte: 0 rien · 1 l'île · 2 un esprit de près · 3 le ciel · 4 le HOME · 7 la platine (disque: [angle, vitesse 0-1]), zones: [[x, y, rx, ry, [r, g, b], survol 0-1], …], sombre }
 */
const FS = `#version 300 es
precision highp float;in vec2 s;out vec4 o;uniform sampler2D I,N,Q;uniform vec3 Y;uniform vec2 O;uniform vec4 B;uniform vec3 Bc;uniform vec2 C,E;uniform float Z,A,T,L,D,X;uniform int K,n;uniform vec4 G[12];uniform vec4 V[12];uniform vec4 J;uniform vec4 P[8];uniform int m;
vec4 b(vec2 p){return texture(N,p);}
float f(vec2 p){return b(p).r*.55+b(p*2.07+.31).g*.3+b(p*4.3+.7).b*.15;}
float seg(vec2 p,vec2 a,vec2 c){vec2 q=p-a,e=c-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
float bord(vec2 p,vec2 a,vec2 c){vec2 d=c-a,q=p-a;return (d.x*q.y-d.y*q.x)/length(d);}
void main(){vec2 R=vec2(1.7778,1.),e0=(s-.5)*R;/* la torsion : tout tourne un peu, le milieu tourne plus */float an=O.x+O.y*exp(-dot(e0,e0)*5.),ca=cos(an),sa=sin(an);e0=mat2(ca,-sa,sa,ca)*e0;vec2 u=C+e0/R/Z;float ob=0.;vec2 d=vec2(0.);float M=0.,H=0.,hal=0.;vec3 co=vec3(0.);
 vec3 fl=textureLod(I,u,5.).rgb,fl2=textureLod(I,u,6.5).rgb;float lum=max(fl.r,max(fl.g,fl.b));
 for(int i=0;i<12;i++){if(i>=n)break;vec2 q=(u-G[i].xy)/G[i].zw;float r=length(q),m=smoothstep(1.35,.5,r);vec3 k=V[i].rgb;if(K==1&&i>6){float t=smoothstep(1.15,.35,r)*V[i].a;H=max(H,smoothstep(1.15,.75,r)*V[i].a);ob=max(ob,t);continue;}float si=K==2?1.:smoothstep(.90,.985,dot(normalize(fl+.02),normalize(k+.02)));
  if(K==1||K==2){float g=m*si*smoothstep(.16,.42,lum);M=max(M,g);H=max(H,V[i].a*m);co+=k*m*(.25+V[i].a);hal+=m*(.30+V[i].a);}
  if(K==3){float t=smoothstep(1.08,.96,r);d-=q*G[i].zw*t*V[i].a*.10;H=max(H,V[i].a*t);hal+=V[i].a*exp(-pow(max(r-1.,0.)*3.2,2.))*step(1.,r)+V[i].a*t*.4;M=max(M,t);co=vec3(1.,.62,.30);}
  if(K==4){float t=smoothstep(1.,.82,r);M=max(M,t);H=max(H,V[i].a*t);co+=k*V[i].a*exp(-pow(max(r-.8,0.)*1.7,2.));hal+=V[i].a*exp(-pow(max(r-.8,0.)*1.7,2.));}}
 float fw=K==2?.55:K==4?3.:1.5;vec2 w=b(u*R*fw+vec2(T*.013,T*.045)).rg-.5+(b(u*R*fw*2.3+vec2(-T*.02,T*.08)).ba-.5)*.5;
 if(K==2){float a=1.;vec2 P0=vec2(.474,.407),P1=vec2(.596,.385),P2=vec2(.650,.700),P3=vec2(.520,.700);a=min(min(bord(u*R,P0*R,P1*R),bord(u*R,P1*R,P2*R)),min(bord(u*R,P2*R,P3*R),bord(u*R,P3*R,P0*R)));M*=1.-smoothstep(-.035,.0,a);M*=mix(1.,.35,smoothstep(.22,.08,length((u-vec2(.745,.33))*R)));d+=w*.0062*M;}
 if(K==1){d+=w*.0052*M;float eau=smoothstep(.98,1.12,length((u-vec2(.508,.565))/vec2(.355,.445)));d+=w*vec2(.007,.0016)*eau*step(.12,u.y);}
 if(K==3)d+=w*.006*(1.-M)*smoothstep(.62,.35,abs(u.x-.5)+.1);
 if(K==4)d+=w*.0022*M;
 vec3 c=texture(I,u+d).rgb;
 if(K==5){/* le jet monte : deux images de la peinture qui glissent et se relaient */
  float m=smoothstep(.052,.030,abs(u.x-.739))*smoothstep(.735,.69,u.y),t1=fract(T*.55),t2=fract(T*.55+.5);vec3 a1=texture(I,u+vec2(0.,(t1-.5)*.16)).rgb,a2=texture(I,u+vec2(0.,(t2-.5)*.16)).rgb;c=mix(c,mix(a1,a2,abs(t1*2.-1.))*1.12,m);float ea=smoothstep(1.,.7,length((u-vec2(.79,.735))/vec2(.125,.05)));c=mix(c,texture(I,u+w*.008).rgb,ea);c+=vec3(.6,.75,1.)*m*.05;}
 if(K==7){/* note 991, « voir le disque qui tourne sur l image » : l'étiquette du jeu tourne, les sillons frémissent ; la lumière de la bougie et le bras restent à leur place (en pixels de la peinture, 1760 × 994) */
  vec2 p=u*vec2(1760.,994.),q=(p-vec2(1199.8,585.2))/vec2(58.8,25.3),g=(p-vec2(1198.,596.))/vec2(195.,82.);float r=length(q),rg=length(g),tr=atan(g.y,g.x)-Y.x,ca2=cos(Y.x),sa2=sin(Y.x);
  float bras=min(min(seg(p,vec2(1228.,638.),vec2(1300.,625.))-17.,seg(p,vec2(1300.,627.),vec2(1345.,619.))-8.),seg(p,vec2(1345.,619.),vec2(1465.,582.))-9.);
  float n=textureLod(N,vec2(tr*.31831,rg*.22),0.).r*.55+textureLod(N,vec2(tr*.79577,rg*.5+.3),0.).g*.45;c*=1.+(n-.5)*1.7*Y.y*smoothstep(1.,.96,rg)*smoothstep(1.02,1.12,r)*smoothstep(0.,4.,bras);
  vec3 et=texture(Q,mat2(ca2,-sa2,sa2,ca2)*q*.5+.5).rgb;float jour=dot(textureLod(I,u,3.).rgb,vec3(.5,.3,.2));c=mix(c,et*(jour*2.3+.04),Y.z*smoothstep(1.,.95,r)*smoothstep(.75,1.25,length((p-vec2(1202.,580.))/vec2(5.5,9.))));}
 if(K==1||K==2){float fu=f(u*R*(K==1?2.6:1.25)+vec2(T*.010,T*.050)+w*.035);fu=smoothstep(.36,.86,fu);vec3 k=co/max(hal,.001);float pr=K==1?smoothstep(.10,.34,max(fl2.r,max(fl2.g,fl2.b))):smoothstep(.06,.4,max(fl2.r,max(fl2.g,fl2.b)));c+=k*fu*pr*min(hal,1.)*(K==1?.16+.55*H:.17)*(1.-c);c*=1.+M*.05*sin(T*1.3+u.x*9.);c+=c*(1.-c)*H*M*1.25;c+=k*H*.13*pr*(1.-c);}
 if(K==1){c+=c*(1.-c)*ob*1.7*smoothstep(.10,.42,max(c.r,max(c.g,c.b)));}
 if(K==1){/* le jet : la peinture qui coule vers le haut, et des gouttes qui ne retombent pas */
  float x=(u.x-J.x)*R.x,y=J.y-u.y,q=exp(-x*x*9000.)*smoothstep(-.005,.02,y)*smoothstep(.135,.05,y);c+=vec3(.75,.85,1.)*q*smoothstep(.35,.85,b(vec2(u.x*26.,u.y*2.2+T*.40)).g)*.55;
  for(int i=0;i<16;i++){float h=float(i),z=fract(h*.618+T*(.055+.03*fract(h*.37))),yy=J.y-.05-z*.36,xx=J.x+(fract(h*.77)-.5)*.011*(1.+z*2.5)+sin(T*.9+h)*.0022*z;vec2 e=(u-vec2(xx,yy))*R;e.y*=.55;c+=vec3(.80,.90,1.)*exp(-dot(e,e)*(320000.))*.95*smoothstep(0.,.06,z)*(1.-z)*(1.+J.w*2.);}
  c+=vec3(.7,.82,1.)*J.w*exp(-dot((u-J.xy+vec2(0.,.03))*R*vec2(1.3,1.),(u-J.xy+vec2(0.,.03))*R)*160.)*.34;}
 /* les joints : un petit filet au-dessus du cendrier, qui se tord et se défait ; le bout rougit doucement */
 for(int i=0;i<8;i++){if(i>=m)break;float h=float(i)*.373+.11;vec2 q=(u-P[i].xy)*R;float y=-q.y/P[i].z;c+=vec3(1.,.30,.07)*exp(-dot(q,q)/(P[i].z*P[i].z*.0011))*(.35+.30*sin(T*.9+h*40.))*P[i].w*(1.-c);if(y<-.02||y>1.)continue;float d_=0.;
  for(int j=0;j<2;j++){float g=float(j)*.29,on=b(vec2(h+g,y*.085-T*.020)).r-.5,on2=b(vec2(h*1.7+g,y*.24-T*.050)).g-.5,x=P[i].z*(on*.95*y+on2*.34*y*y+sin(y*7.-T*1.5+g*9.)*.022*y),l=P[i].z*(.011+.075*y*y);d_+=exp(-pow((q.x-x)/l,2.))*(.55+.75*b(vec2(h+g+.5,y*.16-T*.045)).b)*(j==0?1.:.65)*mix(1.,.62,y);}
  c+=vec3(.74,.78,.84)*d_*smoothstep(-.02,.03,y)*pow(1.-max(y,0.),1.35)*.46*P[i].w*(1.-c);}
 if(K==3){float fe=.94+.10*b(vec2(T*.21,.3)).r+.08*b(vec2(T*.67,.8)).g;c*=mix(1.,fe,M);c*=1.+H*.5;c+=co*hal*.30;}
 if(K==4){c*=1.+H*.9;c+=co/max(hal,.001)*min(hal,1.)*.30*(1.-c);}
 if(K==3&&Z<.999){float k=1.-smoothstep(.76,1.,Z);vec2 q=(u-vec2(.503,.445))/vec2(.30,.47);float m=smoothstep(1.22,.92,length(q)+(f(u*R*1.3)-.5)*.35);vec2 v=abs(mod(u*.6+vec2(.2),2.)-1.);vec3 nu=textureLod(I,v,5.5).rgb*vec3(.42,.52,.70)+vec3(.004,.008,.022);nu*=.75+.6*f(s*vec2(1.7,1.)+T*.004);c=mix(c,nu,k*(1.-m));
  for(int i=0;i<3;i++){float g0=i==0?26.:i==1?44.:70.;vec2 p=s*R*g0,id=floor(p),z=fract(p)-.5;vec4 h=b((id+.5)/256.*11.7+float(i)*.37);z-=(h.xy-.5)*.7;c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h.w)*exp(-dot(z,z)*(260.-float(i)*50.))*smoothstep(.56,.72,h.z)*(.55+.45*sin(T*(1.+h.w*2.)+h.x*50.))*k*(1.-m)*.55;}}
 /* le pacte. Au HOME, le cadre de l'esprit brûle à sa couleur ; sur l'île, il éclaire tout le sol autour de lui */
 if(B.w>0.){vec2 q=(u-B.xy)/B.zw;float W=clamp(max(Bc.r,max(Bc.g,Bc.b))*1.15,0.,1.);float l=length(q);
  if(K==4){l/=1.13;float an=atan(q.x,-q.y),haut=.5-.5*q.y/max(l,.001),n=f(vec2(an*.42+.5,l*.30-T*.42)),n2=f(vec2(an*1.1,l*.55-T*.75)+.3),lon=.16+.42*haut*haut,e=(l-1.)/lon,fl_=smoothstep(1.,.0,e+(1.-n)*1.15-.25)*smoothstep(-.16,-.02,l-1.),co_=smoothstep(.62,.0,e+(1.-n2)*1.25)*(.35+.65*haut);c+=(mix(Bc*.9,Bc+vec3(.55,.42,.22),co_)*fl_*1.25+vec3(1.,.95,.8)*co_*fl_*.22)*W;c+=Bc*exp(-pow(max(l-1.,0.)*1.5,2.))*.26*W*(.85+.3*n2);}
  if(K==1){float lu=exp(-dot(q*vec2(.62,.80),q*vec2(.62,.80))*.55),g=smoothstep(.03,.20,max(c.r,max(c.g,c.b)));c+=Bc*lu*g*(.20+.05*sin(T*2.1)+.05*sin(T*5.3))*W*(1.-c);float mi=smoothstep(1.2,.4,l)*smoothstep(.16,.42,lum);c+=c*(1.-c)*mi*.85*W;}}
 float op=A*(1.-D*(1.-smoothstep(.0,.6,H))*.0);
 c*=L*mix(1.,mix(.58,1.,clamp(max(H*1.6,X),0.,1.)),D);
 /* la poussière dans l'air */
 for(int i=0;i<2;i++){float e=i==0?9.:15.;vec2 p=(s*R)*e+vec2(sin(T*.11+float(i))*.6,T*(.10+.05*float(i)));vec2 id=floor(p),q=fract(p)-.5;vec4 h=b((id+.5)/256.*7.13);q-=(h.xy-.5)*.7;c+=vec3(.85,.88,1.)*exp(-dot(q,q)*1500.)*step(.62,h.z)*(.5+.5*sin(T*1.4+h.w*40.))*.38*(K==4?.3:1.);}
 float bo=1.;if(E.x>0.)bo*=smoothstep(0.,E.x,u.y+(f(u*vec2(2.,1.))-.5)*E.x*.9);if(E.y>0.)bo*=smoothstep(0.,E.y,1.-u.y);
 vec2 dd=min(u,1.-u);if(K!=3&&Z<.999){float e=smoothstep(.30,1.,Z),l=length((u-vec2(.72,K==5?.68:.50))*R*vec2(.9,1.)),rr=.34+1.6*e*e*e*e;bo*=smoothstep(rr,rr*.45,l+(f(u*R*1.5)-.5)*.20)*smoothstep(0.,.46*sqrt(1.-e)+.002,min(dd.x*1.78,dd.y));}
 op*=bo;o=vec4(c*op,op);}`;
const VS = '#version 300 es\nin vec2 a;out vec2 s;void main(){s=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}';
export function Monde(cv) {
  const g = cv.getContext('webgl2', { alpha: false, antialias: false }); if (!g) return null;
  const p = g.createProgram(); for (const [t, x] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); g.attachShader(p, o); } g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  const U = {}; for (const k of ['O', 'B', 'Bc', 'I', 'N', 'C', 'E', 'Z', 'A', 'T', 'L', 'D', 'X', 'K', 'n', 'G', 'V', 'J', 'P', 'm', 'Q', 'Y']) U[k] = g.getUniformLocation(p, k); g.uniform1i(U.I, 0); g.uniform1i(U.N, 1); g.uniform1i(U.Q, 2); let etiquette = 0;
  /* le bruit : 256 × 256, lissé, qui se répète */
  { const n = 256, a = new Uint8Array(n * n * 4), r = Array.from({ length: 32 * 32 * 4 }, () => Math.random()), li = (x) => x * x * (3 - 2 * x); for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const fx = x / 8, fy = y / 8, i = Math.floor(fx), j = Math.floor(fy), u = li(fx - i), v = li(fy - j); for (let k = 0; k < 4; k += 1) { const q = (X, Y) => r[(((Y % 32) * 32) + (X % 32)) * 4 + k]; a[(y * n + x) * 4 + k] = 255 * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v); } } g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, a); g.generateMipmap(g.TEXTURE_2D); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); }
  g.activeTexture(g.TEXTURE0); let mort = false; const TX = {}, an = g.getExtension('EXT_texture_filter_anisotropic');
  const Pz = new Float32Array(32), Gz = new Float32Array(48), Vz = new Float32Array(48);
  return {
    async charge(nom, url) { const i = new Image(); i.src = url; await i.decode(); if (mort) return; const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); TX[nom] = t; },
    /** Une image déjà en main (le HOME du joueur, dessiné sur une toile). */
    pose(nom, i) { const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT); TX[nom] = t; },
    /** L'étiquette du disque (une toile carrée), sur son unité à elle. */
    etiquette(i) { if (mort) return; g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); g.activeTexture(g.TEXTURE0); etiquette = 1; },
    ferme() { mort = true; for (const n in TX) g.deleteTexture(TX[n]); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    a: (nom) => nom in TX,
    taille(w, h) { cv.width = w; cv.height = h; g.viewport(0, 0, w, h); },
    dessine(T, couches) { g.clearColor(.008, .012, .024, 1); g.clear(g.COLOR_BUFFER_BIT); g.uniform1f(U.T, T % 1000); for (const k of couches) { if (!TX[k.im] || k.a <= .001) continue; g.bindTexture(g.TEXTURE_2D, TX[k.im]); g.uniform2f(U.C, k.c[0], k.c[1]); g.uniform1f(U.Z, k.z); g.uniform1f(U.A, k.a); g.uniform1f(U.L, k.l ?? 1); g.uniform1f(U.D, k.sombre ?? 0); g.uniform1f(U.X, k.garde ?? 0); g.uniform2f(U.O, k.o?.[0] ?? 0, k.o?.[1] ?? 0); g.uniform4fv(U.B, k.pacte?.p ?? [0, 0, 0, 0]); g.uniform3fv(U.Bc, k.pacte?.c ?? [1, 1, 1]); g.uniform2f(U.E, k.fondu?.[0] ?? 0, k.fondu?.[1] ?? 0); g.uniform1i(U.K, k.sorte); g.uniform3f(U.Y, k.disque?.[0] ?? 0, k.disque?.[1] ?? 0, etiquette); const Q = k.zones ?? []; g.uniform1i(U.n, Q.length); Q.forEach((q, i) => { Gz.set([q[0], q[1], q[2], q[3]], i * 4); Vz.set([...q[4], q[5]], i * 4); }); g.uniform4fv(U.G, Gz); g.uniform4fv(U.V, Vz); const Fu = k.fum ?? []; g.uniform1i(U.m, Fu.length); if (Fu.length) { Fu.forEach((q, i) => Pz.set(q, i * 4)); g.uniform4fv(U.P, Pz); } g.uniform4f(U.J, .628, .428, 0, k.jet ?? 0); g.drawArrays(g.TRIANGLES, 0, 3); } },
  };
}
