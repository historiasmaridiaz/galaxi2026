/* =========================================================
   Galaxia de Amor — lógica principal (Three.js)
   No necesitas editar este archivo: todo se cambia en js/config.js
   ========================================================= */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const CFG = window.CONFIG || {};
const COL = Object.assign(
  { centro: "#ffe3f3", medio: "#ff4fa8", borde: "#8a0f55", corazon: "#ff5fae", texto: "#ff7cc0", corazones3D: "#ff2a5f" },
  CFG.colores || {}
);
const IS_MOBILE = Math.min(innerWidth, innerHeight) < 700;
const $ = (id) => document.getElementById(id);

/* ---------------------------------------------------------
   0. Rellenar la pantalla de inicio
   --------------------------------------------------------- */
$("introTitle").innerHTML = CFG.titulo || "Una Galaxia de<br>Amor para Ti";
$("introSub").textContent = CFG.subtitulo || "";
$("introEyebrow").textContent = CFG.etiqueta || "";
if (CFG.imagenIntro) $("introImg").src = CFG.imagenIntro;
else document.querySelector(".intro__photo").remove();

// La música la maneja js/player.js (window.Player)
const Player = window.Player || { duck() {}, unduck() {}, start() {} };

/* ---------------------------------------------------------
   Utilidades
   --------------------------------------------------------- */
const rand = (a, b) => a + Math.random() * (b - a);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function videoFrame(src) {
  // Saca un fotograma del video para usarlo como miniatura
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = src;
    const done = (r) => { v.removeAttribute("src"); v.load(); resolve(r); };
    const t = setTimeout(() => done(null), 6000);
    v.addEventListener("loadeddata", () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 3); }, { once: true });
    v.addEventListener("seeked", () => {
      clearTimeout(t);
      const c = document.createElement("canvas");
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext("2d").drawImage(v, 0, 0);
      done(c);
    }, { once: true });
    v.addEventListener("error", () => { clearTimeout(t); done(null); }, { once: true });
  });
}

function heartPoint(t) {
  // Curva clásica del corazón
  return {
    x: 16 * Math.pow(Math.sin(t), 3),
    y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
  };
}

function heartShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.35 * s);
  sh.bezierCurveTo(-0.05 * s, -0.25 * s, -0.5 * s, 0.0, -0.5 * s, 0.25 * s);
  sh.bezierCurveTo(-0.5 * s, 0.5 * s, -0.25 * s, 0.6 * s, 0, 0.42 * s);
  sh.bezierCurveTo(0.25 * s, 0.6 * s, 0.5 * s, 0.5 * s, 0.5 * s, 0.25 * s);
  sh.bezierCurveTo(0.5 * s, 0.0, 0.05 * s, -0.25 * s, 0, -0.35 * s);
  return sh;
}

/* ---------------------------------------------------------
   1. Escena Three.js
   --------------------------------------------------------- */
const container = $("scene");
const renderer = new THREE.WebGLRenderer({ antialias: !IS_MOBILE, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_MOBILE ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 1);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.012);

const camera = new THREE.PerspectiveCamera(IS_MOBILE ? 70 : 58, innerWidth / innerHeight, 0.1, 600);
const CAM_END = IS_MOBILE ? new THREE.Vector3(0, 9, 25) : new THREE.Vector3(0, 7.5, 21);
const CAM_START = new THREE.Vector3(0.01, 95, 0.01);
const TARGET = new THREE.Vector3(0, 2.2, 0);
camera.position.copy(CAM_START);
camera.lookAt(0, 0, 0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 7;
controls.maxDistance = 48;
controls.maxPolarAngle = Math.PI * 0.49;
controls.rotateSpeed = 0.6;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;
controls.target.copy(TARGET);
controls.enabled = false;

scene.add(new THREE.AmbientLight(0xffc0dd, 0.55));
const coreLight = new THREE.PointLight(0xff4f9a, 60, 40, 1.6);
coreLight.position.set(0, 2, 0);
scene.add(coreLight);
const topLight = new THREE.DirectionalLight(0xffffff, 0.8);
topLight.position.set(5, 12, 8);
scene.add(topLight);

/* --- Post-proceso (glow) --- */
let composer = null;
if (CFG.brillo !== false) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.55, 0.2));
  composer.addPass(new OutputPass());
}

