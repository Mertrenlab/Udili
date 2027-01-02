/* Denetçi ve Yardımcı'nın 3B modeli. Ön taraf +X, birim metre. Gövde ile iki dikme karşıdan "U" oluşturur. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
const M = (c, r = 0.55, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });

export function buildRobot(kind = 'd') {
  const g = new THREE.Group(),
    P = {},
    shell = M(kind === 'd' ? '#f3f2ee' : '#d9431a', 0.38),
    dark = M('#26282b', 0.6),
    steel = M('#b9bdc0', 0.3, 0.85),
    rubber = M('#17181a', 0.9),
    acc = M(kind === 'd' ? '#d9431a' : '#f3f2ee', 0.4);
  const part = (id, ex) => {
    const q = new THREE.Group();
    q.userData.ex = new THREE.Vector3(...ex);
    g.add(q);
    P[id] = q;
    return q;
  };
  const add = (to, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  };
  const rb = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 4, r),
    cyl = (r, h, n = 32, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);

  // alt gövde: akü, motor ve sürücüler
  const base = part('govde', [0, 0, 0]);
  add(base, rb(0.34, 0.062, 0.235, 0.02), dark, 0, 0.066, 0);
  add(base, rb(0.345, 0.018, 0.24, 0.009), acc, 0, 0.052, 0);
  for (const s of [-1, 1]) {
    add(base, new THREE.SphereGeometry(0.017, 20, 14), steel, s * 0.135, 0.017, 0);
    add(base, cyl(0.022, 0.02, 24), dark, s * 0.135, 0.034, 0);
  }
  // akü paketi ve elektronik kart (patlatılmış görünümde ortaya çıkar)
  const bat = part('aku', [-0.02, 0.1, 0]);
  add(bat, rb(0.12, 0.034, 0.075, 0.006), M('#2f6f9f', 0.5), -0.09, 0.085, 0);
  for (let i = 0; i < 3; i++) add(bat, cyl(0.0105, 0.07, 18), M('#3f86ba', 0.45), -0.125 + i * 0.024, 0.098, 0, Math.PI / 2);
  const pcb = part('kart', [0.02, 0.17, 0]);
  add(pcb, rb(0.088, 0.004, 0.058, 0.001), M('#1f6b46', 0.6), 0.055, 0.09, 0);
  add(pcb, rb(0.02, 0.006, 0.02, 0.001), dark, 0.05, 0.094, 0.004);
  add(pcb, rb(0.022, 0.014, 0.016, 0.001), steel, 0.088, 0.098, 0.016);
  add(pcb, rb(0.022, 0.014, 0.016, 0.001), steel, 0.088, 0.098, -0.008);
  // tekerlekler
  P.w = [];
  for (const s of [-1, 1]) {
    const q = part(s < 0 ? 'teker' : 'teker2', [0, 0, s * 0.13]),
      w = new THREE.Group();
    w.position.set(0, 0.05, s * 0.136);
    q.add(w);
    P.w.push(w);
    add(w, cyl(0.05, 0.026, 48), rubber, 0, 0, 0, Math.PI / 2);
    add(w, cyl(0.036, 0.0275, 40), shell, 0, 0, 0, Math.PI / 2);
    add(w, cyl(0.011, 0.031, 24), acc, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.2832;
      add(w, cyl(0.0062, 0.029, 14), dark, Math.cos(a) * 0.023, Math.sin(a) * 0.023, 0, Math.PI / 2);
    }
    add(q, cyl(0.016, 0.05, 20), steel, 0, 0.05, s * 0.095, Math.PI / 2);
  }
  // üst kapak + çamurluklar
  const top = part('kapak', [0, 0.27, 0]);
  add(top, rb(0.35, 0.05, 0.245, 0.022), shell, 0, 0.12, 0);
  for (const s of [-1, 1]) add(top, rb(0.15, 0.022, 0.055, 0.01), shell, 0, 0.117, s * 0.132);
  add(top, rb(0.006, 0.02, 0.15, 0.003), M('#111', 0.2), 0.173, 0.12, 0);
  const estop = part('acil', [-0.06, 0.33, 0]);
  add(estop, cyl(0.02, 0.008, 28), M('#e8b71a', 0.5), -0.125, 0.149, 0.06);
  add(estop, cyl(0.014, 0.014, 28, 0.011), M('#c4161c', 0.35), -0.125, 0.16, 0.06);
  // LiDAR
  const lid = part('lidar', [-0.03, 0.42, 0]);
  add(lid, cyl(0.03, 0.02, 36), dark, -0.04, 0.155, 0);
  P.spin = add(lid, cyl(0.0275, 0.024, 36), M('#101112', 0.25), -0.04, 0.177, 0);
  add(P.spin, rb(0.004, 0.012, 0.022, 0.001), M('#a02020', 0.3), 0.0265, 0, 0);
  // U dikmeleri
  const topY = kind === 'd' ? 0.545 : 0.66,
    arch = part('dikme', [0, 0.36, 0]);
  P.led = [];
  for (const s of [-1, 1]) {
    add(arch, rb(0.052, topY - 0.13, 0.02, 0.009), shell, 0.09, (topY + 0.13) / 2, s * 0.118);
    const l = add(
      arch,
      rb(0.054, 0.02, 0.0215, 0.009),
      new THREE.MeshStandardMaterial({ color: '#111', emissive: '#2a7bd6', emissiveIntensity: 2.2 }),
      0.09,
      topY - 0.022,
      s * 0.118,
    );
    P.led.push(l);
  }
  // baş: kamera + kızılötesi sıcaklık
  const head = part('bas', [0.13, 0.36, 0]);
  add(head, rb(0.075, 0.145, 0.205, 0.014), dark, 0.09, 0.43, 0);
  add(head, rb(0.008, 0.075, 0.15, 0.004), M('#0c0d0e', 0.15), 0.127, 0.43, 0);
  add(head, cyl(0.019, 0.02, 36), steel, 0.137, 0.43, 0, 0, 0, Math.PI / 2);
  add(head, cyl(0.0135, 0.022, 36), M('#0a1a2a', 0.05, 0.3), 0.1385, 0.43, 0, 0, 0, Math.PI / 2);
  add(head, cyl(0.0095, 0.02, 24), M('#c9a24a', 0.3, 0.9), 0.135, 0.43, 0.048, 0, 0, Math.PI / 2);
  add(head, cyl(0.0055, 0.022, 20), rubber, 0.1355, 0.43, 0.048, 0, 0, Math.PI / 2);
  for (const z of [-0.055, -0.043])
    add(
      head,
      cyl(0.0035, 0.012, 12),
      M('#f7f3d8', 0.3, 0, { emissive: '#fff6cf', emissiveIntensity: 0.7 }),
      0.131,
      0.43,
      z,
      0,
      0,
      Math.PI / 2,
    );
  // arka ekran (4:3, 162 x 122 mm görünür alan)
  const scr = part('ekran', [-0.17, 0.36, 0]),
    cv = document.createElement('canvas');
  cv.width = 648;
  cv.height = 488;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  add(scr, rb(0.01, 0.14, 0.178, 0.004), M('#101112', 0.35), 0.047, 0.43, 0);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.162, 0.122), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  pl.position.set(0.0413, 0.43, 0);
  pl.rotation.y = -Math.PI / 2;
  scr.add(pl);
  P.show = (msg, small, bg = '#fff', fg = '#141414') => {
    const c = cv.getContext('2d');
    c.fillStyle = bg;
    c.fillRect(0, 0, 648, 488);
    if (msg) {
      const t = document.createElement('canvas');
      UDili.ciz(t, msg, 24);
      const k = Math.min(640 / t.width, 484 / t.height);
      c.imageSmoothingQuality = 'high';
      c.drawImage(t, 324 - (t.width * k) / 2, 244 - (t.height * k) / 2, t.width * k, t.height * k);
    } else {
      c.fillStyle = fg;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const L = small.split('\n');
      L.forEach((s, i) => {
        c.font = '700 ' + (i ? 54 : 104) + 'px Archivo, Roboto, sans-serif';
        c.fillText(s, 324, 244 + (i - (L.length - 1) / 2) * 100);
      });
    }
    tex.needsUpdate = true;
  };
  P.show(null, kind === 'd' ? 'HAZIR' : 'YARDIMCI\nhazır');
  if (kind === 'y') {
    // soğutma fanı
    const f = part('fan', [0.16, 0.5, 0]);
    add(f, new THREE.TorusGeometry(0.075, 0.009, 14, 48), acc, 0.105, 0.578, 0, 0, Math.PI / 2);
    P.fan = new THREE.Group();
    P.fan.position.set(0.105, 0.578, 0);
    f.add(P.fan);
    for (let i = 0; i < 5; i++) {
      const b = add(P.fan, rb(0.006, 0.055, 0.026, 0.003), dark, 0, 0, 0);
      b.position.set(0, Math.cos(i * 1.2566) * 0.036, Math.sin(i * 1.2566) * 0.036);
      b.rotation.set(-0 + i * 1.2566, 0.5, 0, 'XYZ');
    }
    add(P.fan, cyl(0.014, 0.024, 24), acc, 0, 0, 0, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) add(f, rb(0.02, 0.012, 0.035, 0.004), dark, 0.1, 0.578, s * 0.095);
  }
  P.setLed = (c) => P.led.forEach((l) => l.material.emissive.set(c));
  g.userData.P = P;
  return g;
}
