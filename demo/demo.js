import * as THREE from 'three';
import { OrbitControls } from '../lib/OrbitControls.js';
import { RoomEnvironment } from '../lib/RoomEnvironment.js';
import { World, KN, HALL, CAM, DOCK, etiketMetni, arizaVerildi, rng } from '../lib/sim.js';
import { buildPlant, buildCrate } from '../lib/plant.js';
import { buildRobot } from '../lib/robot.js';
const $ = (i) => document.getElementById(i),
  Q = new URLSearchParams(location.search),
  mob = matchMedia('(max-width:900px)').matches;
const num = (v, d = 1) => v.toFixed(d).replace('.', ',');

let ren;
try {
  ren = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('sahne').insertAdjacentHTML(
    'beforeend',
    '<div id="hata"><p>Bu tarayıcı 3B görüntüyü (WebGL) açamadı. Güncel bir Chrome ile dene.</p></div>',
  );
  throw e;
}
ren.setPixelRatio(Math.min(devicePixelRatio || 1, mob ? 1.5 : 2));
ren.shadowMap.enabled = true;
ren.shadowMap.type = THREE.PCFSoftShadowMap;
ren.shadowMap.autoUpdate = false;
ren.toneMapping = THREE.ACESFilmicToneMapping;
ren.toneMappingExposure = 0.8;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#dfe5e6');
scene.environment = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const sun = new THREE.DirectionalLight('#fff3df', 2.5);
sun.position.set(-5, 10, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 2, far: 24 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun, new THREE.HemisphereLight('#eaf4ff', '#a8a294', 0.7));
const cam = new THREE.PerspectiveCamera(36, 1, 0.05, 90);
cam.layers.enable(1);
const orb = new OrbitControls(cam, $('gl'));
orb.enableDamping = true;
orb.maxPolarAngle = 1.45;
orb.minDistance = 0.8;
orb.maxDistance = 40;
const home = () => {
  const a = $('sahne').clientWidth / $('sahne').clientHeight,
    k = Math.max(1, 1.62 / a);
  cam.position.set(-3.6 * k, 8.6 * k, 9.6 * k);
  orb.target.set(0.1, 0, 0.75);
};
home();
const plant = buildPlant(scene),
  vis = { d: buildRobot('d'), y: buildRobot('y') };
scene.add(vis.d, vis.y);

/* yalnız ana kameranın gördüğü katman: LiDAR noktaları, izler */
const ov = new THREE.Group();
scene.add(ov);
const lay = (o) => {
  o.traverse((q) => q.layers.set(1));
  return o;
};
const pts = new THREE.Points(
  new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(144 * 3), 3)),
  new THREE.PointsMaterial({ color: '#e01f1f', size: 0.055 }),
);
pts.frustumCulled = false;
ov.add(lay(pts));
const dots = (c, r, h) => {
  const m = new THREE.InstancedMesh(
    new THREE.CircleGeometry(r, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: c, toneMapped: false }),
    1600,
  );
  m.count = 0;
  m.frustumCulled = false;
  m.userData.h = h;
  ov.add(lay(m));
  return m;
};
const tr = { d: [dots('#1f63a8', 0.015, 0.006), dots('#cf3a12', 0.009, 0.008)], y: [dots('#7a7a74', 0.013, 0.005)] },
  way = dots('#ffffff', 0.016, 0.007),
  mx = new THREE.Matrix4();
const fill = (m, a, every = 1) => {
  let n = 0;
  for (let i = 0; i < a.length && n < 1600; i += every) m.setMatrixAt(n++, mx.makeTranslation(a[i][0], m.userData.h, -a[i][1]));
  m.count = n;
  m.instanceMatrix.needsUpdate = true;
};

/* ---- robot kamerası: sahneyi robotun gözünden çiz, bulanıklık ve gürültü ekle, gerçek çözücüye ver ---- */
const RT = new THREE.WebGLRenderTarget(CAM.w, CAM.H, { samples: 4 }),
  rc = new THREE.PerspectiveCamera((2 * Math.atan(CAM.H / 2 / CAM.fx) * 180) / Math.PI, CAM.w / CAM.H, 0.03, 30),
  buf = new Uint8Array(CAM.w * CAM.H * 4),
  kc = $('kc').getContext('2d'),
  img = new ImageData(CAM.w, CAM.H),
  tmp = document.createElement('canvas');
