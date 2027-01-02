/* Fabrika sahnesi. Plan (x,y) -> sahne (x, yükseklik, -y) */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { HALL, BOX, KN, DOCK, CAM, TAG, etiketMetni } from './sim.js';
const M = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)),
  cyl = (r, h, n = 36, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);
const put = (g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
};
const tex = (w, h, f, s = 1) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export function buildPlant(scene) {
  const A = { hot: [], belt: [], spin: [] },
    steel = M('#aeb4b7', 0.35, 0.8),
    dark = M('#2b2e31', 0.7),
    yellow = M('#e9b820', 0.55);
  // zemin
  const S = 128,
    ft = tex(HALL.w * S, HALL.h * S, (c, w, h) => {
      c.fillStyle = '#b3b4ae';
      c.fillRect(0, 0, w, h);
      let s = 7;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 900; i++) {
        const v = r() < 0.5 ? 255 : 90;
        c.fillStyle = `rgba(${v},${v},${v},${0.012 + r() * 0.02})`;
        c.beginPath();
        c.ellipse(r() * w, r() * h, 20 + r() * 130, 10 + r() * 70, r() * 3, 0, 7);
        c.fill();
      }
      c.strokeStyle = 'rgba(70,70,66,.25)';
      c.lineWidth = 2;
      for (let x = 0; x <= w; x += 2 * S) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = 0; y <= h; y += 2 * S) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      const X = (x) => (x + HALL.w / 2) * S,
        Y = (y) => (HALL.h / 2 - y) * S;
      c.strokeStyle = '#e6b51c';
      c.lineWidth = 9;
      for (const b of BOX) {
        const p = 0.2;
        c.strokeRect(X(b.x - b.w / 2 - p), Y(b.y + b.d / 2 + p), (b.w + 2 * p) * S, (b.d + 2 * p) * S);
      }
      c.fillStyle = '#2d6ca6';
      c.fillRect(X(-5.95), Y(0.45), 1.15 * S, 2.8 * S);
      c.fillStyle = '#b3b4ae';
      c.fillRect(X(-5.95) + 8, Y(0.45) + 8, 1.15 * S - 16, 2.8 * S - 16);
      c.fillStyle = '#2d6ca6';
      c.font = '700 34px Archivo, Roboto, sans-serif';
      c.save();
      c.translate(X(-4.96), Y(-0.95));
      c.rotate(-Math.PI / 2);
      c.textAlign = 'center';
      c.fillText('İSTASYON', 0, 0);
      c.restore();
    });
  const fl = put(
    scene,
    new THREE.PlaneGeometry(HALL.w, HALL.h),
    new THREE.MeshStandardMaterial({ map: ft, roughness: 0.82 }),
    0,
    0,
    0,
    -Math.PI / 2,
  );
  fl.castShadow = false;
  A.floor = fl;
  put(scene, new THREE.BoxGeometry(HALL.w + 0.3, 0.3, HALL.h + 0.3), M('#8f938f', 0.9), 0, -0.153, 0);
  // duvarlar: arka ve sağ yüksek, ön ve sol alçak (kesit görünüm)
  const wl = M('#eceae4', 0.85),
    bl = M('#3f7f8c', 0.8),
    W = (w, d, x, z, h) => {
      put(scene, new THREE.BoxGeometry(w, h, d), h < 1 ? bl : wl, x, h / 2, z);
      if (h > 1) put(scene, new THREE.BoxGeometry(w + 0.004, 0.42, d + 0.004), bl, x, 0.21, z);
    };
  W(HALL.w + 0.3, 0.12, 0, -HALL.h / 2 - 0.08, 2.5);
  W(0.12, HALL.h + 0.3, HALL.w / 2 + 0.08, 0, 2.5);
  W(HALL.w + 0.3, 0.08, 0, HALL.h / 2 + 0.06, 0.42);
  W(0.08, HALL.h + 0.3, -HALL.w / 2 - 0.06, 0, 0.42);
  for (let i = 0; i < 4; i++)
    put(
      scene,
      new THREE.BoxGeometry(1.7, 0.85, 0.03),
      M('#bcd6dd', 0.15, 0.1, { emissive: '#dff1f5', emissiveIntensity: 0.35 }),
      -4.6 + i * 3.05,
      1.98,
      -HALL.h / 2 - 0.02,
    );
  for (let i = 0; i < 5; i++) put(scene, box(0.16, 2.6, 0.16, 0.01), M('#d2d0c8', 0.7), -6 + i * 3, 1.3, -HALL.h / 2 - 0.02);

  const at = (id) => {
    const b = BOX.find((q) => q.id === id),
      g = new THREE.Group();
    g.position.set(b.x, 0, -b.y);
    scene.add(g);
    return [g, b];
  };
  {
    // kompresör
    const [g] = at('kompresor'),
      c = M('#2f7f6d', 0.45);
    put(g, box(1.85, 0.1, 1.05), dark, 0, 0.05, 0);
    put(g, cyl(0.29, 1.35, 40), c, -0.12, 0.42, 0.12, 0, 0, Math.PI / 2);
    for (const s of [-1, 1])
      put(g, new THREE.SphereGeometry(0.29, 32, 18), c, -0.12 + s * 0.675, 0.42, 0.12).scale.set(0.35, 1, 1);
    put(g, box(0.5, 0.36, 0.45, 0.04), dark, -0.38, 0.9, 0.05);
    for (let i = 0; i < 7; i++) put(g, box(0.52, 0.015, 0.47, 0.004), steel, -0.38, 0.76 + i * 0.045, 0.05);
    const w = new THREE.Group();
    w.position.set(0.12, 0.9, 0.05);
    g.add(w);
    put(w, new THREE.TorusGeometry(0.2, 0.025, 12, 40), yellow, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 3; i++) put(w, box(0.03, 0.38, 0.03, 0.005), yellow, 0, 0, 0, i * 1.047);
    A.spin.push([w, 'x', 6]);
    put(g, cyl(0.02, 0.5, 14), steel, 0.35, 0.9, 0.05);
    put(g, cyl(0.05, 0.03, 24), M('#fff'), 0.35, 0.76, 0.42, Math.PI / 2);
  }
  {
    // elektrik panosu
    const [g] = at('pano'),
      c = M('#d5d8d3', 0.5);
    for (let i = 0; i < 3; i++) {
      put(g, box(0.68, 1.7, 0.54, 0.015), c, -0.7 + i * 0.7, 0.85, 0);
      put(g, box(0.6, 1.3, 0.012, 0.005), M('#c5c9c4', 0.5), -0.7 + i * 0.7, 0.95, 0.273);
      put(g, box(0.018, 0.13, 0.03, 0.006), dark, -0.46 + i * 0.7, 0.95, 0.285);
      for (let j = 0; j < 3; j++)
        put(
          g,
          cyl(0.018, 0.015, 18),
          M(['#39a34a', '#d9431a', '#e9b820'][j], 0.3, 0, {
            emissive: ['#39a34a', '#d9431a', '#e9b820'][j],
            emissiveIntensity: 0.6,
          }),
          -0.8 + i * 0.7 + j * 0.09,
          1.48,
          0.285,
          Math.PI / 2,
        );
    }
    put(g, new THREE.ConeGeometry(0.075, 0.012, 3), yellow, 0.72, 1.2, 0.286, Math.PI / 2);
  }
  {
    // kazan
    const [g] = at('kazan'),
      c = M('#b8442c', 0.45);
    put(g, box(1.45, 0.12, 1.65), dark, 0, 0.06, 0);
    put(g, cyl(0.62, 1.4, 48), c, 0.05, 0.85, 0);
    put(g, new THREE.SphereGeometry(0.62, 40, 16, 0, 6.2832, 0, Math.PI / 2), c, 0.05, 1.55, 0).scale.y = 0.42;
    for (const y of [0.45, 1.25]) put(g, new THREE.TorusGeometry(0.625, 0.018, 10, 60), steel, 0.05, y, 0, Math.PI / 2);
    put(g, cyl(0.09, 0.7, 24), steel, 0.05, 2.1, 0);
    put(g, box(0.05, 0.42, 0.42, 0.03), dark, -0.57, 0.95, 0.42, 0, 0.3);
    put(g, cyl(0.045, 1.3, 18), steel, 0.35, 1.6, -0.55, 0, 0, 0);
  }
  {
    // pompa
    const [g] = at('pompa'),
      c = M('#2d6ca6', 0.4);
    put(g, box(1.85, 0.12, 1.0), dark, 0, 0.06, 0);
    put(g, cyl(0.21, 0.62, 36), c, 0.42, 0.42, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 9; i++) put(g, new THREE.TorusGeometry(0.212, 0.008, 8, 36), c, 0.18 + i * 0.06, 0.42, 0, 0, Math.PI / 2);
    put(g, cyl(0.045, 0.3, 20), steel, 0.02, 0.42, 0, 0, 0, Math.PI / 2);
    put(g, cyl(0.27, 0.22, 40), c, -0.35, 0.42, 0, 0, 0, Math.PI / 2);
    put(g, cyl(0.1, 0.5, 28), steel, -0.35, 0.78, 0);
    put(g, cyl(0.15, 0.03, 28), c, -0.35, 0.93, 0);
    put(g, cyl(0.1, 0.4, 28), steel, -0.62, 0.42, 0, 0, 0, Math.PI / 2);
  }
  {
    // konveyör
    const [g] = at('konveyor'),
      c = M('#dfa21b', 0.5);
    for (const s of [-1, 1]) put(g, box(4.6, 0.1, 0.05, 0.01), c, 0, 0.62, s * 0.36);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) put(g, box(0.06, 0.6, 0.06, 0.008), dark, -2.1 + i * 0.84, 0.3, s * 0.34);
    put(g, box(4.5, 0.035, 0.64, 0.01), M('#33363a', 0.85), 0, 0.66, 0);
    for (const s of [-1, 1]) put(g, cyl(0.06, 0.66, 24), steel, s * 2.24, 0.63, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const b = put(
        g,
        box(0.34, 0.2 + (i % 3) * 0.04, 0.34, 0.012),
        M(['#b98a56', '#a97a48', '#c69a68'][i % 3], 0.85),
        0,
        0.79,
        0,
      );
      b.userData.o = i / 6;
      A.belt.push(b);
    }
    put(g, box(0.36, 0.26, 0.3, 0.03), M('#c4562b', 0.45), 0.6, 0.32, -0.02);
    put(g, cyl(0.1, 0.3, 28), M('#c4562b', 0.45), 0.6, 0.32, 0.22, Math.PI / 2);
  }
  {
    // raf
    const [g, b] = at('raf'),
      c = M('#2d6ca6', 0.5),
      q = M('#d9671f', 0.5);
    for (const x of [-1.75, -0.58, 0.58, 1.75]) for (const s of [-1, 1]) put(g, box(0.07, 1.9, 0.07, 0.006), c, x, 0.95, s * 0.4);
    for (const y of [0.16, 0.78, 1.4]) {
      for (const s of [-1, 1]) put(g, box(3.58, 0.09, 0.04, 0.006), q, 0, y, s * 0.41);
      put(g, box(3.5, 0.03, 0.8, 0.005), M('#b0a48c', 0.9), 0, y + 0.05, 0);
    }
    const K = ['#b98a56', '#6d8f8a', '#c69a68', '#8a9a5b', '#a97a48', '#c9c3b4'];
    let n = 3;
    for (const y of [0.225, 0.845, 1.465])
      for (let i = 0; i < 6; i++) {
        n = (n * 7) % 31;
        const h = 0.24 + (n % 5) * 0.045;
        if (n % 6 === 0) continue;
        put(g, box(0.42, h, 0.6, 0.012), M(K[n % 6], 0.85), -1.42 + i * 0.57, y + h / 2, 0);
      }
  }
  // denetim noktaları: etiket levhası + sıcak bölge
  for (const k of KN) {
    const g = new THREE.Group();
    g.position.set(k.x, 0, -k.y);
    g.rotation.y = Math.atan2(k.ny, k.nx);
    scene.add(g); // levha normali +X
    const t = tex(840, 840, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 840, 840);
      const q = document.createElement('canvas');
      UDili.ciz(q, etiketMetni(k.id), 38);
      const h = (840 * q.height) / q.width;
      c.drawImage(q, 0, (840 - h) / 2, 840, h);
    });
    put(g, box(0.02, 0.3, 0.24, 0.006), dark, -0.012, CAM.h - 0.015, 0);
    put(g, box(0.004, 0.27, 0.2, 0.001), M('#fff', 0.9), 0.0005, CAM.h - 0.018, 0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(TAG, TAG), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
    p.position.set(0.0035, CAM.h, 0);
    p.rotation.y = Math.PI / 2;
    p.receiveShadow = true;
    g.add(p);
    const nm = tex(256, 56, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 256, 56);
      c.fillStyle = '#141414';
      c.font = '700 44px Archivo, Roboto, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('KN-' + k.id, 128, 30);
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.026), new THREE.MeshStandardMaterial({ map: nm, roughness: 0.95 }));
    q.position.set(0.0035, CAM.h - 0.12, 0);
    q.rotation.y = Math.PI / 2;
    g.add(q);
    put(g, box(0.03, CAM.h - 0.15, 0.03, 0.004), dark, -0.014, (CAM.h - 0.15) / 2, 0);
    put(g, box(0.03, 0.02, 0.18, 0.004), dark, -0.014, 0.01, 0);
    const hp = put(
      g,
      cyl(0.075, 0.02, 40),
      new THREE.MeshStandardMaterial({
        color: '#7d8285',
        roughness: 0.5,
        metalness: 0.5,
        emissive: '#ff3a0a',
        emissiveIntensity: 0,
      }),
      0,
      CAM.h + 0.24,
      0,
      0,
      0,
      Math.PI / 2,
    );
    A.hot.push(hp);
  }
  return A;
}
export function buildCrate() {
  const g = new THREE.Group(),
    a = M('#c08a4c', 0.85),
    b = M('#a06f38', 0.85);
  put(g, box(0.31, 0.32, 0.31, 0.006), a, 0, 0.17, 0);
  for (const s of [-1, 1])
    for (const y of [0.03, 0.31]) {
      put(g, box(0.33, 0.05, 0.02, 0.004), b, 0, y, s * 0.157);
      put(g, box(0.02, 0.05, 0.33, 0.004), b, s * 0.157, y, 0);
    }
  return g;
}
