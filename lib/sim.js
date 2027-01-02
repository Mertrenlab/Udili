/* Fabrika denetim simülasyonu: çizimden bağımsız çekirdek.
   Plan düzlemi x (sağ), y (ileri); metre, saniye, radyan. Robotun gerçek konumu (x,y,th) ile
   kendi kestirdiği konum (ex,ey,eth) ayrıdır; robot yalnızca kestirimini bilir. */
export const HALL = { w: 12, h: 8 };
export const RR = 0.23; // robotun dönme yarıçapı
export const CAM = { f: 0.15, h: 0.43, hfov: (62.2 * Math.PI) / 180, w: 960, H: 720 };
export const TAG = 0.18,
  STOP = 0.7,
  ESIK = 3.5;
/** Denetçi'nin ekran mesajı: "temiz" ya da "a" + (nokta no, sıcaklık farkı) çiftleri; z = ölçülemedi. */
const MESAJ = /^(temiz|a([1-5][0-9a-z])+)$/;
/** Noktaya arıza verilmiş miydi? Ölçülemeyen noktalar da sayılır. */
export const arizaVerildi = (k) => k.truth ?? (k.add > 0 || !!k.fixed);
/** Kontrol noktasındaki U Dili etiketinde yazan metin. */
export const etiketMetni = (id) => 'kn' + id;
CAM.fx = CAM.w / 2 / Math.tan(CAM.hfov / 2);

/* sabit cisimler: merkez, genişlik (x), derinlik (y), yükseklik */
export const BOX = [
  { id: 'kompresor', x: -4.0, y: 3.35, w: 1.9, d: 1.1, h: 1.15 },
  { id: 'pano', x: 0.7, y: 3.62, w: 2.1, d: 0.56, h: 1.7 },
  { id: 'kazan', x: 5.15, y: 1.9, w: 1.5, d: 1.7, h: 1.9 },
  { id: 'pompa', x: 4.3, y: -3.35, w: 1.9, d: 1.1, h: 0.95 },
  { id: 'konveyor', x: -1.6, y: -3.3, w: 4.6, d: 0.9, h: 0.85 },
  { id: 'raf', x: 0.2, y: 0.25, w: 3.6, d: 0.9, h: 1.9 },
];
export const KN = [
  { id: 1, ad: 'Kompresör', ref: 68, x: -3.5, y: 2.78, nx: 0, ny: -1 },
  { id: 2, ad: 'Elektrik panosu', ref: 41, x: 0.9, y: 3.32, nx: 0, ny: -1 },
  { id: 3, ad: 'Kazan', ref: 82, x: 4.38, y: 1.7, nx: -1, ny: 0 },
  { id: 4, ad: 'Pompa', ref: 55, x: 3.9, y: -2.78, nx: 0, ny: 1 },
  { id: 5, ad: 'Konveyör motoru', ref: 60, x: -1.0, y: -2.83, nx: 0, ny: 1 },
];
export const DOCK = { d: { x: -5.35, y: -0.2, th: 0 }, y: { x: -5.35, y: -1.7, th: 0 } };
const MEET = { x: DOCK.y.x + CAM.f + 0.55 - 0.04, y: DOCK.y.y, th: 0 }; // Denetçi arkasını Yardımcı'nın kamerasına döner

/** Fisher-Yates karıştırması: aynı tohum her tarayıcıda aynı sırayı verir. */
function karistir(dizi, rastgele) {
  for (let i = dizi.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [dizi[i], dizi[j]] = [dizi[j], dizi[i]];
  }
  return dizi;
}

export function rng(seed) {
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.n = (sd = 1) => sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  return r;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  hyp = Math.hypot;
const dBox = (b, x, y) => hyp(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(y - b.y) - b.d / 2));
export const b36 = (v) => clamp(Math.round(v), 0, 35).toString(36);

