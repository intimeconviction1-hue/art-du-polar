// La rue : intro en 3D. Des éclats de titre, dispersés à des profondeurs différentes,
// ne forment « L'ART DU POLAR » que depuis un seul point de vue.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import ECLATS from '../data/eclats.json';

const BRUME = new THREE.Color('#0d2a31');
const JAUNE = new THREE.Color('#f2c230');
const ROUGE = new THREE.Color('#ff3b3b');
const CYAN = new THREE.Color('#5fe0ee');
const LAMPE = new THREE.Color('#ffc27a');
const DEMI_RUE = 7.5;
const FIN = -66;

// Hasard reproductible : la rue est la même pour tout le monde.
let graine = 7;
const alea = () => ((graine = (graine * 16807) % 2147483647) - 1) / 2147483646;
const entre = (a, b) => a + (b - a) * alea();
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- Vitres et vitrines dessinées ---------- */
function toile(l, h, dessin) {
  const cv = document.createElement('canvas'); cv.width = l; cv.height = h; dessin(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const dessinVitre = () => toile(64, 128, (g) => {
  const d = g.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, '#fff'); d.addColorStop(0.5, '#d8d0c0'); d.addColorStop(1, '#8a7f6c'); g.fillStyle = d; g.fillRect(0, 0, 64, 128);
  g.fillStyle = 'rgba(70,40,20,.5)'; for (const s of [0, 1]) { g.beginPath(); g.moveTo(s * 64, 0); g.lineTo(32 + (s - 0.5) * 20, 0); g.quadraticCurveTo(s * 64 + (0.5 - s) * 20, 60, s * 64 + (0.5 - s) * 26, 128); g.lineTo(s * 64, 128); g.fill(); }
});
const dessinVitrine = (genre) => toile(512, 384, (g) => {
  const fond = (a, b) => { const d = g.createRadialGradient(256, 60, 10, 256, 160, 400); d.addColorStop(0, a); d.addColorStop(1, b); g.fillStyle = d; g.fillRect(0, 0, 512, 384); };
  const dos = ['#7d1f18', '#c99a25', '#1e4b54', '#d8c79a', '#2b2320', '#8f3a22', '#39555a'];
  if (genre === 'livres') {
    fond('#a8661f', '#2a1607');
    for (let y = 0; y < 4; y++) { g.fillStyle = '#1a0d05'; g.fillRect(0, 78 + y * 84, 512, 9); for (let x = 6; x < 506;) { const l = 7 + alea() * 15, h = 46 + alea() * 24; if (alea() > 0.08) { g.globalAlpha = 0.82; g.fillStyle = dos[Math.floor(alea() * 7)]; g.fillRect(x, 78 + y * 84 - h, l, h); g.globalAlpha = 1; } x += l + 1.5; } }
  } else if (genre === 'bistrot') {
    fond('#c98a3a', '#3a1c0a'); g.fillStyle = '#2a1208'; g.fillRect(0, 150, 512, 8);
    for (let x = 20; x < 500; x += 21) { g.fillStyle = ['#254a33', '#5a2a12', '#7d6420'][Math.floor(alea() * 3)]; g.fillRect(x, 108, 9, 42); g.fillRect(x + 2.5, 94, 4, 16); }
    g.fillStyle = '#e0c48d'; g.globalAlpha = 0.5; for (let x = 0; x < 512; x += 24) { g.beginPath(); g.moveTo(x, 214); g.quadraticCurveTo(x + 12, 230, x + 24, 214); g.lineTo(x + 24, 384); g.lineTo(x, 384); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = '#160a04'; g.beginPath(); g.ellipse(330, 168, 15, 19, 0, 0, 7); g.fill(); g.fillRect(300, 150, 60, 5); g.beginPath(); g.ellipse(330, 244, 40, 62, 0, 0, 7); g.fill();
  } else if (genre === 'affiches') {
    fond('#2f6f78', '#08191d');
    for (let i = 0; i < 4; i++) { const x = 20 + i * 122; g.fillStyle = dos[(i * 3) % 7]; g.fillRect(x, 46, 104, 158); g.fillStyle = dos[(i * 2 + 3) % 7]; g.beginPath(); g.moveTo(x + 8, 198); g.lineTo(x + 50, 74); g.lineTo(x + 96, 198); g.fill(); g.fillStyle = '#efe0b4'; g.fillRect(x + 12, 56, 78, 9); }
  } else { g.fillStyle = '#14262b'; g.fillRect(0, 0, 512, 384); for (let y = 0; y < 384; y += 13) { g.fillStyle = '#1f383e'; g.fillRect(0, y, 512, 5); } g.fillStyle = 'rgba(160,50,40,.35)'; g.font = '90px "Tilt Neon"'; g.fillText('AVEU', 120, 270); }
  const o = g.createLinearGradient(0, 200, 0, 384); o.addColorStop(0, 'rgba(0,0,0,0)'); o.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = o; g.fillRect(0, 0, 512, 384);
});

/* ---------- Immeubles ---------- */
function batirRue(scene, leger) {
  const boites = [], vitres = [], grilles = [], vitrines = [[], [], [], []];
  const boite = (x, y, z, sx, sy, sz, c) => boites.push([x, y, z, sx, sy, sz, c]);
  const pierre = ['#31474b', '#2b4045', '#384b4b', '#2a3b42', '#3a4a47'];
  const allumees = ['#ffb95e', '#ffcf86', '#f2c230', '#ff9d52'];

  function immeuble(s, z0, larg) {
    const etages = 5 + (alea() > 0.55 ? 1 : 0), rdc = 4.6, he = 3.25;
    const haut = rdc + etages * he, x = s * DEMI_RUE, zc = z0 - larg / 2;
    const teinte = pierre[Math.floor(alea() * pierre.length)];
    const pos = (av) => x - s * av;                       // « av » : avancée vers la rue
    boite(x + s * 3, haut / 2, zc, 6, haut, larg - 0.06, teinte);
    boite(pos(0.1), 4.45, zc, 0.5, 0.28, larg - 0.05, '#4b5d5c');
    boite(pos(0.14), haut, zc, 0.8, 0.42, larg, '#4b5d5c');
    // Toit en zinc, lucarnes et cheminées
    boite(x + s * 3.3, haut + 1.3, zc, 5.2, 2.6, larg - 0.2, '#1a2a31');
    const nb = Math.max(3, Math.round(larg / 2.7)), pas = larg / nb;
    for (let i = 0; i < nb; i++) {
      const z = z0 - pas * (i + 0.5);
      if (i % 2 === 0) {
        boite(x + s * 0.75, haut + 1.25, z, 0.9, 1.7, 1.15, '#24363d');
        vitres.push([x + s * 0.27, haut + 1.2, z, 0.06, 1.1, 0.7, alea() > 0.7 ? allumees[0] : '#0a1519']);
      }
    }
    for (let i = 0; i < 2; i++) {
      const z = z0 - larg * (0.25 + 0.5 * i);
      boite(x + s * 3.6, haut + 3.4, z, 1.5, 2.2, 0.7, '#3b3a38');
      for (let k = -1; k < 2; k++) boite(x + s * 3.6 + k * 0.45, haut + 4.75, z, 0.24, 0.6, 0.24, '#5a3a2f');
    }
    for (let e = 0; e < etages; e++) {
      const y = rdc + e * he + 1.75;
      if (e > 0) boite(pos(0.05), y - 1.72, zc, 0.24, 0.13, larg - 0.06, '#435654');
      const balcon = e === 1 || e === etages - 1;
      if (balcon) {
        boite(pos(0.4), y - 1.5, zc, 0.95, 0.14, larg - 0.5, '#4b5d5c');
        grilles.push([pos(0.84), y - 0.98, zc, larg - 0.6, 0.95, s]);
      }
      for (let i = 0; i < nb; i++) {
        const z = z0 - pas * (i + 0.5);
        const ouverte = alea() > 0.86;
        boite(pos(0.03), y, z, 0.16, 2.35, 1.42, '#50625f');
        vitres.push([pos(0.09), y - 0.04, z, 0.08, 2.05, 1.04, ouverte ? allumees[Math.floor(alea() * 4)] : '#0a161a']);
        boite(pos(0.13), y - 0.04, z, 0.05, 2.05, 0.06, '#37494a');
        boite(pos(0.13), y + 0.35, z, 0.05, 0.05, 1.04, '#37494a');
        const volets = alea() > 0.35; if (volets && !leger) for (const d of [-1, 1]) boite(pos(0.08), y, z + d * 0.99, 0.09, 2.1, 0.5, '#22353a');
        if (!balcon) grilles.push([pos(0.2), y - 0.82, z, 1.15, 0.55, s]);
      }
    }
    // Devantures au rez-de-chaussée
    const nd = Math.max(2, Math.round(larg / 4.4)), pd = larg / nd;
    for (let i = 0; i < nd; i++) {
      const z = z0 - pd * (i + 0.5), vive = alea() > 0.5;
      boite(pos(0.08), 2.1, z, 0.34, 4.1, pd - 0.35, '#182a30');
      vitrines[vive ? Math.floor(alea() * 3) : 3].push([pos(0.28), 1.95, z, 0.06, 2.7, pd - 1.1, vive ? '#ffffff' : '#7f9297']);
      boite(pos(0.3), 3.75, z, 0.5, 0.6, pd - 0.5, ['#5b1d1a', '#173b43', '#5a4412', '#20353a'][Math.floor(alea() * 4)]);
      boite(pos(0.33), 1.95, z, 0.06, 2.7, 0.08, '#12242a');
    }
  }
  for (const s of [-1, 1]) {
    let z = 56;
    while (z > FIN) { const l = entre(9, 13.5); immeuble(s, z, l); z -= l; }
  }
  // L'immeuble du fond, et sa porte ouverte
  const zf = FIN - 3;
  boite(0, 11, zf, 26, 22, 6, '#263a40');
  boite(0, 22.1, zf + 3, 26, 0.45, 0.8, '#4b5d5c');
  boite(0, 23.6, zf - 0.4, 26, 2.8, 5, '#1a2a31');
  for (let e = 0; e < 5; e++) for (let i = -3; i <= 3; i++) {
    boite(i * 2.4, 7.9 + e * 3.2, zf + 3.02, 1.42, 2.3, 0.16, '#465a58');
    vitres.push([i * 2.4, 7.86 + e * 3.2, zf + 3.1, 1.04, 2, 0.06, alea() > 0.86 ? allumees[1] : '#0a161a']);
  }
  boite(0, 2.9, zf + 3.03, 4.6, 5.8, 0.3, '#4f605c');
  boite(-4.6, 2.2, zf + 3.1, 3.2, 3.6, 0.3, '#14262c');
  boite(4.6, 2.2, zf + 3.1, 3.2, 3.6, 0.3, '#14262c');
  for (const s of [-1, 1]) boite(s * 5.55, 0.05, -5, 0.22, 0.14, 126, '#52625f');

  const cube = new THREE.BoxGeometry(1, 1, 1), m = new THREE.Matrix4(), c = new THREE.Color();
  const poser = (liste, mat) => {
    if (!liste.length) return null;
    const inst = new THREE.InstancedMesh(cube, mat, liste.length);
    liste.forEach(([x, y, z, sx, sy, sz, col], i) => {
      m.makeScale(sx, sy, sz).setPosition(x, y, z);
      inst.setMatrixAt(i, m); inst.setColorAt(i, c.set(col));
    });
    inst.frustumCulled = false; scene.add(inst); return inst;
  };
  poser(boites, new THREE.MeshLambertMaterial());
  poser(vitres, new THREE.MeshBasicMaterial({ map: dessinVitre(), color: '#ffffff' }));
  ['livres', 'bistrot', 'affiches', 'rideau'].forEach((n, i) => poser(vitrines[i], new THREE.MeshBasicMaterial({ map: dessinVitrine(n) })));

  // Garde-corps en fer forgé
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 7;
  g.strokeRect(-10, 6, 148, 116);
  for (const x of [0, 64, 128]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  g.lineWidth = 5; for (const x of [32, 96]) { g.beginPath(); g.ellipse(x, 64, 17, 40, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x, 64, 7, 0, 7); g.stroke(); }
  const fer = new THREE.CanvasTexture(cv); fer.wrapS = THREE.RepeatWrapping; fer.anisotropy = 8;
  const pp = [], uv = [], ix = [];
  grilles.forEach(([x, y, z, l, h]) => {
    const k = pp.length / 3, r = Math.max(1, Math.round(l / 0.62));
    pp.push(x, y - h / 2, z - l / 2, x, y - h / 2, z + l / 2, x, y + h / 2, z + l / 2, x, y + h / 2, z - l / 2);
    uv.push(0, 0, r, 0, r, 1, 0, 1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(ix);
  scene.add(new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: '#060f12', alphaMap: fer, alphaTest: 0.3, side: THREE.DoubleSide })));
}

/* ---------- Halos, réverbères, enseignes, silhouettes ---------- */
function textureHalo() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.18, 'rgba(255,255,255,.42)'); d.addColorStop(0.5, 'rgba(255,255,255,.1)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv);
}
const additif = (o) => new THREE.SpriteMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, ...o });

