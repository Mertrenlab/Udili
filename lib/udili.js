/* Robotik U Dili - cok satirli (metin / web adresi tasiyan) kodlayici ve cozucu.
   Temel: WO2024063722A1 ve U. Sakarya, SIViP 18(1), 2024. Yardimci cizgi sag altta, n = 4, taban 8.
   Bu dosyadaki cok satirli yerlesim, karakter tablosu ve hata duzeltme bizim eklememizdir.

   Koordinatlar L birimindedir: x saga, y YUKARI. Bir satir = bir U.
   Taban cizgisi y=0, x=0..18; sinir cizgileri x=0 ve x=18, y=0..4; yardimci cizgi x=18, y=0..-1.
   16 kod cizgisi x=1.5 .. 16.5; m>0 yukari (U'nun icine), m<0 asagi. Satir araligi 9 L.
   Iki cizgi (6 bit) = bir sembol; satir basina 8 sembol; GF(64) uzerinde Reed-Solomon.
   Semboller cizilmeden once sabit bir maskeyle XOR'lanir (tekduze desen gecerli kod sayilmasin). En az 2 satir. */
(function (root) {
'use strict';
const K = 16, W = K + 2, N = 4, PITCH = 9, TS = 0.7, TC = 0.44, QUIET = 1.6, SYM = 8, MAXR = 7;
const PAR = [0, 4, 6, 8, 8, 10, 12, 14];
const lineX = j => 1.5 + j;
const M_OF = [-4, -3, -2, -1, 1, 2, 3, 4];              // basamak -> m (patent, Sekil 2)
/* maske: r satirli kodda i. sembol */
const mask = (i, r) => ((i * 37 + 11 * r + 21) ^ ((i * i * 5) >> 2)) & 63;
const digitOf = m => m < 0 ? m + 4 : m + 3;

/* ---------- karakter tablosu (64 sembol) ---------- */
const CH = 'abcdefghijklmnopqrstuvwxyz0123456789-._/:?#=&%+~@,!'.split('').concat([' ']);
const UP = 52, ESC = 53, END = 54;                       // buyuk harf, unicode, bitis
const TOK = { 55: '.com.tr', 56: '.edu.tr', 57: '.gov.tr', 58: '.com', 59: '.org', 60: '.net', 61: '.html', 62: 'www.', 63: 'index' };
const PRE = ['', 'https://', 'https://www.', 'http://', 'http://www.', 'mailto:', 'tel:'];
const IDX = {}; CH.forEach((c, i) => IDX[c] = i);

function pack(text) {
  let h = 0;
  PRE.forEach((p, i) => { if (p && text.startsWith(p) && p.length > PRE[h].length) h = i; });
  const s = text.slice(PRE[h].length), out = [h];
  const toks = Object.keys(TOK).sort((a, b) => TOK[b].length - TOK[a].length);
  for (let i = 0; i < s.length;) {
    const t = toks.find(k => s.startsWith(TOK[k], i));
    if (t) { out.push(+t); i += TOK[t].length; continue; }
    const cp = s.codePointAt(i), c = String.fromCodePoint(cp), lo = c.toLowerCase();
    if (c in IDX) out.push(IDX[c]);
    else if (/^[A-Z]$/.test(c)) out.push(UP, IDX[lo]);
    else if (cp < 4096) out.push(ESC, cp >> 6, cp & 63);
    else throw new Error('Bu karakter desteklenmiyor: ' + c);
    i += c.length;
  }
  return out;
}
function unpack(d) {
  if (!(d[0] < PRE.length)) return null;
  let s = PRE[d[0]];
  for (let i = 1; i < d.length; i++) {
    const v = d[i];
    if (v === END) { for (i++; i < d.length; i++) if (d[i] !== END) return null; break; }
    if (v < 52) s += CH[v];
    else if (v === UP) { const u = d[++i]; if (!(u < 26)) return null; s += CH[u].toUpperCase(); }
    else if (v === ESC) { if (i + 2 >= d.length) return null; s += String.fromCodePoint((d[i + 1] << 6) | d[i + 2]); i += 2; }
    else s += TOK[v];
  }
  return s;
}

/* ---------- GF(64) Reed-Solomon ---------- */
const EXP = new Uint8Array(126), LOG = new Uint8Array(64);
for (let i = 0, x = 1; i < 63; i++) { EXP[i] = EXP[i + 63] = x; LOG[x] = i; x <<= 1; if (x & 64) x ^= 0x43; }
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0, inv = a => EXP[(63 - LOG[a]) % 63], pw = e => EXP[((e % 63) + 63) % 63];
function rsEncode(data, np) {
  let g = [1];
  for (let i = 0; i < np; i++) { const q = new Array(g.length + 1).fill(0); g.forEach((c, j) => { q[j] ^= c; q[j + 1] ^= mul(c, EXP[i]); }); g = q; }
  const r = data.concat(new Array(np).fill(0));
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let j = 1; j <= np; j++) r[i + j] ^= mul(g[j], f); }
  return data.concat(r.slice(data.length));
}
const ev = (p, x) => { let y = 0; for (let i = p.length - 1; i >= 0; i--) y = mul(y, x) ^ p[i]; return y; };   // p[i]: x^i
/* 2*hata + silinti <= np-2 sinirinda duzeltir; kalan iki sembol yanlis okumaya karsi sigortadir */
function rsDecode(cw, np, erase) {
  const n = cw.length, c = cw.slice(); erase = erase || [];
  if (erase.length > np - 2) return null;
  const synd = a => { const S = []; for (let i = 0; i < np; i++) { let y = 0; for (let j = 0; j < n; j++) y = mul(y, EXP[i]) ^ a[j]; S.push(y); } return S; };
  const S = synd(c);
  if (!S.some(v => v)) return { data: c.slice(0, n - np), fixed: 0 };
  let G = [1];                                                        // silinti polinomu
  for (const p of erase) { const X = pw(n - 1 - p), q = new Array(G.length + 1).fill(0); G.forEach((v, i) => { q[i] ^= v; q[i + 1] ^= mul(v, X); }); G = q; }
  let C = G.slice(), B = G.slice(), L = erase.length;                 // Berlekamp-Massey
  for (let r = erase.length; r < np; r++) {
    let d = 0; for (let i = 0; i < C.length; i++) if (r - i >= 0) d ^= mul(C[i], S[r - i]);
    B = [0].concat(B);
    if (d) {
      const T = C.slice(); while (T.length < B.length) T.push(0);
      for (let i = 0; i < B.length; i++) T[i] ^= mul(d, B[i]);
      if (2 * L <= r + erase.length) { const di = inv(d); B = C.map(v => mul(v, di)); L = r + 1 + erase.length - L; }
      C = T;
    }
  }
  while (C.length > 1 && !C[C.length - 1]) C.pop();
  const deg = C.length - 1, errs = deg - erase.length;
  if (errs < 0 || 2 * errs + erase.length > np - 2) return null;
  const pos = []; for (let j = 0; j < n; j++) if (!ev(C, pw(-(n - 1 - j)))) pos.push(j);
  if (pos.length !== deg) return null;
  const O = new Array(np).fill(0); for (let i = 0; i < np; i++) for (let j = 0; j < C.length && j <= i; j++) O[i] ^= mul(C[j], S[i - j]);
  const D = []; for (let i = 1; i < C.length; i++) D.push(i & 1 ? C[i] : 0);
  for (const j of pos) { const X = pw(n - 1 - j), Xi = inv(X), den = ev(D, Xi); if (!den) return null; c[j] ^= mul(X, mul(ev(O, Xi), inv(den))); }
  if (synd(c).some(v => v)) return null;
  return { data: c.slice(0, n - np), fixed: pos.length };
}