/* --- Material de partículas con brillo titilante --- */
const pointsUniforms = {
  uTime: { value: 0 },
  uPixel: { value: renderer.getPixelRatio() },
};
function makePointsMaterial(sizeMul = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { ...pointsUniforms, uSize: { value: sizeMul } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uPixel; uniform float uSize;
      attribute float aSize; attribute float aPhase; attribute vec3 aColor;
      varying vec3 vColor; varying float vTw;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.65 + 0.35 * sin(uTime * 2.2 + aPhase);
        vTw = tw;
        vColor = aColor;
        gl_PointSize = aSize * uSize * uPixel * (42.0 / -mv.z) * tw;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vTw;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.0, d);
        a = pow(a, 1.6);
        gl_FragColor = vec4(vColor * (0.7 + 0.5 * vTw), a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
// Los uniforms compartidos se actualizan por referencia
const sharedTime = pointsUniforms.uTime;

function buildPoints(positions, colors, sizes, sizeMul) {
  const n = sizes.length;
  const phases = new Float32Array(n);
  for (let i = 0; i < n; i++) phases[i] = Math.random() * Math.PI * 2;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  g.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  return new THREE.Points(g, makePointsMaterial(sizeMul));
}

/* --- Grupo que gira (galaxia + todo lo que orbita) --- */
const galaxyGroup = new THREE.Group();
scene.add(galaxyGroup);
const orbitGroup = new THREE.Group(); // frases, fotos y corazones (giran un poco más lento)
scene.add(orbitGroup);

/* 1.1 Galaxia espiral */
(function buildGalaxy() {
  const N = Math.floor((CFG.particulasGalaxia || 28000) * (IS_MOBILE ? 0.55 : 1));
  const R = 19, ARMS = 3;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const cIn = new THREE.Color(COL.centro), cMid = new THREE.Color(COL.medio), cOut = new THREE.Color(COL.borde);
  const tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = 1.4 + Math.pow(Math.random(), 1.5) * R;
    const branch = ((i % ARMS) / ARMS) * Math.PI * 2;
    const spin = r * 0.38;
    const spread = 0.35 + r * 0.09;
    const rx = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * spread * 2.2;
    const rz = Math.pow(Math.random(), 2.5) * (Math.random() < 0.5 ? 1 : -1) * spread * 2.2;
    const ry = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * (0.25 + 0.6 * (1 - r / R));
    pos[i * 3] = Math.cos(branch + spin) * r + rx;
    pos[i * 3 + 1] = ry;
    pos[i * 3 + 2] = Math.sin(branch + spin) * r + rz;
    const t = Math.min(1, r / R);
    if (t < 0.35) tmp.copy(cIn).lerp(cMid, t / 0.35);
    else tmp.copy(cMid).lerp(cOut, (t - 0.35) / 0.65);
    if (Math.random() < 0.06) tmp.setRGB(1, 0.95, 0.98);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    size[i] = rand(0.6, 1.6) * (Math.random() < 0.03 ? 2.4 : 1);
  }
  galaxyGroup.add(buildPoints(pos, col, size, 1.4));

  // Polvo difuso de fondo del disco
  const M = Math.floor(N * 0.35);
  const p2 = new Float32Array(M * 3), c2 = new Float32Array(M * 3), s2 = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const r = 2 + Math.sqrt(Math.random()) * (R + 5);
    const a = Math.random() * Math.PI * 2;
    p2[i * 3] = Math.cos(a) * r; p2[i * 3 + 1] = rand(-0.2, 0.2); p2[i * 3 + 2] = Math.sin(a) * r;
    tmp.copy(cMid).lerp(cOut, r / (R + 5)).multiplyScalar(0.55);
    c2[i * 3] = tmp.r; c2[i * 3 + 1] = tmp.g; c2[i * 3 + 2] = tmp.b;
    s2[i] = rand(0.5, 1.1);
  }
  galaxyGroup.add(buildPoints(p2, c2, s2, 1.2));
})();

/* 1.2 Estrellas de fondo */
(function buildStars() {
  const N = IS_MOBILE ? 2500 : 5000;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const pink = new THREE.Color("#ff7ab8"), white = new THREE.Color("#ffffff");
  for (let i = 0; i < N; i++) {
    const r = rand(70, 220);
    const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-1, 1));
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.cos(ph);
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    const c = Math.random() < 0.4 ? pink : white;
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    size[i] = rand(1.5, 4);
  }
  const stars = buildPoints(pos, col, size, 1.6);
  stars.material.fog = false;
  scene.add(stars);
})();

/* 1.3 Agujero negro + disco de acreción */
const blackHole = new THREE.Group();
scene.add(blackHole);
(function buildBlackHole() {
  // Textura del disco (gradiente con remolinos)
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(S / 2, S / 2, S * 0.14, S / 2, S / 2, S / 2);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.12, "rgba(255,200,230,1)");
  grd.addColorStop(0.35, "rgba(255,80,160,0.9)");
  grd.addColorStop(0.7, "rgba(160,20,90,0.35)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = "lighter";
  for (let k = 0; k < 140; k++) {
    const r0 = rand(S * 0.16, S * 0.48), a0 = Math.random() * Math.PI * 2, len = rand(0.4, 1.4);
    g.strokeStyle = `rgba(255,${Math.floor(rand(150, 230))},${Math.floor(rand(200, 255))},${rand(0.05, 0.22)})`;
    g.lineWidth = rand(1, 3);
    g.beginPath();
    g.arc(S / 2, S / 2, r0, a0, a0 + len);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const disk = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 4.2, 128, 1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  disk.rotation.x = -Math.PI / 2;
  disk.name = "disk";
  blackHole.add(disk);

  const disk2 = disk.clone();
  disk2.material = disk.material.clone();
  disk2.material.opacity = 0.5;
  disk2.scale.setScalar(1.6);
  disk2.name = "disk2";
  blackHole.add(disk2);

  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 48), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  blackHole.add(hole);

  // Halo de luz
  const hc = document.createElement("canvas");
  hc.width = hc.height = 256;
  const hg = hc.getContext("2d");
  const hgr = hg.createRadialGradient(128, 128, 20, 128, 128, 128);
  hgr.addColorStop(0, "rgba(255,120,190,0.9)");
  hgr.addColorStop(0.4, "rgba(255,60,140,0.25)");
  hgr.addColorStop(1, "rgba(0,0,0,0)");
  hg.fillStyle = hgr; hg.fillRect(0, 0, 256, 256);
  const htex = new THREE.CanvasTexture(hc);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: htex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.set(9, 9, 1);
  blackHole.add(halo);
})();