/* ışın - kutu / daire / duvar uzaklığı */
function ray(x, y, c, s, boxes, circ, max) {
  let t = max;
  const wall = (o, d, L) => {
    if (d > 1e-9) t = Math.min(t, (L - o) / d);
    else if (d < -1e-9) t = Math.min(t, (-L - o) / d);
  };
  wall(x, c, HALL.w / 2);
  wall(y, s, HALL.h / 2);
  for (const b of boxes) {
    let a = 0,
      z = t;
    const X = [
      [x - b.x, c, b.w / 2],
      [y - b.y, s, b.d / 2],
    ];
    let hit = true;
    for (const [o, d, h] of X) {
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(o) > h) {
          hit = false;
          break;
        }
        continue;
      }
      let p = (-h - o) / d,
        q = (h - o) / d;
      if (p > q) [p, q] = [q, p];
      a = Math.max(a, p);
      z = Math.min(z, q);
      if (a > z) {
        hit = false;
        break;
      }
    }
    if (hit && a > 0) t = Math.min(t, a);
  }
  for (const o of circ) {
    const dx = o.x - x,
      dy = o.y - y,
      k = dx * c + dy * s,
      q = dx * dx + dy * dy - k * k;
    if (k > 0 && q < o.r * o.r) t = Math.min(t, k - Math.sqrt(o.r * o.r - q));
  }
  return t;
}

/* ızgara: 10 cm hücre; bilinen harita + LiDAR ile görülen bilinmeyenler */
const C = 0.1,
  GW = Math.round(HALL.w / C),
  GH = Math.round(HALL.h / C),
  HARD = 0.27,
  SOFT = 0.5;
const cx = (i) => ((i % GW) + 0.5) * C - HALL.w / 2,
  cy = (i) => (Math.floor(i / GW) + 0.5) * C - HALL.h / 2;
const cell = (x, y) =>
  clamp(Math.floor((y + HALL.h / 2) / C), 0, GH - 1) * GW + clamp(Math.floor((x + HALL.w / 2) / C), 0, GW - 1);
const knownD = (x, y) => {
  let d = Math.min(HALL.w / 2 - Math.abs(x), HALL.h / 2 - Math.abs(y));
  for (const b of BOX) d = Math.min(d, dBox(b, x, y));
  return d;
};
const BASE = new Float32Array(GW * GH);
for (let i = 0; i < BASE.length; i++) BASE[i] = knownD(cx(i), cy(i));