function reverberes(scene, halo) {
  const noir = new THREE.MeshLambertMaterial({ color: '#101d21' });
  const verre = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd7a0').multiplyScalar(2.2) });
  const cone = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: LAMPE } },
    vertexShader: 'varying float h;varying vec3 n,v;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;varying float h;varying vec3 n,v;void main(){float b=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c,b*pow(clamp(h,0.,1.),1.7)*.15);}',
  });
  const pos = [[-5.3, 27], [5.3, 15], [-5.3, 3], [5.3, -19], [-5.3, -33], [5.3, -48]];
  for (const [x, z] of pos) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const add = (geo, mat, y) => { const k = new THREE.Mesh(geo, mat); k.position.y = y; g.add(k); return k; };
    add(new THREE.CylinderGeometry(0.06, 0.1, 4.4, 8), noir, 2.2);
    add(new THREE.CylinderGeometry(0.17, 0.24, 0.9, 8), noir, 0.45);
    add(new THREE.CylinderGeometry(0.28, 0.17, 0.62, 6), verre, 4.72);
    add(new THREE.ConeGeometry(0.36, 0.34, 6), noir, 5.18);
    add(new THREE.CylinderGeometry(0.2, 2.9, 4.7, 24, 1, true), cone, 2.4);
    const s = new THREE.Sprite(additif({ map: halo, color: LAMPE, opacity: 0.55 })); s.scale.setScalar(4.2); s.position.y = 4.72; g.add(s);
    scene.add(g);
  }
  return pos;
}