/* 1.4 Corazón gigante de partículas */
const bigHeart = new THREE.Group();
bigHeart.position.set(0, 7.2, 0);
scene.add(bigHeart);
(function buildHeart() {
  const N = IS_MOBILE ? 5000 : 9000;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const base = new THREE.Color(COL.corazon), light = new THREE.Color("#ffd2ea"), tmp = new THREE.Color();
  const S = 0.2;
  for (let i = 0; i < N; i++) {
    const t = Math.random() * Math.PI * 2;
    const edge = Math.random() < 0.45;
    const k = edge ? rand(0.9, 1.04) : Math.pow(Math.random(), 0.5);
    const p = heartPoint(t);
    pos[i * 3] = p.x * S * k + rand(-0.05, 0.05);
    pos[i * 3 + 1] = p.y * S * k + rand(-0.05, 0.05);
    pos[i * 3 + 2] = rand(-0.5, 0.5) * (1 - k * 0.6);
    tmp.copy(base).lerp(light, edge ? rand(0.3, 0.9) : rand(0, 0.4));
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    size[i] = edge ? rand(0.8, 1.8) : rand(0.5, 1.3);
  }
  bigHeart.add(buildPoints(pos, col, size, 1.3));

  // Chispas que suben desde el agujero negro hasta el corazón
  const M = 700;
  const p2 = new Float32Array(M * 3), c2 = new Float32Array(M * 3), s2 = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const y = rand(-7, -1.5);
    const r = 0.15 + (y + 7) * 0.06 * Math.random();
    const a = Math.random() * Math.PI * 2;
    p2[i * 3] = Math.cos(a) * r; p2[i * 3 + 1] = y; p2[i * 3 + 2] = Math.sin(a) * r;
    tmp.copy(base).lerp(light, Math.random());
    c2[i * 3] = tmp.r; c2[i * 3 + 1] = tmp.g; c2[i * 3 + 2] = tmp.b;
    s2[i] = rand(0.5, 1.2);
  }
  const stream = buildPoints(p2, c2, s2, 1.2);
  stream.name = "stream";
  bigHeart.add(stream);

  // Zona invisible para poder tocar el corazón
  const hit = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = -0.5;
  hit.name = "heartHit";
  bigHeart.add(hit);
})();