tmp.width = CAM.w;
tmp.height = CAM.H;
const tc = tmp.getContext('2d');
const G = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  const l = (i / 255) * 0.95;
  G[i] = 255 * Math.min(1, l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055);
}
const NZ = new Float32Array(65536);
let kameraRastgele = rng(1); // kamera gürültüsü ve parlama; her görevde tohumdan yeniden kurulur
for (let i = 0; i < 65536; i++) NZ[i] = kameraRastgele.n();
const LIGHT = {
  normal: { te: 1 / 120, g: 1, n: 3 },
  los: { te: 1 / 30, g: 0.42, n: 11 },
  parlama: { te: 1 / 120, g: 1, n: 3, glare: 1 },
};
let light = 'normal',
  gl = [0.3, 0.2];
function shoot(r, quick) {
  // quick: yalnız ekranda gösterilecek kare, bulanıklık hesabı yok
  const L = LIGHT[light],
    n = quick ? 1 : Math.max(1, Math.min(8, Math.ceil(((Math.abs(r.om) * CAM.fx + Math.abs(r.v) * 60) * L.te) / 1.3))),
    sum = n > 1 ? new Uint16Array(CAM.w * CAM.H * 3) : null,
    me = vis[r.kind];
  me.visible = false;
  const old = ren.getRenderTarget();
  for (let k = 0; k < n; k++) {
    const u = n > 1 ? (k / (n - 1) - 0.5) * L.te : 0,
      th = r.th + r.om * u,
      x = r.x + r.v * u * Math.cos(th),
      y = r.y + r.v * u * Math.sin(th);
    rc.position.set(x + CAM.f * Math.cos(th), CAM.h, -(y + CAM.f * Math.sin(th)));
    rc.rotation.set(0, th - Math.PI / 2, 0);
    rc.updateMatrixWorld();
    ren.setRenderTarget(RT);
    ren.render(scene, rc);
    ren.readRenderTargetPixels(RT, 0, 0, CAM.w, CAM.H, buf);
    if (sum)
      for (let i = 0, j = 0; i < buf.length; i += 4) {
        sum[j++] += G[buf[i]];
        sum[j++] += G[buf[i + 1]];
        sum[j++] += G[buf[i + 2]];
      }
  }
  ren.setRenderTarget(old);
  me.visible = true;
  const g = new Uint8Array(CAM.w * CAM.H),
    D = img.data,
    z0 = (kameraRastgele() * 65536) | 0;
  let gx = 0,
    gy = 0,
    gr = 0;
  if (L.glare && r.target) {
    const c = Math.cos(r.th),
      s = Math.sin(r.th),
      dx = r.target.x - r.x - CAM.f * c,
      dy = r.target.y - r.y - CAM.f * s,
      z = dx * c + dy * s,
      q = (CAM.fx * 0.09) / z;
    const lat = -(r.x + CAM.f * c - r.target.x) * r.target.ny + (r.y + CAM.f * s - r.target.y) * r.target.nx;
    gx = CAM.w / 2 + (CAM.fx * (dx * s - dy * c)) / z + (gl[0] - lat * 5.5) * q;
    gy = CAM.H / 2 + gl[1] * q;
    gr = q * 0.22; // yansıma, robot yana kaydıkça etikette kayar
  }
  for (let y = 0; y < CAM.H; y++) {
    let i = (CAM.H - 1 - y) * CAM.w,
      o = y * CAM.w;
    for (let x = 0; x < CAM.w; x++, i++, o++) {
      let R, Gg, B;
      if (sum) {
        R = sum[i * 3] / n;
        Gg = sum[i * 3 + 1] / n;
        B = sum[i * 3 + 2] / n;
      } else {
        R = G[buf[i * 4]];
        Gg = G[buf[i * 4 + 1]];
        B = G[buf[i * 4 + 2]];
      }
      let e = NZ[(o * 7 + z0 + y * 131) & 65535] * L.n;
      if (gr) {
        const d2 = ((x - gx) ** 2 + (y - gy) ** 2) / (gr * gr);
        if (d2 < 9) e += 330 * Math.exp(-d2 / 2);
      }
      R = R * L.g + e;
      Gg = Gg * L.g + e;
      B = B * L.g + e;
      D[o * 4] = R;
      D[o * 4 + 1] = Gg;
      D[o * 4 + 2] = B;
      D[o * 4 + 3] = 255;
      const v = 0.3 * R + 0.59 * Gg + 0.11 * B;
      g[o] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  tc.putImageData(img, 0, 0);
  return g;
}
function inset(res) {
  kc.drawImage(tmp, 0, 0, 640, 480);
  if (res) {
    const k = 640 / CAM.w;
    kc.strokeStyle = '#ff5a2a';
    kc.lineWidth = 4;
    kc.lineJoin = 'round';
    kc.beginPath();
    res.koseler.forEach((p, i) => kc[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1] * k));
    kc.closePath();
    kc.stroke();
  }
}
const wk = new Worker('../lib/worker.js'),
  waits = new Map();
let wid = 0;
wk.onmessage = (e) => {
  const f = waits.get(e.data.id);
  waits.delete(e.data.id);
  f && f(e.data.r);
};
const decode = (g) =>
  new Promise((ok) => {
    const id = ++wid;
    waits.set(id, ok);
    wk.postMessage({ g: g.buffer, w: CAM.w, h: CAM.H, id }, [g.buffer]);
  });

/* ---- görev ---- */
let W,
  speed = 1,
  seed = +Q.get('seed') || 1 + Math.floor(Math.random() * 1e6),
  busy = false,
  held = 0,
  hold = null,
  crates = [],
  last = 0,
  evn = 0,
  act = 'd',
  gen = 0;
const face = { d: '', y: '' };
function reset() {
  gen++;
  W = new World(seed);
  kameraRastgele = rng(seed + 7919);
  evn = 0;
  $('log').textContent = '';
  $('son').hidden = true;
  $('go').textContent = 'Görevi başlat';
  $('go').disabled = false;
  act = 'd';
  face.d = face.y = '';
  held = 0;
  busy = false;
  setText('kd', 'Görev başlamadı');
  $('kd').className = '';
  $('ne').textContent = 'Denetçi beş noktayı dolaşacak, arızayı bulup Yardımcı’ya ekranından söyleyecek.';
  gl = [kameraRastgele() - 0.5, kameraRastgele() - 0.5];
  W.shots = 0;
  W.miss = 0;
  list();
}
const setText = (i, t) => {
  const e = $(i);
  if (e.textContent !== t) e.textContent = t;
};
async function capture() {
  const p = W.pending,
    w = W,
    id = gen;
  if (!p || p.busy) return;
  p.busy = true;
  act = p.r.kind;
  const g = shoot(p.r),
    r = await decode(g);
  if (id !== gen) return;
  w.shots++;
  inset(r);
  if (r) {
    setText('kd', 'Çözüldü: ' + r.metin + (r.duzeltilen ? ' (' + r.duzeltilen + ' çubuk düzeltildi)' : ''));
    $('kd').className = 'ok';
  } else {
    w.miss++;
    setText('kd', 'Kod okunamadı, tekrar bakıyor');
    $('kd').className = '';
  }
  held = performance.now() + (Q.has('test') ? 0 : 900 / Math.max(1, speed));
  w.answer(r);
}
async function moving(r) {
  const v = W.inView(r);
  if (!v || busy || (r.kind === 'd' && v.k.moving) || r.kind === 'y') return;
  busy = true;
  const w = W,
    id = gen,
    sp = r.v,
    g = shoot(r),
    a = await decode(g);
  if (id !== gen) return;
  busy = false;
  if (a && a.metin === etiketMetni(v.k.id) && !v.k.moving) {
    v.k.moving = { z: v.z, v: sp };
    w.log(r, 'KN-' + v.k.id + ' hareket hâlindeyken okundu (' + num(v.z) + ' m, ' + num(sp, 2) + ' m/sn)');
    inset(a);
    setText('kd', 'Hareket hâlinde çözüldü: ' + a.metin);
    $('kd').className = 'ok';
    held = performance.now() + 500;
  }
}

/* ---- arayüz ---- */
const mmss = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function list() {
  $('kn').innerHTML = W.kn
    .map((k, i) => `<li><i></i><span>KN-${k.id} ${k.ad}<small></small></span><b></b><button data-i="${i}"></button></li>`)
    .join('');
}
$('kn').onclick = (e) => {
  const i = e.target.dataset.i;
  if (i === undefined) return;
  const k = W.kn[i];
  if (k.add) k.add = 0;
  else W.fault(i, 8 + Math.random() * 16);
};
const labels = KN.map((k) => {
    const e = document.createElement('div');
    e.className = 'et';
    e.innerHTML = '<b></b><span></span>';
    e.firstChild.textContent = k.ad;
    $('et').append(e);
    return e;
  }),
  rl = ['Denetçi', 'Yardımcı'].map((t) => {
    const e = document.createElement('div');
    e.className = 'et rb';
    e.textContent = t;
    $('et').append(e);
    return e;
  });
const v3 = new THREE.Vector3();
function pin(e, x, y, z) {
  v3.set(x, y, z).project(cam);
  const s = $('sahne'),
    on = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
  e.style.display = on ? '' : 'none';
  if (on)
    e.style.transform = `translate(-50%,-100%) translate(${(((v3.x + 1) / 2) * s.clientWidth).toFixed(1)}px,${(((1 - v3.y) / 2) * s.clientHeight).toFixed(1)}px)`;
}
function ui() {
  W.kn.forEach((k, i) => {
    const li = $('kn').children[i],
      c = k.st;
    if (li.className !== c) li.className = c;
    const s = li.querySelector('small'),
      t = {
        bekliyor: 'sırada',
        gidiliyor: 'Denetçi gidiyor',
        ölçülüyor: 'ölçülüyor',
        normal: 'normal',
        arıza: 'arıza, +' + num(k.dev || 0) + ' °C',
        müdahale: 'Yardımcı müdahale ediyor',
        giderildi: 'giderildi',
        okunamadı: 'okunamadı',
      }[c];
    if (s.textContent !== t) s.textContent = t;
    const b = li.querySelector('b'),
      q = Math.round(k.T) + ' °C';
    if (b.textContent !== q) b.textContent = q;
    const u = li.querySelector('button'),
      z = k.add ? 'Düzelt' : 'Arıza ver';
    if (u.textContent !== z) u.textContent = z;
    const e = labels[i],
      x =
        Math.round(k.T) +
        ' °C' +
        (k.st === 'arıza' ? ', arıza' : k.st === 'giderildi' ? ', giderildi' : k.st === 'normal' ? ', normal' : '');
    if (e.lastChild.textContent !== x) e.lastChild.textContent = x;
    const cl = 'et' + (k.st === 'arıza' || k.st === 'müdahale' ? ' bad' : k.st === 'normal' || k.st === 'giderildi' ? ' ok' : '');
    if (e.className !== cl) e.className = cl;
    pin(e, k.x + (k.nx ? 0.3 : 0), k.nx ? 1.25 : 1.05, -k.y);
    const h = Math.max(0, Math.min(1, (k.T - k.ref) / 16));
    plant.hot[i].material.emissiveIntensity = h * 2.6;
  });
  [W.d, W.y].forEach((r, i) => pin(rl[i], r.x, i ? 0.74 : 0.62, -r.y));
  for (; evn < W.events.length; evn++) {
    const e = W.events[evn],
      li = document.createElement('li');
    li.className = e.kind + ' ' + e.who;
    const t = document.createElement('time'),
      s = document.createElement('span'),
      b = document.createElement('b');
    t.textContent = mmss(e.t);
    b.textContent = (e.who === 'y' ? 'Yardımcı' : 'Denetçi') + ': ';
    s.append(b, e.text);
    li.append(t, s);
    $('log').prepend(li);
    $('ne').textContent = (e.who === 'y' ? 'Yardımcı: ' : 'Denetçi: ') + e.text;
  }
  setText('kb', act === 'd' ? 'Denetçi’nin kamerası' : 'Yardımcı’nın kamerası');
}
function screens() {
  for (const r of [W.d, W.y]) {
    const P = vis[r.kind].userData.P,
      k = r.target,
      s =
        r.screen ||
        (r.kind === 'd'
          ? !W.running
            ? 'HAZIR'
            : k
              ? 'KN-' + k.id + '\n' + (k.st === 'ölçülüyor' ? 'ölçüm' : 'gidiyor')
              : W.tD !== undefined
                ? 'BİTTİ'
                : 'DENETİM\nsürüyor'
          : 'YARDIMCI\n' + (r.fan ? 'soğutma' : k ? 'KN-' + k.id : 'hazır'));
    if (s !== face[r.kind]) {
      face[r.kind] = s;
      r.screen ? P.show(r.screen) : P.show(null, s, r.kind === 'd' ? '#fff' : '#1b1d1f', r.kind === 'd' ? '#141414' : '#fff');
    }
    P.setLed(
      r.inC ? '#ff1d1d' : r.kind === 'd' && W.kn.some((q) => q.bad && !q.fixed) ? '#ff3a1a' : r.goal ? '#2a7bd6' : '#29b35a',
    );
  }
}
function finish() {
  if (W.shown) return;
  W.shown = true;
  const u = 'https://mertrenlab.github.io/Udili/#' + W.report;
  $('kod').innerHTML = UDili.svg(u);
  const n = W.kn.filter((k) => k.bad).length,
    f = W.kn.filter((k) => k.fixed).length,
    ok = W.kn.filter((k) => k.e0 !== null),
    av = (a) => (ok.length ? num((ok.reduce((s, k) => s + k[a], 0) / ok.length) * 100) : '-');
  const okunamayan = W.kn.length - ok.length;
  const sonuc = n ? n + ' arıza bulundu, ' + f + ' giderildi' : okunamayan ? 'Denetim eksik kaldı' : 'Görev bitti, arıza yok';
  $('sb').textContent = sonuc + (okunamayan ? ', ' + okunamayan + ' nokta ölçülemedi' : '');
  const D = [
    ['Verilen arıza', W.kn.filter(arizaVerildi).length],
    ['Okunan etiket', ok.length + ' / 5'],
    ['Hareket hâlinde okunan', W.kn.filter((k) => k.moving).length + ' / 5'],
    ['Konum hatası, okumadan önce', av('e0') + ' cm'],
    ['Konum hatası, okuduktan sonra', av('e1') + ' cm'],
    ['Çarpma', W.d.contacts + W.y.contacts],
    ['Süre', mmss(W.t - W.t0)],
  ];
  $('ist').innerHTML = D.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('go').textContent = 'Raporu göster';
  setTimeout(() => {
    if (W.done) $('son').hidden = false;
  }, 700);
}
$('go').onclick = () => {
  if (W.done) {
    $('son').hidden = false;
    return;
  }
  W.running ? (W.paused = !W.paused) : (W.running = true);
  $('go').textContent = W.paused ? 'Devam et' : 'Duraklat';
};
$('yeni').onclick = $('tekrar').onclick = () => {
  seed = 1 + Math.floor(Math.random() * 1e6);
  reset();
};
$('kapat').onclick = () => ($('son').hidden = true);
for (const b of document.querySelectorAll('[data-h]'))
  b.onclick = () => {
    speed = +b.dataset.h;
    document.querySelectorAll('[data-h]').forEach((q) => q.setAttribute('aria-pressed', q === b));
  };
const tog = (i, f) =>
  ($(i).onclick = () => {
    const v = $(i).getAttribute('aria-pressed') !== 'true';
    $(i).setAttribute('aria-pressed', v);
    f(v);
  });
let follow = false,
  placing = false;
tog('tak', (v) => {
  follow = v;
  if (!v) home();
  else fp = null;
});
tog('eng', (v) => {
  placing = v;
  $('gl').style.cursor = v ? 'crosshair' : '';
  if (v) $('ne').textContent = 'Zeminde boş bir yere tıkla, kutu oraya konur. Kutuya tıklarsan kalkar.';
});
tog('ic', (v) => (ov.visible = v));
$('isik').onchange = (e) => (light = e.target.value);
let dn = null;
$('gl').addEventListener('pointerdown', (e) => (dn = [e.clientX, e.clientY]));
$('gl').addEventListener('pointerup', (e) => {
  if (!placing || !dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return;
  const b = $('gl').getBoundingClientRect(),
    rc2 = new THREE.Raycaster();
  rc2.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
  const p = rc2.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v3);
  if (!p) return;
  const x = p.x,
    y = -p.z,
    i = W.crates.findIndex((c) => Math.hypot(c.x - x, c.y - y) < 0.35);
  if (i >= 0) W.crates.splice(i, 1);
  else if (!W.crate(x, y)) $('ne').textContent = 'Buraya konmaz: makineye, istasyona, robota ya da ölçüm noktasına çok yakın.';
});

/* ---- çizim döngüsü ---- */
let fp = null,
  camT = 0,
  movT = 0,
  ema = 16,
  slow = false,
  nf = 0;
const clock = new THREE.Clock();
function sync(dt) {
  while (crates.length < W.crates.length) {
    const c = buildCrate();
    scene.add(c);
    crates.push(c);
  }
  while (crates.length > W.crates.length) scene.remove(crates.pop());
  crates.forEach((c, i) => c.position.set(W.crates[i].x, 0, -W.crates[i].y));
  for (const r of [W.d, W.y]) {
    const g = vis[r.kind],
      P = g.userData.P;
    g.position.set(r.x, 0, -r.y);
    g.rotation.y = r.th;
    P.w[0].rotation.z = -r.wl;
    P.w[1].rotation.z = -r.wr;
    P.spin.rotation.y += dt * 30;
    if (P.fan) {
      P.fan.rotation.x += dt * (r.fan ? 34 : 0);
    }
  }
  plant.belt.forEach((b) => (b.position.x = ((b.userData.o + W.t * 0.035) % 1) * 4.3 - 2.15));
  plant.spin.forEach(([o, a, s]) => (o.rotation[a] += dt * s * (W.kn[0].cool ? 0.2 : 1)));
  if (ov.visible) {
    const r = W[act],
      a = pts.geometry.attributes.position;
    if (r.scan.length && r.goal) {
      r.scan.forEach((d, i) => {
        const t = r.sth + (i / 144) * 6.283185;
        a.setXYZ(i, r.sx + d * Math.cos(t), 0.18, -(r.sy + d * Math.sin(t)));
      });
      a.needsUpdate = true;
      pts.visible = true;
    } else pts.visible = false;
    fill(tr.d[0], W.d.trail, Math.ceil(W.d.trail.length / 1600));
    fill(tr.d[1], W.d.etrail, Math.ceil(W.d.trail.length / 1600));
    fill(tr.y[0], W.y.trail, Math.ceil(W.y.trail.length / 1600));
    const L = [];
    if (r.path && r.goal && !r.goal.turn)
      for (let i = 0; i < r.path.length - 1; i++) {
        const [p, q] = [r.path[i], r.path[i + 1]],
          n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.11));
        for (let k = 0; k < n; k++) L.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
      }
    fill(way, L);
  }
}
function frame() {
  const raw = clock.getDelta(),
    dt = Math.min(0.1, raw),
    now = performance.now();
  if (raw < 1) ema += (raw * 1000 - ema) * 0.03;
  if (!slow && ++nf > 90 && ema > 48) {
    slow = true;
    ren.setPixelRatio(Math.min(1, devicePixelRatio));
    sun.shadow.mapSize.set(1024, 1024);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
    size();
  } // zayıf ekran kartında yükü azalt
  if (W.running && !W.paused && !W.done && now > held) {
    let n = Math.min(40, Math.round((last += dt * speed) / 0.02));
    last -= n * 0.02;
    while (n-- > 0 && W.step(0.02));
  }
  if ((!W.d.goal && W.y.goal) || (W.got && W.y.target)) act = 'y';
  else if (!W.got) act = 'd';
  sync(dt);
  screens();
  ui();
  ren.shadowMap.needsUpdate = true;
  if (W.pending) capture();
  else if (W.running && !W.paused && now > held) {
    const r = W[act];
    if (now > movT) {
      movT = now + (slow ? 500 : 160) / Math.sqrt(speed);
      if (W.inView(r) && !busy) moving(r);
    }
    if (now > camT && !busy) {
      camT = now + (slow ? 900 : mob ? 320 : 170);
      shoot(r, true);
      inset();
      if (r.goal || r.fan) {
        setText('kd', r.fan ? 'Soğutuyor' : r.target ? 'KN-' + r.target.id + ' noktasına gidiyor' : 'Yolda');
        $('kd').className = '';
      }
    }
  }
  if (follow) {
    const r = W[act],
      t = new THREE.Vector3(r.x, 0.35, -r.y),
      b = new THREE.Vector3(
        r.x - 1.7 * Math.cos(r.th) + 0.9 * Math.sin(r.th),
        1.25,
        -(r.y - 1.7 * Math.sin(r.th) - 0.9 * Math.cos(r.th)),
      ),
      k = 1 - Math.exp(-dt * 2.2);
    fp ||= cam.position.clone();
    cam.position.lerp(b, k);
    orb.target.lerp(t, 1 - Math.exp(-dt * 5));
    cam.lookAt(orb.target);
  } else orb.update();
  if (W.done) finish();
  ren.render(scene, cam);
}
const size = () => {
  const w = $('sahne').clientWidth,
    h = $('sahne').clientHeight;
  ren.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
};
new ResizeObserver(size).observe($('sahne'));
size();
home();
reset();
if (Q.has('basla')) $('go').click();
ren.setAnimationLoop(frame);
window.__t = {
  get W() {
    return W;
  },
  reset: (s) => {
    seed = s;
    reset();
  },
  light: (l) => (light = l),
  async run(s, l = 'normal') {
    ren.setAnimationLoop(null);
    light = l;
    seed = s;
    reset();
    W.running = true;
    const S = { mv: 0 };
    for (let i = 0; !W.done && W.t < 400; i++) {
      W.step(0.02);
      if (W.pending) {
        sync(0.02);
        screens();
        ren.shadowMap.needsUpdate = true;
        await capture();
      } else if (i % 12 === 0 && W.inView(W.d) && !W.got && !W.inView(W.d).k.moving) {
        sync(0.02);
        await moving(W.d);
      }
    }
    return {
      s,
      l,
      done: W.done,
      t: +W.t.toFixed(0),
      okunan: W.kn.filter((k) => k.e0 !== null).length,
      hareketli: W.kn.filter((k) => k.moving).length,
      e0: W.kn.map((k) => k.e0 && +(k.e0 * 100).toFixed(1)),
      e1: W.kn.map((k) => k.e1 && +(k.e1 * 100).toFixed(1)),
      temas: W.d.contacts + W.y.contacts,
      verilen: W.kn.filter(arizaVerildi).length,
      eksik: W.kn.filter((k) => k.add > 0).length,
      bulunan: W.kn.filter((k) => k.bad).length,
      giderilen: W.kn.filter((k) => k.fixed).length,
      kare: W.shots,
      kacan: W.miss,
      msg: W.msg,
      got: W.got,
      report: W.report,
      kotu: W.events.filter((e) => e.kind === 'bad' && !/ARIZA/.test(e.text)).map((e) => e.text),
    };
  },
  cam,
  orb,
  resume() {
    ren.setAnimationLoop(frame);
  },
  frame,
};