/* ---------- kodlayici ---------- */
function encode(text) {
  if (!text) throw new Error('Metin boş');
  const p = pack(text); let r = 2;
  while (r <= MAXR && r * SYM - PAR[r] < p.length) r++;
  if (r > MAXR) throw new Error('Metin çok uzun: en fazla ' + (MAXR * SYM - PAR[MAXR] - 1) + ' sembol sığar, bu metin ' + (p.length - 1));
  const k = r * SYM - PAR[r]; while (p.length < k) p.push(END);
  const cw = rsEncode(p, PAR[r]), rows = [];
  for (let i = 0; i < r; i++) { const m = []; for (let s = 0; s < SYM; s++) { const v = cw[i * SYM + s] ^ mask(i * SYM + s, r); m.push(M_OF[v >> 3], M_OF[v & 7]); } rows.push(m); }
  return { text, rows, codewords: cw, parity: PAR[r] };
}
/* cizim: [x, y, genislik, yukseklik] dikdortgenleri, sol ust kose, y asagi, birim L */
function layout(rows) {
  const w = W + TS + 2 * QUIET, ox = QUIET + TS / 2, R = [], top = QUIET + N;
  const h = 2 * QUIET + 2 * N + (rows.length - 1) * PITCH;
  rows.forEach((ms, i) => {
    const y0 = top + i * PITCH, a = TS / 2;
    R.push([ox - a, y0 - a, W + TS, TS], [ox - a, y0 - N, TS, N], [ox + W - a, y0 - N, TS, N], [ox + W - a, y0, TS, 1]);
    ms.forEach((m, j) => R.push([ox + lineX(j) - TC / 2, m > 0 ? y0 - m : y0, TC, Math.abs(m)]));
  });
  return { w, h, rects: R };
}
function svg(text) {
  const l = layout(encode(text).rows), f = v => +v.toFixed(3);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + f(l.w) + ' ' + f(l.h) + '" shape-rendering="geometricPrecision"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="' +
    l.rects.map(r => 'M' + f(r[0]) + ' ' + f(r[1]) + 'h' + f(r[2]) + 'v' + f(r[3]) + 'h' + f(-r[2]) + 'z').join('') + '"/></svg>';
}
function draw(canvas, text, ppu) {
  const l = layout(encode(text).rows), g = canvas.getContext('2d');
  canvas.width = Math.round(l.w * ppu); canvas.height = Math.round(l.h * ppu);
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = '#000';
  for (const r of l.rects) { const x = Math.round(r[0] * ppu), y = Math.round(r[1] * ppu); g.fillRect(x, y, Math.round((r[0] + r[2]) * ppu) - x, Math.round((r[1] + r[3]) * ppu) - y); }
}