/* 1.5 Frases que orbitan */
function textTexture(text) {
  const font = `700 64px "Space Mono", "Courier New", monospace`;
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 80;
  c.width = w; c.height = 110;
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = COL.texto;
  g.shadowBlur = 18;
  g.fillStyle = COL.texto;
  g.fillText(text, w / 2, 56);
  g.shadowBlur = 0;
  g.fillStyle = "rgba(255,235,245,0.85)";
  g.fillText(text, w / 2, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return { tex, aspect: w / c.height };
}

const floatingTexts = [];
function buildTexts() {
  const frases = (CFG.frases || []).filter(Boolean);
  if (!frases.length) return;
  const total = Math.min(36, Math.max(frases.length * 2, 16));
  const cache = new Map();
  for (let i = 0; i < total; i++) {
    const txt = frases[i % frases.length];
    if (!cache.has(txt)) cache.set(txt, textTexture(txt));
    const { tex, aspect } = cache.get(txt);
    const h = rand(0.5, 0.75);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(h * aspect, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    const pivot = new THREE.Group();
    const ring = i % 3;
    const r = ring === 0 ? rand(6, 9) : ring === 1 ? rand(10, 13.5) : rand(14.5, 18);
    pivot.rotation.y = (i / total) * Math.PI * 2 + rand(-0.15, 0.15);
    mesh.position.set(0, rand(0.25, 0.9), r);
    mesh.rotation.x = -Math.PI / 2 + 0.35; // casi acostada sobre el disco
    pivot.add(mesh);
    orbitGroup.add(pivot);
    floatingTexts.push({ mesh, base: mesh.position.y, phase: Math.random() * 6 });
  }
}

/* 1.6 Corazones 3D flotando */
const floatingHearts = [];
(function buildHearts() {
  const geo = new THREE.ExtrudeGeometry(heartShape(1), { depth: 0.18, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4, curveSegments: 18 });
  geo.center();
  const mat = new THREE.MeshStandardMaterial({ color: COL.corazones3D, emissive: COL.corazones3D, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.1 });
  const N = IS_MOBILE ? 16 : 26;
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(geo, mat);
    const r = rand(4.5, 18), a = Math.random() * Math.PI * 2;
    m.position.set(Math.cos(a) * r, rand(0.6, 4.5), Math.sin(a) * r);
    m.scale.setScalar(rand(0.5, 1.1));
    m.rotation.set(rand(-0.3, 0.3), Math.random() * Math.PI * 2, rand(-0.3, 0.3));
    orbitGroup.add(m);
    floatingHearts.push({ m, base: m.position.y, phase: Math.random() * 6, spin: rand(0.3, 0.9) });
  }
})();

/* 1.7 Recuerdos (fotos / videos) clicables */
const memorySprites = [];
function memoryTexture(source, isVideo) {
  const S = 320, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const cx = S / 2, R = S / 2 - 26;
  // glow
  g.shadowColor = "rgba(255,80,160,0.95)";
  g.shadowBlur = 24;
  g.fillStyle = "#ff5fae";
  g.beginPath(); g.arc(cx, cx, R + 7, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0;
  // foto recortada en círculo
  g.save();
  g.beginPath(); g.arc(cx, cx, R, 0, Math.PI * 2); g.clip();
  if (source) {
    const sw = source.videoWidth || source.naturalWidth || source.width;
    const sh = source.videoHeight || source.naturalHeight || source.height;
    const s = Math.max((R * 2) / sw, (R * 2) / sh);
    g.drawImage(source, cx - (sw * s) / 2, cx - (sh * s) / 2, sw * s, sh * s);
  } else {
    const gr = g.createLinearGradient(0, 0, S, S);
    gr.addColorStop(0, "#5a0d33"); gr.addColorStop(1, "#ff5fae");
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  g.restore();
  // borde blanco
  g.lineWidth = 6; g.strokeStyle = "rgba(255,240,247,0.95)";
  g.beginPath(); g.arc(cx, cx, R, 0, Math.PI * 2); g.stroke();
  // icono
  if (isVideo) {
    g.fillStyle = "rgba(0,0,0,0.45)";
    g.beginPath(); g.arc(cx, cx, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.moveTo(cx - 13, cx - 22); g.lineTo(cx + 24, cx); g.lineTo(cx - 13, cx + 22); g.closePath(); g.fill();
  }
  // corazoncito en la esquina
  g.save();
  g.translate(S - 58, S - 58);
  g.fillStyle = "#fff";
  g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e8174d";
  g.font = "30px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("♥", 0, 2);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

async function buildMemories() {
  const list = CFG.recuerdos || [];
  const n = list.length;
  await Promise.all(list.map(async (item, i) => {
    const isVideo = item.tipo === "video";
    let src = null;
    if (isVideo) src = item.miniatura ? await loadImage(item.miniatura) : await videoFrame(item.archivo);
    else src = await loadImage(item.archivo);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: memoryTexture(src, isVideo), transparent: true, depthWrite: false }));
    const ring = i % 2;
    const r = ring ? rand(11, 15) : rand(6.5, 9.5);
    const a = (i / Math.max(n, 1)) * Math.PI * 2 + rand(-0.2, 0.2);
    sprite.position.set(Math.cos(a) * r, rand(1.6, 3.4), Math.sin(a) * r);
    const sc = IS_MOBILE ? 2.2 : 1.9;
    sprite.scale.set(sc, sc, 1);
    sprite.userData = { item, base: sprite.position.y, phase: Math.random() * 6, scale: sc };
    sprite.userData.index = i;
    orbitGroup.add(sprite);
    memorySprites.push(sprite);
  }));
  memorySprites.sort((a, b) => a.userData.index - b.userData.index);
}

/* ---------------------------------------------------------
   2. Interacción (tocar fotos)
   --------------------------------------------------------- */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null, hovered = null, modalOpen = false, letterOpen = false;

let heartHover = false;
function pick(clientX, clientY) {
  pointer.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...memorySprites, bigHeart.getObjectByName("heartHit")], false);
  return hits.length ? hits[0].object : null;
}

renderer.domElement.addEventListener("pointerdown", (e) => { downPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!downPos || modalOpen || letterOpen || !controls.enabled) return;
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (moved > 8) return;
  const obj = pick(e.clientX, e.clientY);
  if (!obj) return;
  if (obj.name === "heartHit") openLetter();
  else openModal(memorySprites.indexOf(obj));
});
renderer.domElement.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || modalOpen || letterOpen) return;
  const obj = pick(e.clientX, e.clientY);
  heartHover = !!obj && obj.name === "heartHit";
  hovered = heartHover ? null : obj;
  container.classList.toggle("is-pointer", !!obj);
});