function enseigne(scene, halo, { texte, x, y, z, h, couleur, vertical = false, face = false, sens = 1 }) {
  const L = [...texte], px = 120, cv = document.createElement('canvas');
  cv.width = vertical ? px * 1.5 : 64 + L.length * px * 0.74; cv.height = vertical ? 50 + L.length * px * 1.02 : px * 1.6;
  const g = cv.getContext('2d'); g.font = `${px}px "Tilt Neon"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#081417'; g.beginPath(); g.roundRect(2, 2, cv.width - 4, cv.height - 4, 18); g.fill();
  const c = '#' + couleur.getHexString(); g.strokeStyle = c; g.lineWidth = 5; g.shadowColor = c; g.shadowBlur = 24;
  g.beginPath(); g.roundRect(13, 13, cv.width - 26, cv.height - 26, 12); g.stroke();
  const ecrire = (coul, flou) => { g.fillStyle = coul; g.shadowBlur = flou;
    if (vertical) L.forEach((l, i) => g.fillText(l, cv.width / 2, 25 + px * 1.02 * (i + 0.52)));
    else g.fillText(texte, cv.width / 2, cv.height / 2 + 6, cv.width - 50); };
  ecrire(c, 34); ecrire(c, 14); g.globalAlpha = 0.6; ecrire('#fff', 4); g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true });
  const l = h * cv.width / cv.height, k = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mat);
  k.position.set(x, y, z); if (face) k.rotation.y = -Math.sign(x) * Math.PI / 2;
  const s = new THREE.Sprite(additif({ map: halo, color: couleur, opacity: 0.3 })); s.scale.set(l * 3.4, h * 2.4, 1); s.position.copy(k.position);
  scene.add(k, s);
  const ph = alea() * 100; const capricieux = alea() > 0.5;
  return (temps) => {
    const n = Math.sin(temps * 31 + ph) * Math.sin(temps * 7.3 + ph * 2);
    const f = capricieux && Math.sin(temps * 0.9 + ph) > 0.82 && n > 0.1 ? 0.25 : 1;
    mat.color.setScalar(1.3 * f); s.material.opacity = 0.2 * f;
  };
}

function silhouette(parapluie) {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 640; const g = cv.getContext('2d');
  g.translate(160, 0); g.fillStyle = '#fff';
  const p = (d) => g.fill(new Path2D(d));
  // Chapeau, tête, col relevé, imperméable, jambes
  p('M-66 118 C-60 104 -44 101 -37 99 C-38 72 -33 46 -23 42 C-12 37 -5 46 2 46 C10 46 18 37 27 43 C37 50 39 75 38 99 C46 101 62 103 67 116 C55 125 25 128 0 128 C-28 128 -56 126 -66 118 Z');
  p('M-28 118 L28 118 C30 146 22 170 0 172 C-22 170 -30 146 -28 118 Z');
  p('M-20 150 C-36 156 -40 166 -42 180 C-70 188 -88 198 -93 224 C-101 268 -106 318 -104 352 C-104 366 -86 368 -83 354 L-76 300 C-74 372 -84 440 -90 500 C-60 512 62 513 92 500 C85 440 75 372 77 300 L85 354 C88 368 105 366 105 352 C106 318 101 268 93 224 C88 198 70 188 42 180 C40 166 36 156 20 150 L0 176 Z');
  p('M-58 500 L-50 606 C-62 612 -72 620 -70 628 L-20 628 L-10 506 Z'); p('M58 500 L50 606 C62 612 72 620 70 628 L20 628 L10 506 Z');
  if (parapluie) { g.globalCompositeOperation = 'destination-over'; p('M-158 96 C-150 30 -84 2 6 0 C92 2 150 32 158 96 C128 82 108 84 92 94 C66 80 30 80 6 92 C-22 80 -60 80 -86 94 C-110 82 -134 84 -158 96 Z'); g.fillRect(64, 60, 6, 190); }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
function passant(scene, tex, x, z, h, couleur = '#04090b') {
  const k = new THREE.Mesh(new THREE.PlaneGeometry(h / 2, h), new THREE.MeshBasicMaterial({ color: couleur, alphaMap: tex, alphaTest: 0.45, side: THREE.DoubleSide, fog: true }));
  k.position.set(x, h / 2 - 0.02, z); scene.add(k); return k;
}

/* ---------- Pavés mouillés ---------- */
function pave(scene, lampes, res) {
  const sol = new Reflector(new THREE.PlaneGeometry(26, 150), {
    textureWidth: res, textureHeight: res, clipBias: 0.002, multisample: 0,
    shader: {
      name: 'Pave',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, temps: { value: 0 }, allume: { value: 0 }, porte: { value: 1 }, brume: { value: BRUME }, lampes: { value: lampes.map(([x, z]) => new THREE.Vector2(x, z)) } },
      vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 w;void main(){vUv=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform float temps, allume, porte; uniform vec3 brume; uniform vec2 lampes[6];
        varying vec4 vUv; varying vec3 w;
        float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float bruit(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
        float fbm(vec2 p){ return bruit(p)*.55+bruit(p*2.1+7.)*.3+bruit(p*4.3+3.)*.15; }
        vec2 goutte(vec2 p,float k){ vec2 c=floor(p),f=fract(p)-.5; float r=h21(c+k); vec2 o=(vec2(h21(c+3.1+k),h21(c+9.7+k))-.5)*.5; float t=fract(temps*(.55+r*.5)+r*7.); vec2 d=f-o; float l=length(d); return d/(l+.001)*sin((l-t*.5)*46.)*smoothstep(.09,0.,abs(l-t*.5))*(1.-t); }
        void main(){
          float dist=length(cameraPosition-w);
          vec2 q=w.xz*vec2(4.3,6.1); q.x+=step(1.,mod(floor(q.y),2.))*.5; vec2 id=floor(q),f=fract(q)-.5;
          float joint=smoothstep(.5,.36,max(abs(f.x),abs(f.y))); float r=h21(id);
          float loin=smoothstep(34.,8.,dist);
          float flaque=smoothstep(.40,.58,fbm(w.xz*.3+4.));
          vec2 n=(vec2(r,h21(id+5.))-.5)*.5+f*.5*(1.-joint*.3); n*=(1.-flaque)*loin;
          n+=(goutte(w.xz*1.7,1.)+goutte(w.xz*2.6+4.,2.))*.5*loin*(.35+flaque);
          vec2 uv=vUv.xy/vUv.w+n*vec2(.035,.06);
          float rug=mix(.050,.012,flaque);
          float jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
          vec3 s=vec3(0.); float tot=0.;
          for(int i=-4;i<=4;i++){ float k=float(i)+jit; float p=exp(-k*k*.11); s+=texture2D(tDiffuse,uv+vec2(sin(k*2.1)*.15,1.)*k*rug*.55).rgb*p; tot+=p; }
          s/=tot;
          vec3 V=normalize(cameraPosition-w); float fr=.16+.84*pow(1.-max(V.y,0.),2.4);
          vec3 base=mix(vec3(.0035,.0085,.0105),vec3(.010,.018,.020),r)*(.25+.75*joint);
          float lum=0.; for(int i=0;i<6;i++){ float d=length(w.xz-lampes[i]); lum+=1./(1.+d*d*.55); }
          base+=base*lum*vec3(34.,20.,9.)*(.5+.5*joint);
          // La lumière de la porte, et l'ombre de l'homme qui attend
          float dz=w.z+66.; float larg=1.5+dz*.085; float spill=smoothstep(larg,larg*.35,abs(w.x))*exp(-dz*.036)*step(0.,dz)*porte;
          float ox=.95+(dz-4.)*.016; float om=smoothstep(.30+dz*.012,.18+dz*.004,abs(w.x-ox))*step(4.,dz);
          spill*=1.-om*.92*exp(-dz*.012);
          base+=vec3(.95,.57,.06)*spill*(.10+.26*joint)*(.55+.45*r);
          base+=vec3(.9,.55,.05)*allume*.014*smoothstep(40.,4.,abs(w.z+12.))*(.5+.5*joint);
          vec3 c=base+s*fr*mix(.85,1.12,flaque)*mix(.7,1.,joint);
          float b=1.-exp(-dist*dist*.00042); c=mix(c,brume*.55,b);
          gl_FragColor=vec4(c,1.);
        }`,
    },
  });
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0, -8); scene.add(sol); return sol;
}