/* ---------- goruntu isleme ---------- */
function binarize(g, w, h, rad, bias) {                                // yerel ortalamaya gore koyu pikseller
  const I = new Uint32Array((w + 1) * (h + 1)), b = new Uint8Array(w * h), W1 = w + 1;
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } }
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - rad), y1 = Math.min(h, y + rad + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rad), x1 = Math.min(w, x + rad + 1);
      const m = (I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0]) / ((x1 - x0) * (y1 - y0));
      if (g[y * w + x] < m * (1 - bias) - 2) b[y * w + x] = 1;
    }
  }
  return b;
}
function components(b, w, h, minExt) {                                 // satir kosulari + birlestir-bul
  const X0 = [], X1 = [], Y = [], P = []; const find = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; };
  let prev = 0, cur = 0;
  for (let y = 0; y < h; y++) {
    const st = X0.length; let k = prev; const o = y * w;
    for (let x = 0; x < w;) {
      if (!b[o + x]) { x++; continue; }
      const s = x; while (x < w && b[o + x]) x++;
      const id = X0.length; X0.push(s); X1.push(x - 1); Y.push(y); P.push(id);
      while (k < st && X1[k] < s - 1) k++;
      for (let q = k; q < st && X0[q] <= x; q++) { const A = find(q), B = find(id); if (A !== B) P[Math.max(A, B)] = Math.min(A, B); }
    }
    prev = st; cur = st;
  }
  const M = new Map();
  for (let i = 0; i < X0.length; i++) {
    const r = find(i); let c = M.get(r);
    if (!c) M.set(r, c = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0, runs: [] });
    c.x0 = Math.min(c.x0, X0[i]); c.x1 = Math.max(c.x1, X1[i]); c.y0 = Math.min(c.y0, Y[i]); c.y1 = Math.max(c.y1, Y[i]);
    c.n += X1[i] - X0[i] + 1; c.runs.push(i);
  }
  const out = [];
  for (const c of M.values()) {
    const e = Math.max(c.x1 - c.x0, c.y1 - c.y0); if (e < minExt) continue;
    c.pts = []; for (const i of c.runs) c.pts.push([X0[i], Y[i]], [X1[i], Y[i]]); c.ext = e; delete c.runs; out.push(c);
  }
  return out;
}
function hull(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const s = []; for (const v of q) { while (s.length > 1 && cr(s[s.length - 2], s[s.length - 1], v) <= 0) s.pop(); s.push(v); } s.pop(); return s; };
  return half(p).concat(half(p.slice().reverse()));                    // y asagi eksende saat yonu
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function simplify(H, eps) {                                            // kapali cokgende Douglas-Peucker
  let a = 0, b = 0, best = -1; for (let i = 0; i < H.length; i++) { const d = dist(H[0], H[i]); if (d > best) { best = d; a = i; } }
  best = -1; for (let i = 0; i < H.length; i++) { const d = dist(H[a], H[i]); if (d > best) { best = d; b = i; } }
  const rot = H.slice(a).concat(H.slice(0, a)); const e = (b - a + H.length) % H.length;
  const dp = q => { if (q.length < 3) return q.slice(0, -1); const s = q[0], t = q[q.length - 1], L = dist(s, t) || 1; let m = -1, k = 0; for (let i = 1; i < q.length - 1; i++) { const d = Math.abs((t[0] - s[0]) * (q[i][1] - s[1]) - (t[1] - s[1]) * (q[i][0] - s[0])) / L; if (d > m) { m = d; k = i; } } return m > eps ? dp(q.slice(0, k + 1)).concat(dp(q.slice(k))) : [s]; };
  return dp(rot.slice(0, e + 1)).concat(dp(rot.slice(e).concat([rot[0]])));
}
function cross(a, b, c, d) { const x = b[0] - a[0], y = b[1] - a[1], u = d[0] - c[0], v = d[1] - c[1], D = x * v - y * u; if (Math.abs(D) < 1e-9) return null; const t = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / D; return [a[0] + t * x, a[1] + t * y]; }