/* --- Tarjeta (modal) --- */
const modal = $("modal");
let currentMem = 0;
function showMemory(i) {
  const list = CFG.recuerdos || [];
  if (!list.length) return;
  currentMem = (i + list.length) % list.length;
  const item = list[currentMem];
  const media = $("modalMedia");
  const old = media.querySelector("video");
  if (old) old.pause();
  media.innerHTML = "";
  if (item.tipo === "video") {
    const v = document.createElement("video");
    v.src = item.archivo; v.controls = true; v.playsInline = true; v.autoplay = true;
    v.className = "fg";
    if (item.miniatura) v.poster = item.miniatura;
    v.addEventListener("play", () => Player.duck());
    media.appendChild(v);
  } else {
    const bg = document.createElement("img");
    bg.src = item.archivo; bg.className = "bg"; bg.alt = "";
    const img = document.createElement("img");
    img.src = item.archivo; img.alt = item.titulo || ""; img.className = "fg";
    media.append(bg, img);
  }
  $("modalTitle").textContent = item.titulo || "";
  $("modalText").textContent = item.texto || "";
  $("modalCount").textContent = `${String(currentMem + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
}
function openModal(index) {
  modalOpen = true;
  controls.autoRotate = false;
  showMemory(index);
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
}
$("prevMem").addEventListener("click", () => showMemory(currentMem - 1));
$("nextMem").addEventListener("click", () => showMemory(currentMem + 1));
function closeModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  const v = modal.querySelector("video");
  if (v) { v.pause(); Player.unduck(); }
  setTimeout(() => { if (!modal.classList.contains("is-open")) $("modalMedia").innerHTML = ""; }, 450);
  modalOpen = false;
  controls.autoRotate = true;
}
$("closeBtn").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
addEventListener("keydown", (e) => {
  if (modalOpen) {
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") showMemory(currentMem - 1);
    if (e.key === "ArrowRight") showMemory(currentMem + 1);
  } else if (letterOpen && e.key === "Escape") closeLetter();
});
// deslizar con el dedo en la tarjeta
let swipeX = null;
$("modalMedia").addEventListener("touchstart", (e) => { swipeX = e.touches[0].clientX; }, { passive: true });
$("modalMedia").addEventListener("touchend", (e) => {
  if (swipeX === null) return;
  const dx = e.changedTouches[0].clientX - swipeX;
  if (Math.abs(dx) > 45) showMemory(currentMem + (dx < 0 ? 1 : -1));
  swipeX = null;
});

/* ---------------------------------------------------------
   3. Transición hiperespacio (canvas 2D)
   --------------------------------------------------------- */
function runWarp(duration = 2600) {
  const cv = $("warp"), g = cv.getContext("2d");
  const dpr = Math.min(devicePixelRatio, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  g.scale(dpr, dpr);
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
  const colors = ["#ffffff", "#ff4fa8", "#ff8cc6", "#ff1f7a", "#ffd1e8"];
  const stars = Array.from({ length: IS_MOBILE ? 500 : 900 }, () => ({
    x: rand(-W, W), y: rand(-H, H), z: rand(0.1, 1), pz: 0,
    c: colors[Math.floor(Math.random() * colors.length)], s: rand(0.8, 2.6),
  }));
  stars.forEach((s) => (s.pz = s.z));
  cv.classList.add("is-on");
  const t0 = performance.now();
  return new Promise((resolve) => {
    (function frame(now) {
      const t = Math.min(1, (now - t0) / duration);
      const speed = 0.004 + Math.pow(t, 2) * 0.05;
      g.fillStyle = `rgba(0,0,0,${0.35 - t * 0.2})`;
      g.fillRect(0, 0, W, H);
      for (const s of stars) {
        s.pz = s.z;
        s.z -= speed;
        if (s.z <= 0.02) { s.z = 1; s.pz = 1; s.x = rand(-W, W); s.y = rand(-H, H); }
        const k = 0.5 / s.z, pk = 0.5 / s.pz;
        const x = cx + s.x * k * 0.5, y = cy + s.y * k * 0.5;
        const px = cx + s.x * pk * 0.5, py = cy + s.y * pk * 0.5;
        g.strokeStyle = s.c;
        g.lineWidth = s.s * (1 - s.z) * 2.2 + 0.3;
        g.lineCap = "round";
        g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      }
      // núcleo oscuro (agujero negro al centro)
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, 60 + t * 80);
      rg.addColorStop(0, "rgba(0,0,0,1)"); rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 60 + t * 80, 0, Math.PI * 2); g.fill();
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    })(t0);
  }).then(() => {
    cv.classList.remove("is-on");
    setTimeout(() => cv.remove(), 1000);
  });
}

/* ---------------------------------------------------------
   4. Animación principal
   --------------------------------------------------------- */
const clock = new THREE.Clock();
let flyStart = -1;
const FLY_TIME = 4.2;
const tmpV = new THREE.Vector3();
let running = false;
let heartScale = 1;

function animate() {
  if (!running) return;
  requestAnimationFrame(animate);
  if (letterOpen && $("letter").classList.contains("is-on-top")) { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  sharedTime.value = t;

  galaxyGroup.rotation.y += dt * 0.06;
  orbitGroup.rotation.y += dt * 0.035;
  const disk = blackHole.getObjectByName("disk");
  const disk2 = blackHole.getObjectByName("disk2");
  disk.rotation.z -= dt * 0.9;
  disk2.rotation.z -= dt * 0.35;

  // Corazón: late y mira a la cámara
  const beat = 1 + 0.05 * Math.pow(Math.max(0, Math.sin(t * 2.6)), 8) + 0.02 * Math.sin(t * 1.3);
  heartScale += ((heartHover ? 1.08 : 1) - heartScale) * 0.12;
  bigHeart.children[0].scale.setScalar(beat * heartScale);
  bigHeart.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  bigHeart.position.y = 7.2 + Math.sin(t * 0.8) * 0.25;
  const stream = bigHeart.getObjectByName("stream");
  stream.rotation.y += dt * 1.2;

  for (const f of floatingTexts) f.mesh.position.y = f.base + Math.sin(t * 0.9 + f.phase) * 0.15;
  for (const h of floatingHearts) {
    h.m.position.y = h.base + Math.sin(t * 1.1 + h.phase) * 0.35;
    h.m.rotation.y += dt * h.spin;
  }
  for (const s of memorySprites) {
    const u = s.userData;
    s.position.y = u.base + Math.sin(t * 1.2 + u.phase) * 0.25;
    const target = s === hovered ? u.scale * 1.15 : u.scale;
    const cur = s.scale.x + (target - s.scale.x) * 0.15;
    s.scale.set(cur, cur, 1);
  }

  // Vuelo de entrada de la cámara
  if (flyStart >= 0) {
    const k = Math.min(1, (t - flyStart) / FLY_TIME);
    const e = easeInOut(k);
    tmpV.copy(CAM_START).lerp(CAM_END, e);
    // pequeña curva en espiral durante el vuelo
    const ang = (1 - e) * 1.4;
    const x = tmpV.x * Math.cos(ang) - tmpV.z * Math.sin(ang);
    const z = tmpV.x * Math.sin(ang) + tmpV.z * Math.cos(ang);
    camera.position.set(x, tmpV.y, z);
    camera.lookAt(tmpV.set(0, 0, 0).lerp(TARGET, e));
    if (k >= 1) {
      flyStart = -1;
      controls.enabled = true;
      controls.update();
      showHint();
    }
  } else if (controls.enabled) {
    controls.update();
  }

  if (composer) composer.render(); else renderer.render(scene, camera);
}

function showHint() {
  const hint = $("hint");
  if (!CFG.pista) return;
  hint.textContent = CFG.pista;
  hint.classList.add("is-on");
  setTimeout(() => hint.classList.remove("is-on"), 5500);
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (composer) composer.setSize(innerWidth, innerHeight);
});

/* ---------------------------------------------------------
   5. La carta
   --------------------------------------------------------- */
const CARTA = window.CARTA || { titulo: "", para: "", capitulos: [], firma: [] };
const letterEl = $("letter"), letterScroll = $("letterScroll");

// Poema de la carta: alternar idioma sin recargar ni interrumpir la música.
function buildPoem(poem) {
  const section = document.createElement("section");
  section.id = "poema-kathy";
  section.className = "paper-poem reveal";
  section.setAttribute("aria-labelledby", "poem-title");
  const header = document.createElement("div");
  header.className = "paper-poem__header";
  const heading = document.createElement("div");
  const kicker = document.createElement("span");
  kicker.className = "paper-poem__kicker";
  kicker.textContent = "Versos entre estrellas";
  const title = document.createElement("h4");
  title.id = "poem-title";
  title.textContent = poem.titulo;
  heading.append(kicker, title);
  const button = document.createElement("button");
  button.type = "button";
  button.id = "poem-translate";
  button.className = "paper-poem__translate";
  button.setAttribute("aria-controls", "poem-fr poem-es");
  header.append(heading, button);
  const lang = document.createElement("span");
  lang.id = "poem-lang";
  lang.className = "paper-poem__lang";
  lang.setAttribute("aria-live", "polite");
  function textPanel(code) {
    const p = document.createElement("p");
    p.id = "poem-" + code;
    p.lang = code;
    p.textContent = poem[code];
    return p;
  }
  const french = textPanel("fr"), spanish = textPanel("es");
  const ornament = document.createElement("div");
  ornament.className = "paper-poem__ornament";
  ornament.setAttribute("aria-hidden", "true");
  ornament.textContent = "✧";
  section.append(header, lang, french, spanish, ornament);
  let inSpanish = false;
  function renderLanguage() {
    french.hidden = inSpanish;
    spanish.hidden = !inSpanish;
    button.textContent = inSpanish ? "Ver en francés" : "Traducir";
    button.setAttribute("aria-label", inSpanish ? "Mostrar el poema en francés" : "Traducir el poema al español");
    button.setAttribute("aria-pressed", String(inSpanish));
    lang.textContent = inSpanish ? "Español · ES" : "Francés · FR";
  }
  button.addEventListener("click", () => { inSpanish = !inSpanish; renderLanguage(); });
  renderLanguage();
  return section;
}

(function buildLetter() {
  $("letterTitle").textContent = CARTA.titulo || "";
  $("letterTo").textContent = CARTA.para || "";
  const body = $("letterBody"), nav = $("chapters");
  (CARTA.capitulos || []).forEach((cap, i) => {
    const h = document.createElement("h3");
    h.id = "cap-" + i;
    h.textContent = cap.titulo;
    h.className = "reveal";
    body.appendChild(h);
    const chip = document.createElement("button");
    chip.textContent = cap.titulo.slice(0, 34) + (cap.titulo.length > 34 ? "…" : "");
    chip.addEventListener("click", () => h.scrollIntoView({ behavior: "smooth", block: "start" }));
    nav.appendChild(chip);
    (cap.parrafos || []).forEach((t) => {
      if (t && typeof t === "object" && t.tipo === "poema") {
        body.appendChild(buildPoem(t));
        return;
      }
      const p = document.createElement("p");
      p.textContent = t;
      p.className = "reveal";
      body.appendChild(p);
    });
  });
  const sign = $("letterSign");
  (CARTA.firma || []).forEach((line, i) => {
    if (i) sign.appendChild(document.createElement("br"));
    sign.appendChild(document.createTextNode(line));
  });

  // Video de guitarra
  $("videoPoster").src = CFG.portadaVideo || "";
  $("videoLabel").textContent = CFG.textoVideo || "";
  const v = $("letterVideo");
  if (CFG.videoCarta) {
    if (CFG.portadaVideo) v.poster = CFG.portadaVideo;
    v.addEventListener("loadedmetadata", () => { v.hidden = false; $("videoPlaceholder").hidden = true; });
    v.addEventListener("error", () => { v.hidden = true; $("videoPlaceholder").hidden = false; });
    v.addEventListener("play", () => Player.duck());
    v.addEventListener("pause", () => Player.unduck());
    v.addEventListener("ended", () => Player.unduck());
    v.preload = "metadata";
    v.src = CFG.videoCarta;
  }

  // Final con flores
  const F = CFG.final || {};
  $("flowersTitle").innerHTML = F.titulo || "";
  $("flowersText").textContent = F.texto || "";
  $("flowersNote").textContent = F.nota || "";
  $("flowersSign").textContent = F.firma || "";
  buildBouquet();
})();

const revealObs = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); revealObs.unobserve(e.target); } });
}, { root: letterScroll, threshold: 0.08 });
letterEl.querySelectorAll(".reveal").forEach((el) => revealObs.observe(el));

letterScroll.addEventListener("scroll", () => {
  const max = letterScroll.scrollHeight - letterScroll.clientHeight;
  $("letterProgress").style.width = (max > 0 ? (100 * letterScroll.scrollTop) / max : 0) + "%";
}, { passive: true });

function openLetter() {
  if (letterOpen) return;
  letterOpen = true;
  if (modalOpen) closeModal();
  controls.autoRotate = false;
  letterEl.classList.add("is-open");
  letterEl.setAttribute("aria-hidden", "false");
  $("hint").classList.remove("is-on");
  // cuando termina el fundido, dejamos de dibujar la galaxia para ahorrar batería
  setTimeout(() => { if (letterOpen) letterEl.classList.add("is-on-top"); }, 850);
}
function closeLetter() {
  letterOpen = false;
  letterEl.classList.remove("is-on-top", "is-open");
  letterEl.setAttribute("aria-hidden", "true");
  const v = $("letterVideo");
  if (!v.paused) v.pause();
  Player.unduck();
  controls.autoRotate = true;
}
$("letterBtn").addEventListener("click", openLetter);
$("letterClose").addEventListener("click", closeLetter);
$("backGalaxy").addEventListener("click", closeLetter);
$("toFlowers").addEventListener("click", () => {
  const f = $("flowers");
  f.hidden = false;
  requestAnimationFrame(() => f.scrollIntoView({ behavior: "smooth", block: "start" }));
});
new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $("bouquet").classList.add("bloom"); }),
  { root: letterScroll, threshold: 0.15 }).observe($("bouquet"));

function buildBouquet() {
  const svg = $("bouquet"), NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent = svg) => {
    const x = document.createElementNS(NS, tag);
    for (const k in attrs) x.setAttribute(k, attrs[k]);
    parent.append(x);
    return x;
  };
  const defs = el("defs", {});
  const lg = el("radialGradient", { id: "petalGlow" }, defs);
  el("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": ".35" }, lg);
  el("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": "0" }, lg);
  const flowers = [
    [105, 176, "tulip", "#f8a2c3"], [158, 96, "lily", "#fa779e"], [215, 65, "tulip", "#e66d98"],
    [274, 99, "lily", "#e6a6f5"], [324, 177, "tulip", "#ff849b"], [95, 260, "lily", "#e5a4f2"],
    [169, 198, "lily", "#ff9bb9"], [249, 174, "tulip", "#fbc4dc"], [304, 251, "lily", "#ed749e"],
    [210, 265, "tulip", "#bd9cf6"],
  ];
  flowers.forEach(([x, y, type, color], i) => {
    const g = el("g", { class: "flower", style: `--delay:${i * 0.13}s` });
    el("path", { d: `M210 426 Q${x + 30} ${y + 115} ${x} ${y + 18}`, fill: "none", stroke: "#79b79a", "stroke-width": "4", "stroke-linecap": "round" }, g);
    el("path", { d: `M${(x + 210) / 2} ${y + 100} q-52 -38 -65 -9 q40 26 65 9 M${(x + 210) / 2} ${y + 130} q48 -55 59 -23 q-24 30 -59 23`, fill: "#629d83" }, g);
    const b = el("g", { transform: `translate(${x} ${y})` }, g);
    const inner = el("g", {}, b);
    if (type === "tulip") {
      el("path", { d: "M0 26 C-34 19 -30 -12 -24 -29 L-7 -14 L0 -34 L12 -15 L27 -29 C35 6 23 24 0 26Z", fill: color, stroke: "#ffe7f5", "stroke-width": "1.4" }, inner);
      el("path", { d: "M0 26 Q-15 2 0 -34 Q17 2 0 26", fill: "#ffffff", opacity: ".22" }, inner);
    } else {
      for (let j = 0; j < 6; j++) {
        const a = (-Math.PI / 2) + (j * Math.PI / 3);
        const cx = Math.cos(a) * 12;
        const cy = Math.sin(a) * 10;
        el("ellipse", { cx, cy, rx: 10, ry: 22, transform: `rotate(${(a * 180 / Math.PI) + 90} ${cx} ${cy})`, fill: color, stroke: "#ffe6f2", "stroke-width": ".9" }, inner);
      }
      el("circle", { cx: 0, cy: 0, r: 7, fill: "#fff4b0", opacity: ".95" }, inner);
      for (let j = 0; j < 6; j++) {
        const a = (-Math.PI / 2) + (j * Math.PI / 3);
        const x1 = Math.cos(a) * 4;
        const y1 = Math.sin(a) * 4;
        const x2 = Math.cos(a) * 17;
        const y2 = Math.sin(a) * 17;
        el("line", { x1, y1, x2, y2, stroke: "#a86d32", "stroke-width": "1.2", "stroke-linecap": "round", opacity: ".8" }, inner);
      }
      el("circle", { cx: 0, cy: 0, r: 18, fill: "url(#petalGlow)" }, inner);
    }
  });
  const stars = [
    [62, 88, 7], [116, 45, 5], [184, 28, 6], [246, 36, 5], [321, 55, 7], [364, 112, 5],
    [382, 186, 6], [359, 262, 5], [319, 323, 7], [270, 355, 5], [210, 378, 6], [144, 358, 5],
    [92, 316, 6], [52, 248, 5], [38, 164, 6]
  ];
  stars.forEach(([x, y, r], i) => {
    const star = el("path", { class: "star", style: `--delay:${0.2 + i * 0.08}s`, d: `M ${x} ${y-r} L ${x+r*0.28} ${y-r*0.28} L ${x+r} ${y} L ${x+r*0.28} ${y+r*0.28} L ${x} ${y+r} L ${x-r*0.28} ${y+r*0.28} L ${x-r} ${y} L ${x-r*0.28} ${y-r*0.28} Z`, fill: i % 3 === 0 ? "#fff6b8" : (i % 3 === 1 ? "#ffd5ef" : "#d8d0ff"), stroke: "rgba(255,255,255,.75)", "stroke-width": ".7" });
    star.setAttribute("opacity", ".9");
  });
  el("path", { d: "M207 405 Q143 370 158 409 Q169 431 207 415 Q255 380 266 407 Q262 431 211 415 L242 459 L226 451 L207 423 L181 455 L169 450Z", fill: "#e5a3c4", stroke: "#ffe1f3", "stroke-width": "2" });
}

/* ---------------------------------------------------------
   6. Inicio
   --------------------------------------------------------- */
async function prepare() {
  try { await document.fonts.load('700 64px "Space Mono"'); } catch (_) {}
  buildTexts();
  await buildMemories();
  // Pre-compilar shaders con un render oculto
  renderer.compile(scene, camera);
  const btn = $("enterBtn");
  btn.textContent = CFG.botonEntrar || "Entrar a nuestro universo";
  btn.disabled = false;
}

$("enterBtn").addEventListener("click", async () => {
  Player.start();
  $("intro").classList.add("is-hidden");
  const warp = runWarp(2600);
  // La galaxia aparece mientras termina el hiperespacio
  setTimeout(() => {
    running = true;
    clock.start();
    flyStart = 0;
    animate();
    container.classList.add("is-on");
    setTimeout(() => $("letterBtn").classList.add("is-on"), 4200);
  }, 1900);
  await warp;
  setTimeout(() => $("intro").remove(), 1000);
}, { once: true });

prepare();