/* ---------- Pluie ---------- */
function pluie(scene, n, lampes) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = alea();
  g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { temps: { value: 0 }, force: { value: 1 }, allume: { value: 0 }, lampes: { value: lampes.map(([x, z]) => new THREE.Vector3(x, 4.7, z)) } },
    vertexShader: /* glsl */`
      attribute vec4 a; uniform float temps, allume; uniform vec3 lampes[6]; varying float al; varying vec3 col; varying float v;
      const vec3 B=vec3(22.,20.,34.);
      void main(){
        float vit=15.+a.w*8.; vec3 dir=normalize(vec3(.07,-1.,.03));
        vec3 p=a.xyz*B+dir*vit*temps; vec3 o=cameraPosition-B*.5-vec3(0.,0.,8.);
        p=mod(p-o,B)+o;
        vec3 vue=normalize(p-cameraPosition); vec3 cote=normalize(cross(dir,vue));
        float d=length(p-cameraPosition);
        vec3 q=p+cote*position.x*(.006+d*.0011)-dir*position.y*(.42+a.w*.5);
        v=position.y; float l=0.; for(int i=0;i<6;i++){ vec3 e=p-lampes[i]; l+=1./(1.+dot(e,e)*.28); }
        col=mix(vec3(.45,.68,.75),vec3(1.,.72,.42),clamp(l*1.6,0.,1.))+vec3(1.,.72,.12)*allume*.55;
        al=(.055+l*.75+allume*.05)*smoothstep(.4,2.2,d)*smoothstep(26.,12.,d)*step(0.,p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader: 'uniform float force;varying float al,v;varying vec3 col;void main(){gl_FragColor=vec4(col,al*force*smoothstep(0.,.3,v)*smoothstep(1.,.5,v));}',
  });
  const k = new THREE.Mesh(g, mat); k.frustumCulled = false; k.renderOrder = 5; scene.add(k); return k;
}

/* ---------- Les éclats du titre ---------- */
function construireTitre(scene, cam, mat) {
  graine = 4242;
  const portrait = cam.aspect < 0.95, T = portrait ? ECLATS.portrait : ECLATS.paysage;
  const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), th = tv * cam.aspect;
  const k = Math.min(th * (portrait ? 0.88 : 0.74), tv * 1.05 * T.w / T.h / 2), cy = portrait ? 0.2 : 0.125 + Math.max(0, 0.2 - k * T.h / 2) * 0.35;
  const P = [], C = [], S = [], F = [], I = [], M = cam.matrixWorld, v = new THREE.Vector3();
  T.eclats.forEach((e, n) => {
    const anneaux = [e.o, ...e.h], mx = Math.max(...e.o.map((p) => Math.abs(p[0] * k)));
    const lim = Math.min(44, 6.3 / Math.max(mx, 0.02));
    const u = alea(), d = n % 3 === 0 ? lim * entre(0.86, 1) : THREE.MathUtils.lerp(4.6, lim, Math.pow(u, 1.35));
    const ep = 0.16 + d * 0.035, c = v.set(e.c[0] * k * d, (cy + e.c[1] * k) * d, -d).applyMatrix4(M).toArray(), g = alea();
    const pt = (p, z, f) => { v.set(p[0] * k * z, (cy + p[1] * k) * z, -z).applyMatrix4(M); P.push(v.x, v.y, v.z); C.push(...c); S.push(g, n); F.push(f); return P.length / 3 - 1; };
    const contour = anneaux.map((r) => r.map((p) => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(contour[0])) contour[0].reverse();
    contour.slice(1).forEach((h) => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
    const tri = THREE.ShapeUtils.triangulateShape(contour[0], contour.slice(1)), plat = contour.flat(), b = P.length / 3;
    plat.forEach((p) => pt([p.x, p.y], d, 1)); tri.forEach((t) => I.push(b + t[0], b + t[1], b + t[2]));
    for (const r of contour) for (let i = 0; i < r.length; i++) {
      const a = [r[i].x, r[i].y], z = [r[(i + 1) % r.length].x, r[(i + 1) % r.length].y];
      const A = pt(a, d, 0), B = pt(z, d, 0), D = pt(z, d + ep, 0), E = pt(a, d + ep, 0); I.push(A, D, B, A, E, D);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('centre', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('s', new THREE.Float32BufferAttribute(S, 2)); g.setAttribute('f', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return m;
}
const matiereTitre = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { temps: { value: 0 }, flou: { value: 1 }, allume: { value: 0 }, brume: { value: BRUME } },
  vertexShader: /* glsl */`
    attribute vec3 centre; attribute vec2 s; attribute float f; uniform float temps, flou; varying float vf, vs, d; varying vec3 w;
    mat3 rot(vec3 a,float t){ float c=cos(t),n=sin(t),o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y-a.z*n,o*a.z*a.x+a.y*n,o*a.x*a.y+a.z*n,o*a.y*a.y+c,o*a.y*a.z-a.x*n,o*a.z*a.x-a.y*n,o*a.y*a.z+a.x*n,o*a.z*a.z+c); }
    void main(){ vec3 axe=normalize(vec3(s.x-.5,.6,fract(s.x*7.3)-.5)); float t=flou*(sin(temps*.6+s.x*40.)*.35+(s.x-.5)*2.6);
      vec3 p=rot(axe,t)*(position-centre)+centre; p.y+=flou*sin(temps*.8+s.x*60.)*.22;
      w=p; vec4 q=viewMatrix*vec4(p,1.); d=-q.z; vf=f; vs=s.x; gl_Position=projectionMatrix*q; }`,
  fragmentShader: /* glsl */`
    uniform float temps, allume; uniform vec3 brume; varying float vf, vs, d; varying vec3 w;
    void main(){ if(d<.5) discard;
      float seuil=vs*.55, a=smoothstep(seuil,seuil+.06,allume); float cli=allume<.98?step(.35,fract(sin(floor(temps*26.)+vs*91.)*43.7)):1.; a*=mix(1.,cli,step(allume,.97));
      vec3 eteint=vec3(.30,.19,.022)*(.75+.25*sin(w.y*3.+vs*20.)); vec3 vif=vec3(1.16,.70,.040)*(.93+.14*vs);
      vec3 face=mix(eteint,vif,a); vec3 tranche=mix(vec3(.05,.022,.012),vec3(.62,.10,.035),a);
      vec3 c=mix(tranche,face,step(.5,vf)); float b=1.-exp(-d*d*.00042); c=mix(c,brume*.55,b*mix(.75,.16,a));
      gl_FragColor=vec4(c,1.); }`,
});

/* ---------- Ciel et phare de la tour ---------- */
function ciel(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { b: { value: BRUME }, eclair: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 b;uniform float eclair;varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float e=p.y;vec2 q=p.xz/(abs(e)+.25)*2.;float nu=n(q)*.6+n(q*2.3)*.4;vec3 c=mix(b*.95,vec3(.004,.012,.018),smoothstep(0.,.7,e));c+=b*.5*nu*smoothstep(.02,.35,e);c+=vec3(.55,.75,.85)*eclair*(.25+nu);gl_FragColor=vec4(c,1.);}',
  }));
  scene.add(m);
  const g = new THREE.PlaneGeometry(150, 20, 1, 1); g.translate(75, 0, 0);
  const f = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 u;void main(){u=uv;vec3 p=position;p.y*=.08+uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying vec2 u;void main(){float a=pow(1.-abs(u.y-.5)*2.,2.)*pow(1.-u.x,1.5);gl_FragColor=vec4(.75,.95,1.,a*.17);}',
  }));
  f.position.set(-20, 46, -120); scene.add(f);
  return { m, f };
}

const etalonnage = {
  uniforms: { tDiffuse: { value: null }, temps: { value: 0 }, noir: { value: 1 }, grain: { value: 0.055 }, eclair: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float temps, noir, grain, eclair; varying vec2 u;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+temps*3.7)*43758.5453); }
    void main(){ vec2 c=u-.5; float r=dot(c,c); vec2 o=c*r*.011;
      vec3 x=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);
      x*=1.+eclair*.9; x=max(x*(1.-r*1.25),0.);
      float m=max(x.r,max(x.g,x.b))+1e-5; float k=m*1.12; k=pow(k,1.18); k=k/(1.+k*.16); k=min(k,1.+(k-1.)*.15*step(1.,k));
      x*=k/m; float exces=max(m-1.15,0.); x=mix(x,vec3(k),clamp(exces*.16,0.,.55));   // la teinte tient, seul l'excès blanchit
      x=pow(clamp(x,0.,1.),vec3(1./2.2)); x+=(h(gl_FragCoord.xy)-.5)*grain;
      gl_FragColor=vec4(x*(1.-noir),1.); }`,
};