/* homografi: en kucuk kareler, h33 = 1 (model koordinatlari olceklenir) */
function homography(src, dst) {
  const A = Array.from({ length: 8 }, () => new Float64Array(9)), s = 1 / 20;
  let mx = 0, my = 0; for (const p of dst) { mx += p[0]; my += p[1]; } mx /= dst.length; my /= dst.length;
  let q = 0; for (const p of dst) q += dist(p, [mx, my]); q = dst.length / (q || 1);
  const add = (r, t) => { for (let i = 0; i < 8; i++) if (r[i]) { for (let j = 0; j < 8; j++) A[i][j] += r[i] * r[j]; A[i][8] += r[i] * t; } };
  for (let i = 0; i < src.length; i++) { const X = src[i][0] * s, Y = src[i][1] * s, u = (dst[i][0] - mx) * q, v = (dst[i][1] - my) * q; add([X, Y, 1, 0, 0, 0, -u * X, -u * Y], u); add([0, 0, 0, X, Y, 1, -v * X, -v * Y], v); }
  for (let i = 0; i < 8; i++) { let p = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; if (Math.abs(A[p][i]) < 1e-12) return null; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < 8; r++) if (r !== i) { const f = A[r][i] / A[i][i]; if (f) for (let c = i; c < 9; c++) A[r][c] -= f * A[i][c]; } }
  const h = A.map((r, i) => r[8] / r[i]);
  const m = [h[0] / q + mx * h[6], h[1] / q + mx * h[7], h[2] / q + mx, h[3] / q + my * h[6], h[4] / q + my * h[7], h[5] / q + my, h[6], h[7], 1];
  for (const i of [0, 1, 3, 4, 6, 7]) m[i] *= s;
  return m;
}
const ap = (H, x, y) => { const w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };
function solve3(H, p) {                                                 // goruntu -> model
  const [a, b, c, d, e, f, g, h, i] = H, A = a - p[0] * g, B = b - p[0] * h, C = p[0] * i - c, D = d - p[1] * g, E = e - p[1] * h, F = p[1] * i - f, q = A * E - B * D; return [(C * E - B * F) / q, (A * F - C * D) / q];
}
function px(I, p) {
  const x = p[0], y = p[1]; if (!(x >= 0 && y >= 0 && x < I.w - 1 && y < I.h - 1)) return -1;
  const a = x | 0, b = y | 0, u = x - a, v = y - b, o = b * I.w + a, g = I.g; return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + I.w] * (1 - u) + g[o + I.w + 1] * u) * v;
}