function plan(sx, sy, gx, gy, extra) {
  const D = Float32Array.from(BASE),
    R = Math.ceil(SOFT / C);
  for (const k of extra.keys()) {
    const i0 = k % GW,
      j0 = Math.floor(k / GW);
    for (let j = Math.max(0, j0 - R); j <= Math.min(GH - 1, j0 + R); j++)
      for (let i = Math.max(0, i0 - R); i <= Math.min(GW - 1, i0 + R); i++) {
        const q = j * GW + i,
          d = hyp(i - i0, j - j0) * C - C / 2;
        if (d < D[q]) D[q] = d;
      }
  }
  const S = cell(sx, sy),
    G = cell(gx, gy),
    g = new Float32Array(D.length).fill(1e9),
    par = new Int32Array(D.length).fill(-1),
    heap = [[0, S]];
  g[S] = 0;
  const ok = (i) => D[i] >= HARD || (hyp(cx(i) - sx, cy(i) - sy) < 0.35 && D[i] > 0.05) || (i === G && D[i] > 0.15);
  const push = (n) => {
    heap.push(n);
    let i = heap.length - 1;
    while (i) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const r = heap[0],
      l = heap.pop();
    if (heap.length) {
      heap[0] = l;
      let i = 0;
      for (;;) {
        let m = i,
          a = 2 * i + 1;
        if (a < heap.length && heap[a][0] < heap[m][0]) m = a;
        if (a + 1 < heap.length && heap[a + 1][0] < heap[m][0]) m = a + 1;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return r;
  };
  let found = false;
  while (heap.length) {
    const [, u] = pop();
    if (u === G) {
      found = true;
      break;
    }
    if (par[u] === -2) continue;
    const pu = par[u];
    const ui = u % GW,
      uj = Math.floor(u / GW);
    for (let dj = -1; dj < 2; dj++)
      for (let di = -1; di < 2; di++) {
        if (!di && !dj) continue;
        const i = ui + di,
          j = uj + dj;
        if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
        const v = j * GW + i;
        if (!ok(v)) continue;
        const c = g[u] + hyp(di, dj) * C * (1 + (D[v] < SOFT ? (5 * (SOFT - D[v])) / SOFT : 0));
        if (c < g[v] - 1e-6) {
          g[v] = c;
          par[v] = u;
          push([c + hyp(cx(v) - gx, cy(v) - gy), v]);
        }
      }
  }
  if (!found) return null;
  const P = [];
  for (let u = G; u !== -1; u = par[u]) {
    P.push([cx(u), cy(u)]);
    if (u === S) break;
  }
  P.reverse();
  if (P.length < 2)
    return [
      [sx, sy],
      [gx, gy],
    ];
  P[P.length - 1] = [gx, gy];
  P[0] = [sx, sy];
  // görüş hattı varsa ara noktaları at
  const see = (a, b) => {
    const L = hyp(b[0] - a[0], b[1] - a[1]),
      n = Math.ceil(L / 0.05);
    const need = Math.min(SOFT - 0.08, Math.max(HARD, Math.min(D[cell(...a)], D[cell(...b)])));
    for (let i = 1; i < n; i++) if (D[cell(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)] < need) return false;
    return true;
  };
  const Q = [P[0]];
  let i = 0;
  while (i < P.length - 1) {
    let j = Math.min(P.length - 1, i + 60);
    while (j > i + 1 && !see(P[i], P[j])) j--;
    Q.push(P[j]);
    i = j;
  }
  return Q;
}

/* etiketin dört köşesinden düzlemsel konum: yeniden izdüşüm hatasını en küçükle, yön için jiroskop önseli */
/** Etiketin görüntüdeki dört köşesinden robotun konumunu bulur (Gauss-Newton). kod: UDili.coz sonucu. */
export function solvePose(k, kod, ex, ey, eth) {
  const { koseler: corners, cerceve } = kod,
    L = TAG / Math.max(cerceve.genislik, cerceve.yukseklik),
    hy = cerceve.yariBoy * L,
    hx = cerceve.yariEn * L,
    P = [
      [-hx, hy],
      [hx, hy],
      [hx, -hy],
      [-hx, -hy],
    ].map(([a, b]) => [k.x - k.ny * a, k.y + k.nx * a, CAM.h + b]);
  const res = (q) => {
    const c = Math.cos(q[2]),
      s = Math.sin(q[2]),
      X = q[0] + CAM.f * c,
      Y = q[1] + CAM.f * s,
      r = [];
    P.forEach((p, i) => {
      const dx = p[0] - X,
        dy = p[1] - Y,
        z = dx * c + dy * s;
      r.push(
        CAM.w / 2 + (CAM.fx * (dx * s - dy * c)) / z - corners[i][0],
        CAM.H / 2 - (CAM.fx * (p[2] - CAM.h)) / z - corners[i][1],
      );
    });
    r.push(wrap(q[2] - eth) / 0.02);
    return r;
  };
  let q = [ex, ey, eth];
  for (let it = 0; it < 12; it++) {
    const r = res(q),
      J = [0, 1, 2].map((i) => {
        const p = q.slice();
        p[i] += 1e-5;
        return res(p).map((v, j) => (v - r[j]) / 1e-5);
      }),
      A = [[], [], []];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) A[i][j] = J[i].reduce((s, v, n) => s + v * J[j][n], i === j ? 1e-6 : 0);
      A[i][3] = -J[i].reduce((s, v, n) => s + v * r[n], 0);
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        if (j !== i) {
          const f = A[j][i] / A[i][i];
          for (let c = i; c < 4; c++) A[j][c] -= f * A[i][c];
        }
    const d = A.map((a, i) => a[3] / a[i]);
    q = q.map((v, i) => v + d[i]);
    if (hyp(d[0], d[1]) < 1e-6) break;
  }
  const r = res(q).slice(0, 8),
    rms = Math.sqrt(r.reduce((s, v) => s + v * v, 0) / 8);
  return { x: q[0], y: q[1], th: q[2], rms, ok: rms < 4 && hyp(q[0] - ex, q[1] - ey) < 0.6 };
}

class Robot {
  constructor(w, kind, dock) {
    Object.assign(this, {
      w,
      kind,
      x: dock.x,
      y: dock.y,
      th: dock.th,
      ex: dock.x,
      ey: dock.y,
      eth: dock.th,
      v: 0,
      om: 0,
      cv: 0,
      co: 0,
      wl: 0,
      wr: 0,
      path: null,
      goal: null,
      scan: [],
      extra: new Map(),
      stuck: 0,
      back: 0,
      wait: 0,
      trail: [],
      etrail: [],
      dist: 0,
      contacts: 0,
      inC: false,
      screen: null,
      fan: 0,
      next: 0,
    });
    const r = w.r;
    this.eR = 1 + r.n(0.006);
    this.eB = 1 + r.n(0.003);
    this.bias = r.n(0.0003); // jiroskop sapması her duruşta yeniden ölçüldüğü için küçük kalır
  }
  go(x, y, th, slow) {
    this.goal = { x, y, th, slow };
    this.path = null;
    this.next = 0;
    this.fail = 0;
  }
  sense() {
    const N = 144,
      o = this.w.others(this),
      S = [];
    this.sx = this.x;
    this.sy = this.y;
    for (let i = 0; i < N; i++) {
      const a = this.th + (i / N) * 6.283185,
        d = ray(this.x, this.y, Math.cos(a), Math.sin(a), this.w.boxes, o, 6) + this.w.r.n(0.008);
      S.push(d);
    }
    this.scan = S;
    this.sth = this.th;
    const t = this.w.t;
    let nw = 0;
    for (const [k] of this.extra) {
      const dx = cx(k) - this.ex,
        dy = cy(k) - this.ey,
        d = hyp(dx, dy);
      if (d > 0.3 && d < 3) {
        const i = Math.round((wrap(Math.atan2(dy, dx) - this.eth) / 6.283185) * N + N) % N;
        if (Math.min(S[i], S[(i + 1) % N], S[(i + N - 1) % N]) > d + 0.2) this.extra.delete(k);
      }
      if (t - this.extra.get(k) > 40) this.extra.delete(k);
    }
    for (let i = 0; i < N; i++) {
      const d = S[i];
      if (d > 3) continue;
      const a = this.eth + (i / N) * 6.283185,
        X = this.ex + d * Math.cos(a),
        Y = this.ey + d * Math.sin(a);
      if (knownD(X, Y) < 0.17) continue;
      const k = cell(X, Y);
      if (!this.extra.has(k)) nw++;
      this.extra.set(k, t);
    }
    if (nw && this.goal) this.next = Math.min(this.next, t + 0.05);
  }
  drive(dt) {
    let v = 0,
      om = 0;
    const g = this.goal,
      t = this.w.t;
    if (this.back > 0) {
      this.back -= dt;
      v = -0.15;
      om = 0.25 * (this.backS || 1);
      if (this.back <= 0) this.next = 0;
    } else if (g) {
      const dg = hyp(g.x - this.ex, g.y - this.ey);
      if (g.turn || dg < 0.035 || (g.near && dg > g.near + 0.01 && dg < 0.12)) {
        g.turn = true;
        const e = wrap(g.th - this.eth);
        om = clamp(2.6 * e, -1.3, 1.3);
        if (Math.abs(e) < 0.012 && Math.abs(this.om) < 0.05) {
          this.goal = null;
          om = 0;
        }
      } else {
        g.near = dg < 0.12 ? Math.min(g.near || 1, dg) : 0;
        if (t >= this.next) {
          this.path =
            plan(this.ex, this.ey, g.x, g.y, this.extra) || (this.fail > 2 ? plan(this.ex, this.ey, g.x, g.y, new Map()) : null);
          this.next = t + 0.8;
          if (!this.path) {
            this.fail = (this.fail || 0) + 1;
            if (this.fail > 6) {
              this.extra.clear();
              this.fail = 0;
              this.blocked = (this.blocked || 0) + 1;
            }
          } else this.fail = 0;
        }
        if (this.path) {
          const P = this.path;
          let bi = 0,
            bt = 0,
            bd = 1e9;
          for (let i = 0; i < P.length - 1; i++) {
            const ax = P[i][0],
              ay = P[i][1],
              dx = P[i + 1][0] - ax,
              dy = P[i + 1][1] - ay,
              l = dx * dx + dy * dy || 1e-9,
              u = clamp(((this.ex - ax) * dx + (this.ey - ay) * dy) / l, 0, 1),
              d = hyp(ax + u * dx - this.ex, ay + u * dy - this.ey);
            if (d < bd) {
              bd = d;
              bi = i;
              bt = u;
            }
          }
          let look = 0.28,
            i = bi,
            u = bt,
            tx,
            ty;
          for (;;) {
            const dx = P[i + 1][0] - P[i][0],
              dy = P[i + 1][1] - P[i][1],
              l = hyp(dx, dy) || 1e-9,
              rem = l * (1 - u);
            if (look <= rem || i === P.length - 2) {
              const q = Math.min(1, u + look / l);
              tx = P[i][0] + q * dx;
              ty = P[i][1] + q * dy;
              break;
            }
            look -= rem;
            i++;
            u = 0;
          }
          const e = wrap(Math.atan2(ty - this.ey, tx - this.ex) - this.eth);
          om = clamp(3 * e, -1.6, 1.6);
          const vm = 0.55;
          v = Math.abs(e) > 0.7 ? 0 : vm * Math.cos(e) ** 2;
          v = Math.min(v, Math.sqrt(2 * 0.35 * dg) + 0.03);
          let f = 9;
          const S = this.scan,
            n = S.length;
          if (n)
            for (let k = -14; k <= 14; k++) {
              const d = S[(k + n) % n],
                a = (k / n) * 6.283;
              if (Math.abs(d * Math.sin(a)) < RR + 0.03) f = Math.min(f, d * Math.cos(a));
            }
          this.front = f;
          if (f < 0.75) v = Math.min(v, Math.max(0, (f - RR - 0.05) * 0.9));
          if (v < 0.03 && Math.abs(om) < 0.25 && dg > 0.06) {
            this.stuck += dt;
            if (this.stuck > 1.6) {
              this.stuck = 0;
              const l = S[Math.round(n / 4)],
                r = S[Math.round((3 * n) / 4)];
              this.back = S[n >> 1] > 0.45 ? 1.0 : 0;
              this.backS = l > r ? 1 : -1;
              this.next = 0;
            }
          } else this.stuck = 0;
        }
      }
    }
    // tekerlek hız döngüsü: ivme sınırı + birinci derece motor
    this.cv += clamp(v - this.cv, -1.2 * dt, 0.6 * dt);
    this.co += clamp(om - this.co, -5 * dt, 5 * dt);
    const k = 1 - Math.exp(-dt / 0.07);
    this.v += (this.cv - this.v) * k;
    this.om += (this.co - this.om) * k;
  }
  move(dt) {
    const r = this.w.r,
      v = this.v * (1 + r.n(0.02)),
      om = this.om * (1 + r.n(0.02)),
      a = this.th + (om * dt) / 2;
    let nx = this.x + v * dt * Math.cos(a),
      ny = this.y + v * dt * Math.sin(a);
    let hit = false;
    for (const b of this.w.boxes) if (dBox(b, nx, ny) < RR - 0.02) hit = true;
    for (const o of this.w.others(this)) if (hyp(o.x - nx, o.y - ny) < RR + o.r - 0.02) hit = true;
    if (Math.abs(nx) > HALL.w / 2 - RR + 0.02 || Math.abs(ny) > HALL.h / 2 - RR + 0.02) hit = true;
    if (hit) {
      if (!this.inC) {
        this.contacts++;
        this.w.log(this, 'Temas algılandı, geri çekiliyor', 'bad');
      }
      this.inC = true;
      nx = this.x;
      ny = this.y;
      this.cv = this.v = 0;
      this.back = Math.max(this.back, 0.8);
    } else this.inC = false;
    this.dist += hyp(nx - this.x, ny - this.y);
    this.x = nx;
    this.y = ny;
    this.th = wrap(this.th + om * dt);
    // odometri + jiroskop
    const still = Math.abs(this.v) < 0.003 && Math.abs(this.om) < 0.003; // dururken jiroskop sayılmaz
    const go = still ? om * dt : om * dt * this.eB + this.bias * dt + r.n(0.00025),
      d = v * dt * this.eR + r.n(0.00015),
      b = this.eth + go / 2;
    if (!hit) {
      this.ex += d * Math.cos(b);
      this.ey += d * Math.sin(b);
    }
    this.eth = wrap(this.eth + go);
    this.wl += ((v - om * 0.13) * dt) / 0.05;
    this.wr += ((v + om * 0.13) * dt) / 0.05;
    const T = this.trail,
      q = T[T.length - 1];
    if (!q || hyp(q[0] - this.x, q[1] - this.y) > 0.06) {
      T.push([this.x, this.y]);
      this.etrail.push([this.ex, this.ey]);
    }
  }
}

export class World {
  constructor(seed = 1, opt = {}) {
    this.seed = seed;
    this.r = rng(seed);
    this.t = 0;
    this.events = [];
    this.crates = [];
    this.pending = null;
    this.done = false;
    this.running = false;
    this.acc = 0;
    this.sc = 0;
    this.kn = KN.map((k) => ({
      ...k,
      T: k.ref + this.r.n(0.5),
      add: 0,
      st: 'bekliyor',
      read: null,
      moving: null,
      e0: null,
      e1: null,
      m: null,
      dev: null,
      fixed: false,
    }));
    this.d = new Robot(this, 'd', DOCK.d);
    this.y = new Robot(this, 'y', DOCK.y);
    this.msg = null;
    this.got = null;
    if (opt.random !== false) {
      const ids = karistir([0, 1, 2, 3, 4], this.r).slice(0, 1 + Math.floor(this.r() * 2));
      for (const i of ids) this.fault(i, 6 + this.r() * 18);
      const S = [
        [-2.6, 1.75],
        [2.75, 2.2],
        [2.9, -1.4],
        [-3.0, -0.6],
        [0.9, -1.35],
        [3.1, 0.3],
      ];
      const s = S[Math.floor(this.r() * S.length)];
      this.crate(s[0] + this.r.n(0.12), s[1] + this.r.n(0.12));
    }
    this.pd = this.runD();
    this.py = this.runY();
    this.wd = this.wy = 0;
  }
  get boxes() {
    return this.crates.length ? BOX.concat(this.crates) : BOX;
  }
  others(a) {
    const o = a === this.d ? this.y : this.d;
    return o ? [{ x: o.x, y: o.y, r: 0.19 }] : [];
  }
  log(r, text, kind = '') {
    this.events.push({ t: this.t, who: r === this.y ? 'y' : 'd', text, kind });
  }
  fault(i, a) {
    this.kn[i].add = a;
    this.kn[i].T = this.kn[i].ref + a;
  }
  crate(x, y) {
    if (knownD(x, y) < 0.42 || this.crates.length > 5) return false;
    for (const o of [this.d, this.y]) if (o && hyp(o.x - x, o.y - y) < 0.55) return false;
    for (const k of KN) if (hyp(k.x + k.nx * (STOP + CAM.f) - x, k.y + k.ny * (STOP + CAM.f) - y) < 0.62) return false;
    if (x < -3.4 && y > -2.6 && y < 0.7) return false; // istasyon alanı boş kalır
    this.crates.push({ id: 'kutu', x, y, w: 0.32, d: 0.32, h: 0.34 });
    return true;
  }
  /* görev programları: yield {goto}|{wait}|{shot}; {shot} dış dünyadan (kamera + çözücü) yanıt bekler */
  *visit(r, k) {
    r.target = k;
    let a = null;
    // önce tam karşıdan; okunmazsa yana kayıp başka açıdan (parlama açıyla yer değiştirir), sonra daha uzaktan
    for (const [lat, far] of [
      [0, 0],
      [0.3, 0],
      [-0.3, 0],
      [0.42, 0.15],
      [-0.42, 0.15],
    ]) {
      const x = k.x + k.nx * (STOP + CAM.f + far) - k.ny * lat,
        y = k.y + k.ny * (STOP + CAM.f + far) + k.nx * lat;
      if (lat && knownD(x, y) < HARD + 0.02) continue;
      if (lat) this.log(r, 'KN-' + k.id + ' okunamadı, başka açıdan bakıyor');
      r.go(x, y, Math.atan2(k.y - y, k.x - x));
      r.blocked = 0;
      const t0 = this.t;
      while (r.goal) {
        yield { wait: 0 };
        if (r.blocked > 1 || this.t - t0 > 90) {
          r.goal = null;
          if (!lat) {
            r.target = null;
            this.log(r, 'KN-' + k.id + ' noktasına yol yok, atlandı', 'bad');
            return null;
          }
        }
      }
      yield { wait: 0.35 };
      for (let i = 0; i < 2 && !a; i++) {
        a = yield { shot: true };
        if (a && a.metin !== etiketMetni(k.id)) a = null;
      }
      if (a) break;
    }
    r.target = null;
    if (!a) {
      this.log(r, 'KN-' + k.id + ' etiketi okunamadı', 'bad');
      return null;
    }
    const e0 = hyp(r.ex - r.x, r.ey - r.y),
      p = solvePose(k, a, r.ex, r.ey, r.eth);
    if (p.ok) {
      r.ex = p.x;
      r.ey = p.y;
      r.eth = p.th;
    }
    const e1 = hyp(r.ex - r.x, r.ey - r.y);
    return { e0, e1, ok: p.ok };
  }
  *runD() {
    const r = this.d;
    while (!this.running) yield { wait: 0 };
    this.t0 = this.t;
    this.log(r, 'Göreve başladı');
    for (const k of this.kn) {
      k.st = 'gidiliyor';
      const a = yield* this.visit(r, k);
      if (!a) {
        k.st = 'okunamadı';
        r.screen = null;
        continue;
      }
      Object.assign(k, { read: this.t, e0: a.e0, e1: a.e1, st: 'ölçülüyor' });
      this.log(
        r,
        'KN-' +
          k.id +
          ' okundu, konum hatası ' +
          (a.e0 * 100).toFixed(1).replace('.', ',') +
          ' → ' +
          (a.e1 * 100).toFixed(1).replace('.', ',') +
          ' cm',
      );
      const na = Math.atan2(k.y - r.ey, k.x - r.ex);
      if (Math.abs(wrap(na - r.eth)) > 0.03) {
        r.goal = { x: r.ex, y: r.ey, th: na, turn: true };
        while (r.goal) yield { wait: 0 };
      } // sıcaklık sensörünü ölçüm noktasına çevir
      yield { wait: 1.5 };
      const c = Math.cos(r.th),
        s = Math.sin(r.th),
        lat = (k.x - r.x) * s - (k.y - r.y) * c,
        aim = Math.min(0.5, (lat / 0.15) ** 2);
      const off = this.r.n(0.25);
      let m = 0;
      for (let i = 0; i < 10; i++) m += (k.T - aim * (k.T - 24) * 0.3 + off + this.r.n(0.2)) / 10;
      k.truth = k.add > 0;
      k.m = m;
      k.dev = m - k.ref;
      const bad = k.dev > ESIK;
      k.st = bad ? 'arıza' : 'normal';
      k.bad = bad;
      this.log(
        r,
        k.ad +
          ' ' +
          m.toFixed(1).replace('.', ',') +
          ' °C, ' +
          (bad ? 'normalden ' + k.dev.toFixed(1).replace('.', ',') + ' °C sıcak: ARIZA' : 'normal'),
        bad ? 'bad' : 'ok',
      );
      yield { wait: 0.5 };
    }
    const bad = this.kn.filter((k) => k.bad || k.dev === null);
    this.msg = bad.length
      ? 'a' + bad.map((k) => k.id + (k.dev === null ? 'z' : Math.min(34, Math.round(k.dev)).toString(36))).join('')
      : 'temiz'; // z: ölçülemedi
    this.report = this.kn.map((k) => (k.dev === null ? 'z' : Math.min(34, Math.max(0, Math.round(k.dev))).toString(36))).join('');
    r.go(MEET.x, MEET.y, MEET.th);
    while (r.goal) yield { wait: 0 };
    r.screen = this.msg;
    this.log(r, 'Sonucu ekranında U Dili koduyla gösteriyor');
    const t = this.t;
    while (!this.got && this.t - t < 25) yield { wait: 0.1 };
    yield { wait: 0.8 };
    r.go(MEET.x + 0.45, MEET.y + 0.5, Math.PI / 2);
    while (r.goal) yield { wait: 0 };
    r.go(DOCK.d.x, DOCK.d.y, DOCK.d.th);
    while (r.goal) yield { wait: 0 };
    this.tD = this.t - this.t0;
    this.log(r, 'Denetim turu bitti');
    if (!bad.length || !this.got) this.done = true;
  }
  *runY() {
    const r = this.y,
      d = this.d;
    while (!d.screen) yield { wait: 0.1 };
    yield { wait: 0.5 };
    let a = null;
    for (let i = 0; i < 8 && !a; i++) {
      a = yield { shot: true, screen: true };
      if (a && !MESAJ.test(a.metin)) a = null; // biçimi uyan her mesajı kabul eder, doğrusunu bilmez
      if (!a) yield { wait: 0.4 };
    }
    if (!a) {
      this.log(r, 'Ekrandaki kod okunamadı', 'bad');
      return;
    }
    this.got = a.metin;
    const L = [];
    if (a.metin[0] === 'a')
      for (let i = 1; i < a.metin.length; i += 2)
        L.push([+a.metin[i], a.metin[i + 1] === 'z' ? null : parseInt(a.metin[i + 1], 36)]);
    if (!L.length) {
      this.log(r, 'Denetçi’nin ekranını okudu: arıza yok', 'ok');
      return;
    }
    this.log(
      r,
      'Denetçi’nin ekranını okudu: ' +
        L.map((v) => 'KN-' + v[0] + (v[1] === null ? ' (ölçülemedi)' : ' (+' + v[1] + ' °C)')).join(', '),
    );
    while (hyp(d.x - r.x, d.y - r.y) < 1.15 || (d.goal && d.y < DOCK.d.y - 0.35)) yield { wait: 0.1 };
    for (const [id, dv] of L) {
      const k = this.kn[id - 1];
      k.st = 'müdahale';
      const v = yield* this.visit(r, k);
      if (!v) {
        k.st = dv === null ? 'okunamadı' : 'arıza';
        continue;
      }
      if (dv === null) {
        yield { wait: 1 };
        k.dev2 = k.T - k.ref;
        if (k.dev2 <= ESIK) {
          k.st = 'normal';
          this.log(r, k.ad + ' ölçüldü, normal', 'ok');
          continue;
        }
        k.bad = true;
      }
      r.fan = 1;
      this.log(r, 'KN-' + id + ' okundu, ' + k.ad + ' soğutuluyor');
      k.cool = true;
      while (k.T > k.ref + 1) yield { wait: 0.2 };
      r.fan = 0;
      k.cool = false;
      k.add = 0;
      k.st = 'giderildi';
      k.fixed = true;
      this.log(r, k.ad + ' ' + k.T.toFixed(1).replace('.', ',') + ' °C, giderildi', 'ok');
    }
    r.go(DOCK.y.x, DOCK.y.y, DOCK.y.th);
    while (r.goal) yield { wait: 0 };
    while (this.tD === undefined) yield { wait: 0.1 };
    this.log(r, 'İstasyona döndü');
    this.done = true;
  }
  /* bir adım; kamera yanıtı beklenirken robot zaten durduğundan zaman da bekler */
  step(dt) {
    if (this.pending) return false;
    this.t += dt;
    this.sc -= dt;
    if (this.sc <= 0) {
      this.sc = 0.1;
      for (const r of [this.d, this.y]) if (r.goal) r.sense();
    }
    for (const r of [this.d, this.y]) {
      r.drive(dt);
      r.move(dt);
    }
    for (const k of this.kn) {
      const goal = k.ref + (k.cool ? 0 : k.add);
      k.T += ((goal - k.T) * dt) / (k.cool ? 1.6 : 3) + this.r.n(0.02);
    }
    for (const [g, w, r] of [
      ['pd', 'wd', this.d],
      ['py', 'wy', this.y],
    ]) {
      if (!this[g] || this.pending) continue;
      this[w] -= dt;
      if (this[w] > 0) continue;
      this.adv(g, w, r, undefined);
    }
    return true;
  }
  adv(g, w, r, val) {
    const o = this[g].next(val);
    if (o.done) {
      this[g] = null;
      return;
    }
    if (o.value.shot) this.pending = { r, g, w, screen: !!o.value.screen };
    else this[w] = o.value.wait;
  }
  answer(a) {
    const p = this.pending;
    this.pending = null;
    this.adv(p.g, p.w, p.r, a);
  }
  /* hareket halindeki kare için: hedef etiket kadrajda mı */
  inView(r) {
    const k = r.target;
    if (!k || !r.goal || (r.goal.turn && Math.abs(r.v) < 0.02)) return null;
    const c = Math.cos(r.th),
      s = Math.sin(r.th),
      dx = k.x - r.x - CAM.f * c,
      dy = k.y - r.y - CAM.f * s,
      z = dx * c + dy * s,
      u = dx * s - dy * c,
      face = -(c * k.nx + s * k.ny);
    return z > 0.4 && z < 2.2 && Math.abs(u / z) < 0.45 && face > 0.6 ? { k, z } : null;
  }
}