/* ---------- Mise en scène ---------- */
export async function ouvrirLaRue({ canvas, section, intro = true, reduit = false, surEtat = () => {}, surAllumage = () => {} }) {
  await Promise.race([document.fonts.load('100px "Tilt Neon"', 'HÔTELCINÉMA'), new Promise((r) => setTimeout(r, 1800))]);
  const petit = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  const rendu = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  rendu.toneMapping = THREE.NoToneMapping;
  let dpr = Math.min(devicePixelRatio || 1, petit ? 1.5 : 1.75);
  const scene = new THREE.Scene(); scene.background = BRUME.clone().multiplyScalar(0.3); scene.fog = new THREE.FogExp2(BRUME.clone().multiplyScalar(0.55), 0.0205);
  const cam = new THREE.PerspectiveCamera(46, 1, 0.1, 400);
  graine = 7; batirRue(scene, petit);
  const halo = textureHalo(), lampes = reverberes(scene, halo), sky = ciel(scene);
  const neons = [
    { texte: 'HÔTEL', x: -6.35, y: 9.3, z: 33, h: 6.6, couleur: ROUGE, vertical: true },
    { texte: 'BAR', x: 6.3, y: 5.6, z: 24, h: 1.5, couleur: CYAN },
    { texte: 'TABAC', x: -6.2, y: 5.4, z: 17, h: 1.25, couleur: ROUGE },
    { texte: 'CINÉMA', x: 6.35, y: 9.4, z: 8, h: 7.4, couleur: CYAN, vertical: true },
    { texte: 'LIBRAIRIE', x: 7.05, y: 4.9, z: -7.6, h: 1.2, couleur: JAUNE, face: true },
    { texte: 'HÔTEL', x: -6.3, y: 7.6, z: -9.3, h: 5, couleur: ROUGE, vertical: true },
    { texte: 'BAR', x: 6.35, y: 5.9, z: -9.6, h: 1.25, couleur: CYAN },
  ].map((o) => enseigne(scene, halo, o));
  const porte = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 5.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.82, 0.05), fog: false }));
  porte.position.set(0, 2.55, FIN + 0.24); scene.add(porte);
  const aura = new THREE.Sprite(additif({ map: halo, color: '#f2b230', opacity: 0.5 })); aura.scale.set(20, 20, 1); aura.position.set(0, 3, FIN + 1); scene.add(aura);

  const homme = silhouette(false), pluvieux = silhouette(true);
  const attend = passant(scene, homme, 0.95, FIN + 4, 1.95);
  passant(scene, homme, -3.1, 11.5, 1.95);
  const braise = new THREE.Sprite(additif({ map: halo, color: '#ff6a2a', opacity: 1 })); braise.scale.setScalar(0.22); braise.position.set(-3.0, 1.52, 11.56); scene.add(braise);
  const marcheur = passant(scene, pluvieux, 6, -27, 2.15);

  scene.add(new THREE.HemisphereLight('#4f8796', '#06151a', 0.5));
  const lune = new THREE.DirectionalLight('#8cc6d8', 0.42); lune.position.set(-14, 40, 46); scene.add(lune);
  const pt = (c, i, x, y, z, d) => { const l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); scene.add(l); return l; };
  pt(LAMPE, 46, -4.9, 5, 27, 26); pt(ROUGE, 46, -4.6, 8.5, 33, 24); pt(CYAN, 52, 4.6, 9, 8, 26); pt(LAMPE, 42, -4.9, 5, 3, 24); pt(LAMPE, 50, 4.4, 5, -19, 28);
  pt('#ffb52e', 130, 0, 4, FIN + 5, 46); const eclat = pt('#ffb52e', 0, 0, 7.5, -7, 60);

  const sol = pave(scene, lampes, petit ? 512 : 1024), eau = pluie(scene, petit ? 2200 : 5200, lampes);
  const mat = matiereTitre(); let titre;

  const comp = new EffectComposer(rendu, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: petit ? 0 : 4 }));
  comp.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), petit ? 0.26 : 0.3, 0.62, 0.86); comp.addPass(bloom);
  const grade = new ShaderPass(etalonnage); comp.addPass(grade);

  // Le seul bon point de vue
  const PV = new THREE.Vector3(0, 1.9, 0), dir = new THREE.Vector3(), cible = new THREE.Vector3(), q0 = new THREE.Quaternion();
  let pente = 0;
  function cadrer() {
    const l = section.clientWidth || innerWidth, h = innerHeight; cam.aspect = l / h;
    cam.fov = cam.aspect < 0.95 ? 64 : 46; pente = THREE.MathUtils.degToRad(cam.aspect < 0.95 ? 9 : 7);
    cam.updateProjectionMatrix(); rendu.setPixelRatio(dpr); rendu.setSize(l, h, false); comp.setPixelRatio(dpr); comp.setSize(l, h);
    cam.position.copy(PV); cam.up.set(0, 1, 0); dir.set(0, Math.sin(pente), -Math.cos(pente)); cam.lookAt(cible.copy(PV).add(dir)); cam.updateMatrixWorld(); q0.copy(cam.quaternion);
    if (titre) { scene.remove(titre); titre.geometry.dispose(); } titre = construireTitre(scene, cam, mat);
  }
  cadrer();
  const V = (...a) => new THREE.Vector3(...a);
  const chemin = new THREE.CatmullRomCurve3([V(-3.6, 31, 53), V(2.6, 17, 40), V(3.4, 5.2, 27), V(-1.7, 0.95, 16.5), V(0.9, 1.25, 7), V(0.12, 1.86, 1.4), PV.clone()], false, 'centripetal');
  const regard = new THREE.CatmullRomCurve3([V(0.5, 0, 33), V(0, 1.5, 15), V(-0.5, 2.5, 4), V(0.6, 2.5, -12), V(0, 3.4, -16), V(0, 4.2, -18), PV.clone().addScaledVector(dir, 20)], false, 'centripetal');

  const DUREE = 9.6, souris = { x: 0, y: 0 }, doux = { x: 0, y: 0 };
  let t0 = null, allume = 0, avance = intro && !reduit ? 0 : 1, fini = avance === 1, visible = true, eclair = 0, dernier = 0, derive = 0, annonce = false;
  if (fini) { allume = 1; }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; souris.x = e.clientX / innerWidth * 2 - 1; souris.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '40px' }).observe(section);
  let rw = innerWidth; addEventListener('resize', () => { if (petit && innerWidth === rw) return; rw = innerWidth; cadrer(); if (reduit) requestAnimationFrame(() => image(performance.now())); });

  const mesures = [];
  function image(ms) {
    const t = ms / 1000, dt = Math.min(0.05, t - dernier || 0.016); dernier = t; derive += dt;
    if (t0 === null) t0 = t;
    const e = t - t0;
    if (!fini) {
      const x = borne((e - 0.5) / DUREE); avance = x < 1 ? (x * x * x * (x * (x * 6 - 15) + 10)) * 0.55 + (1 - Math.pow(1 - x, 2.4)) * 0.45 : 1;
      surEtat(e);
      if (x >= 0.965 && !annonce) { annonce = true; eclair = 1; surAllumage(); }
      if (annonce) allume = Math.min(1, allume + dt / 0.85);
      if (x >= 1 && allume >= 1) fini = true;
    }
    const haut = section.offsetHeight - innerHeight, s = reduit || haut < 50 ? 0 : borne(scrollY / haut);
    const u = avance;
    chemin.getPoint(u, cam.position); regard.getPoint(u, cible); cam.up.set(Math.sin((1 - u) * (1 - u) * 0.42), 1, 0); cam.lookAt(cible);
    if (u > 0.97) cam.quaternion.slerp(q0, lisse(0.97, 1, u));
    doux.x += (souris.x - doux.x) * Math.min(1, dt * 2.6); doux.y += (souris.y - doux.y) * Math.min(1, dt * 2.6);
    const libre = reduit ? 0 : lisse(0.9, 1, allume) * (1 - s);
    cam.position.x += (doux.x * 0.5 + Math.sin(derive * 0.42) * (petit ? 0.16 : 0.05)) * libre; cam.position.y -= doux.y * 0.16 * libre;
    if (s > 0) {
      const a = s * s * (2.2 - 1.2 * s); cam.position.z -= a * 64.4; cam.position.x += Math.sin(a * 5.2) * 1.3 * (1 - a); cam.position.y += a * 0.55;
      cam.rotateX(-pente * lisse(0, 0.35, s)); cam.rotateZ(Math.sin(a * 4.4) * -0.05 * (1 - a));
    }
    mat.uniforms.flou.value = reduit ? 0 : Math.max(lisse(0, 1, borne((0.93 - u) / 0.55)), lisse(0.03, 0.4, s) * 0.9);
    mat.uniforms.temps.value = derive; mat.uniforms.allume.value = allume; eclat.intensity = 46 * allume * (1 - s);
    eclair = Math.max(0, eclair - dt * 1.9); const ec = eclair * (0.6 + 0.4 * Math.sin(t * 60)); grade.uniforms.eclair.value = ec; sky.m.material.uniforms.eclair.value = ec;
    grade.uniforms.noir.value = reduit ? 0 : 1 - lisse(0.15, 1.5, e); grade.uniforms.temps.value = t % 10;
    sol.material.uniforms.temps.value = derive; sol.material.uniforms.allume.value = allume; eau.material.uniforms.temps.value = reduit ? 3 : derive; eau.material.uniforms.allume.value = allume * 0.4;
    sky.f.rotation.y = derive * 0.34; neons.forEach((n) => n(t));
    const m = (derive * 0.85) % 26; marcheur.position.x = 8 - m; marcheur.position.y = 1.055 + Math.abs(Math.sin(derive * 4.2)) * 0.035;
    braise.material.opacity = 0.55 + 0.45 * Math.sin(derive * 1.3); attend.visible = s < 0.9;
    comp.render(dt);
    // Si la machine peine, on allège la définition plutôt que la scène.
    if (mesures.push(dt) > 50) { const moy = mesures.reduce((a, b) => a + b) / mesures.length; mesures.length = 0; if (moy > 0.03 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.78); rendu.setPixelRatio(dpr); comp.setPixelRatio(dpr); } }
  }
  if (reduit) { image(performance.now()); image(performance.now() + 50); surEtat(99); return { passer() {}, rejouer() {} }; }
  const boucle = (ms) => { requestAnimationFrame(boucle); if (visible && !document.hidden) image(ms); else dernier = ms / 1000; };
  requestAnimationFrame(boucle); if (fini) surEtat(99);
  return {
    passer() { if (!fini && t0 !== null) t0 = Math.min(t0, dernier - DUREE * 0.93); },
    rejouer() { scrollTo(0, 0); t0 = null; allume = 0; avance = 0; fini = false; annonce = false; },
    debug: { image, set(a, l) { avance = a; allume = l; } },
  };
}