const a0 = TS / 2, MODEL = [[-a0, N], [W + a0, N], [W + a0, -1], [-a0, -a0]];
/* U yapisi yerinde mi: taban, sinirlar, yardimci cizgi koyu; aralari acik. 0..1 */
function structure(I, H, y0) {
  const D = [], L = [];
  for (let j = 0; j <= K; j += 2) D.push(px(I, ap(H, j + 1, y0)));
  for (const y of [1, 2, 3, 3.6]) D.push(px(I, ap(H, 0, y0 + y)), px(I, ap(H, W, y0 + y)));
  const aux = px(I, ap(H, W, y0 - 0.65)), no = px(I, ap(H, 0, y0 - 0.9));
  for (let j = 0; j < K - 1; j += 2) L.push(px(I, ap(H, j + 2, y0 + 1.6)), px(I, ap(H, j + 2, y0 - 1.6)));
  L.push(px(I, ap(H, 0.75, y0 + 2.5)), px(I, ap(H, W - 0.75, y0 + 2.5)), px(I, ap(H, W + 0.95, y0 + 1)), px(I, ap(H, -0.95, y0 + 1)));
  if (D.some(v => v < 0) || L.some(v => v < 0) || aux < 0 || no < 0) return 0;
  const s = v => v.slice().sort((x, y) => x - y)[v.length >> 1], d = s(D), l = s(L); if (l - d < 14) return 0;
  const t = (d + l) / 2; let ok = 0; for (const v of D) ok += v < t; for (const v of L) ok += v > t;
  return (aux < t && no > t) ? ok / (D.length + L.length) : 0;
}
/* dort kose disbukey ve boy/en orani makul mu (tl, tr, br, bl) */
function sane(q) {
  for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return false; }
  const t = dist(q[0], q[1]), b = dist(q[2], q[3]), l = dist(q[0], q[3]), r = dist(q[1], q[2]), k = (l + r) / (t + b);
  return t / b < 2 && b / t < 2 && l / r < 2 && r / l < 2.2 && k > 0.09 && k < 0.75;
}
/* bir bilesenden U: zarfin en uzun kenari ust acik kenar adayidir */
function fitU(I, c) {
  const H0 = hull(c.pts); if (H0.length < 4) return null;
  let per = 0; for (let i = 0; i < H0.length; i++) per += dist(H0[i], H0[(i + 1) % H0.length]);
  if (per < 150) return null;
  let best = null;
  for (const e of [0.006, 0.010, 0.0035]) {
    const Q = simplify(H0, Math.max(1.1, per * e)), n = Q.length; if (n < 4) continue;
    const E = []; for (let i = 0; i < n; i++) E.push({ a: Q[i], b: Q[(i + 1) % n], l: dist(Q[i], Q[(i + 1) % n]) });
    const G = E.filter(v => v.l > per * 0.035), m = G.length; if (m < 4) continue;
    const ord = G.map((v, i) => i).sort((x, y) => G[y].l - G[x].l).slice(0, 3);
    for (const i of ord) {
      const T = G[i], R = G[(i + 1) % m], Lf = G[(i + m - 1) % m], B1 = G[(i + 2) % m], B0 = G[(i + m - 2) % m];
      const tl = cross(Lf.a, Lf.b, T.a, T.b), tr = cross(T.a, T.b, R.a, R.b), br = cross(R.a, R.b, B1.a, B1.b), bl = cross(B0.a, B0.b, Lf.a, Lf.b);
      if (!tl || !tr || !br || !bl) continue;
      const q = [tl, tr, br, bl], H = homography(MODEL, q); if (!H) continue;
      if (!sane(q)) continue; const s = structure(I, H, 0); if (!best || s > best.s) best = { s, H, q };
      if (s > 0.97) return best;
    }
  }
  return best && best.s > 0.8 ? best : null;
}
/* kenarlardan ince ayar: modeldeki cizgi kenarlarini goruntude ara, homografiyi yeniden kestir */
function refine(I, H, ys) {
  const S = [], D = [];
  const edge = (x, y, dx, dy) => {                                      // (dx,dy): koyudan aciga yon, |.|=1 model birimi
    const R = 0.42, n = 14; let pv = null, bg = 0, bt = 0; const V = [];
    for (let i = 0; i <= n; i++) { const t = -R + 2 * R * i / n, v = px(I, ap(H, x + dx * t, y + dy * t)); if (v < 0) return; V.push(v); }
    const lo = Math.min(V[0], V[1], V[2]), hi = Math.max(V[n], V[n - 1], V[n - 2]); if (hi - lo < 14) return; const th = (lo + hi) / 2;
    for (let i = 0; i < n; i++) if (V[i] < th && V[i + 1] >= th) { const t = -R + 2 * R * (i + (th - V[i]) / (V[i + 1] - V[i])) / n; return t; }
  };
  const pairs = [];
  for (const y0 of ys) {
    // yatay konum: sinir cizgilerinin iki kenarinin ortasi; dusey konum: tabanin iki kenarinin ortasi
    for (const x of [0, W]) for (const y of [1, 2, 3]) { const p = edge(x + a0, y0 + y, 1, 0), q = edge(x - a0, y0 + y, -1, 0); if (p !== undefined && q !== undefined) pairs.push([[x + (p - q) / 2, y0 + y], [x, y0 + y], 0]); }
    for (let j = 0; j <= K; j++) { const x = j + 1, p = edge(x, y0 + a0, 0, 1), q = edge(x, y0 - a0, 0, -1); if (p !== undefined && q !== undefined) pairs.push([[x, y0 + (p - q) / 2], [x, y0], 1]); }
  }
  // model duzleminde duzeltme: once kayma alanini dusuk dereceli kestir, sonra homografiye cevir
  const fit = ax => { const P = pairs.filter(p => p[2] === ax); if (P.length < 4) return null; const f = (x, y) => [1, x / 18, y / 18, x * y / 324], A = Array.from({ length: 4 }, () => new Float64Array(5));
    for (const [a, b] of P) { const r = f(b[0], b[1]), t = a[ax] - b[ax]; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) A[i][j] += r[i] * r[j]; A[i][4] += r[i] * t; } }
    for (let i = 0; i < 4; i++) A[i][i] += 0.02 * (i ? 1 : 0) + 1e-6;
    for (let i = 0; i < 4; i++) for (let r = 0; r < 4; r++) if (r !== i) { const k = A[r][i] / A[i][i]; for (let c = i; c < 5; c++) A[r][c] -= k * A[i][c]; }
    const w = A.map((r, i) => r[4] / r[i]); return (x, y) => { const r = f(x, y); return r[0] * w[0] + r[1] * w[1] + r[2] * w[2] + r[3] * w[3]; }; };
  const fx = fit(0), fy = fit(1); if (!fx || !fy) return H;
  for (const y0 of ys) for (const x of [0, W / 2, W]) for (const y of [-3, 0, 3]) { S.push([x, y0 + y]); D.push(ap(H, x + fx(x, y0 + y), y0 + y + fy(x, y0 + y))); }
  return homography(S, D) || H;
}
/* Cizgi boylarini olc. Her cizgi boyunca "yan bosluklara gore koyuluk" profili alinir; bulaniklikta komsu
   cizgiler birbirine karistigindan profil = A*cizgi + B*(sol+sag komsu) diye modellenir, A ve B goruntuden kestirilir. */
const ST = 6, Y0 = 0.6, NP = Math.round((4.4 - Y0) * ST);
const STEP = M_OF.map(m => { const v = new Float64Array(2 * NP); for (let s = 0; s < 2; s++) for (let i = 0; i < NP; i++) { const y = Y0 + (i + 0.5) / ST, L = (s ? -m : m); v[s * NP + i] = L < 0 ? 0 : 1 / (1 + Math.exp((y - L) / 0.09)); } return v; });
function profiles(I, H, y0) {
  const P = []; let dk = 0; const ds = [];
  for (let j = 0; j <= K; j++) ds.push(px(I, ap(H, j + 1, y0)));
  if (ds.some(v => v < 0)) return null;
  for (let j = 0; j < K; j++) {
    const x = lineX(j), c = new Float64Array(2 * NP); dk = (ds[j] + ds[j + 1]) / 2; let wm = 0;
    for (let s = 0; s < 2; s++) for (let i = 0; i < NP; i++) {
      const y = y0 + (s ? -1 : 1) * (Y0 + (i + 0.5) / ST), v = (px(I, ap(H, x - 0.09, y)) + px(I, ap(H, x + 0.09, y))) / 2, l = px(I, ap(H, x - 0.5, y)), r = px(I, ap(H, x + 0.5, y));
      if (v < 0 || l < 0 || r < 0) return null;
      const w = (l + r) / 2; wm += w; c[s * NP + i] = w - v;
    }
    const sc = Math.max(12, wm / (2 * NP) - dk); for (let i = 0; i < 2 * NP; i++) c[i] /= sc;
    P.push(c);
  }
  return P;
}
function measure(rows) {                                               // rows: satir basina profil -> basamak ve guven
  const D = rows.map(P => P.map(c => { let up = 0, dn = 0; for (let i = 0; i < NP; i++) { up += Math.max(0, c[i]); dn += Math.max(0, c[NP + i]); } const pk = Math.max(0.15, ...[c, c.subarray(NP)].map(q => (q[0] + q[1]) / 2)); const s = c[0] + c[1] + up * 0.3 >= c[NP] + c[NP + 1] + dn * 0.3; return digitOf((s ? 1 : -1) * Math.max(1, Math.min(4, Math.round(Y0 + (s ? up : dn) / pk / ST)))); }));
  const Z = new Float64Array(2 * NP), C = rows.map(() => new Array(K).fill(0)); let A = 1, B = 0;
  for (let it = 0; it < 4; it++) {
    let aa = 1e-6, ab = 0, bb = 1e-2, ay = 0, by = 0;
    rows.forEach((P, r) => P.forEach((c, j) => { const s = STEP[D[r][j]], l = j ? STEP[D[r][j - 1]] : Z, q = j < K - 1 ? STEP[D[r][j + 1]] : Z; for (let i = 0; i < 2 * NP; i++) { const n = l[i] + q[i]; aa += s[i] * s[i]; ab += s[i] * n; bb += n * n; ay += s[i] * c[i]; by += n * c[i]; } }));
    const det = aa * bb - ab * ab; A = Math.max(0.08, (ay * bb - by * ab) / det); B = Math.max(-0.6 * A, Math.min(0.1 * A, (by * aa - ay * ab) / det));
    let ch = 0;
    rows.forEach((P, r) => P.forEach((c, j) => {
      const l = j ? STEP[D[r][j - 1]] : Z, q = j < K - 1 ? STEP[D[r][j + 1]] : Z; let e1 = 1e9, e2 = 1e9, k = 0;
      for (let d = 0; d < 8; d++) { const s = STEP[d]; let e = 0; for (let i = 0; i < 2 * NP; i++) { const t = c[i] - A * s[i] - B * (l[i] + q[i]); e += t * t; } if (e < e1) { e2 = e1; e1 = e; k = d; } else if (e < e2) e2 = e; }
      if (D[r][j] !== k) { D[r][j] = k; ch++; } C[r][j] = (e2 - e1) / (A * A * ST);
    }));
    if (!ch && it) break;
  }
  return { D, C, A };
}
function tryRows(I, Hs, ys) {
  const r = ys.length; if (r < 2 || r > MAXR) return null;
  const P = ys.map((y, i) => profiles(I, Hs[i], y)); const miss = P.map(p => !p); if (miss.filter(Boolean).length) return null;
  const M = measure(P), cw = [], conf = [], np = PAR[r]; if (M.A < 0.1) return null;
  for (let i = 0; i < r; i++) for (let s = 0; s < SYM; s++) { cw.push(((M.D[i][2 * s] << 3) | M.D[i][2 * s + 1]) ^ mask(i * SYM + s, r)); conf.push(Math.min(M.C[i][2 * s], M.C[i][2 * s + 1])); }
  const ord = conf.map((c, i) => i).sort((a, b) => conf[a] - conf[b]), weak = conf.filter(c => c < 0.45).length;
  if (weak > r * SYM * 0.6) return null;
  for (const cnt of new Set([0, Math.min(weak, np >> 1), Math.min(weak, np - 3)])) {
    const d = rsDecode(cw, np, ord.slice(0, cnt)); if (!d) continue;
    const t = unpack(d.data); if (t) return { text: t, rows: r, fixed: d.fixed, symbols: cw.length };
  }
  return null;
}
/* gri goruntu -> { text, corners, rows, fixed } | null */
function decodeGray(g, w, h, dbg) {
  const I = { g, w, h }, S = Math.min(w, h);
  for (const [rad, bias] of [[Math.round(S / 14), 0.12], [Math.round(S / 34), 0.08], [Math.round(S / 6), 0.18]]) {
    const cs = components(binarize(g, w, h, rad, bias), w, h, 60).filter(c => c.n < 0.65 * (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1)).sort((a, b) => b.ext - a.ext).slice(0, 40);
    const U = []; for (const c of cs) { const f = fitU(I, c); if (f) U.push(f); }
    if (dbg) dbg.push({ rad, comps: cs.length, us: U.length });
    const used = new Set();
    for (const seed of U.slice().sort((a, b) => b.s - a.s)) {
      if (used.has(seed)) continue;
      let set = [{ u: seed, k: 0 }];                                    // ayni kodun diger satirlari
      for (let pass = 0; pass < 2; pass++) {
        const src = [], dst = []; for (const t of set) MODEL.forEach((p, i) => { src.push([p[0], p[1] + t.k * PITCH]); dst.push(t.u.q[i]); });
        const H = homography(src, dst); if (!H) break; const nx = [];
        for (const u of U) { const a = solve3(H, u.q[0]), b = solve3(H, u.q[1]), k = Math.round((a[1] - N) / PITCH), tol = 0.6 + 0.35 * Math.abs(k); if (Math.abs(k) < MAXR && Math.abs(a[0] + a0) < tol && Math.abs(b[0] - W - a0) < tol && Math.abs(a[1] - N - k * PITCH) < tol * 1.5 && !nx.some(t => t.k === k)) nx.push({ u, k }); }
        if (nx.length) set = nx; set.H = H;
      }
      set.forEach(t => used.add(t.u));
      const ks = set.map(t => t.k), hi = Math.max(...ks), lo = Math.min(...ks), src = [], dst = [];
      for (const t of set) MODEL.forEach((p, i) => { src.push([p[0], p[1] + t.k * PITCH]); dst.push(t.u.q[i]); });
      let H = homography(src, dst); if (!H) continue;
      const seen = set.map(t => t.k * PITCH); H = refine(I, H, seen); H = refine(I, H, seen);
      for (const [a, b] of [[hi, lo], [hi + 1, lo], [hi, lo - 1]]) {
        const ys = []; for (let k = a; k >= b; k--) ys.push(k * PITCH);
        const own = () => ys.map(y => { const t = set.find(t => t.k * PITCH === y); if (!t) return H; const M = MODEL.map(p => [p[0], p[1] + y]); const h0 = homography(M, t.u.q); return h0 ? refine(I, h0, [y]) : H; });
        const r = tryRows(I, ys.map(() => H), ys) || (a === hi && b === lo ? tryRows(I, own(), ys) : null);
        if (r) { r.corners = [ap(H, -1, ys[0] + 4.6), ap(H, W + 1, ys[0] + 4.6), ap(H, W + 1, ys[ys.length - 1] - 4.6), ap(H, -1, ys[ys.length - 1] - 4.6)]; return r; }
      }
    }
  }
  return null;
}
function toGray(rgba, w, h) { const g = new Uint8Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8; return g; }

const api = { encode, layout, svg, draw, decodeGray, toGray, rsEncode, rsDecode, pack, unpack, MAXR, _dbg: { binarize, components, fitU, hull, simplify } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.UDili = api;
})(typeof self !== 'undefined' ? self : this);
