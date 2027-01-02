/**
 * 7. ADIM - Genel görüntü işleme araçları (U Dili'ne özgü hiçbir şey içermez).
 *
 * Görüntü: { veri: Uint8Array (gri), en, boy }.  Nokta: [x, y], y aşağı.
 */

/** RGBA pikselleri griye çevirir. */
export function griyeCevir(rgba, en, boy) {
  const gri = new Uint8Array(en * boy);
  for (let i = 0, j = 0; i < gri.length; i++, j += 4) gri[i] = (77 * rgba[j] + 150 * rgba[j + 1] + 29 * rgba[j + 2]) >> 8;
  return gri;
}

/** Çift doğrusal örnekleme; görüntünün dışı için -1. */
export function ornekle({ veri, en, boy }, [x, y]) {
  if (!(x >= 0 && y >= 0 && x < en - 1 && y < boy - 1)) return -1;
  const [x0, y0] = [x | 0, y | 0];
  const [sag, alt] = [x - x0, y - y0];
  const i = y0 * en + x0;
  const ust = veri[i] * (1 - sag) + veri[i + 1] * sag;
  const altSatir = veri[i + en] * (1 - sag) + veri[i + en + 1] * sag;
  return ust * (1 - alt) + altSatir * alt;
}

/** Uyarlamalı eşikleme: çevresinin ortalamasından belirgin koyu pikseller 1 olur (integral görüntüyle). */
export function esikle({ veri, en, boy }, yaricap, pay) {
  const w = en + 1;
  const toplam = new Uint32Array(w * (boy + 1));
  for (let y = 0; y < boy; y++) {
    let satir = 0;
    for (let x = 0; x < en; x++) {
      satir += veri[y * en + x];
      toplam[(y + 1) * w + x + 1] = toplam[y * w + x + 1] + satir;
    }
  }
  const koyu = new Uint8Array(en * boy);
  for (let y = 0; y < boy; y++) {
    const [y0, y1] = [Math.max(0, y - yaricap), Math.min(boy, y + yaricap + 1)];
    for (let x = 0; x < en; x++) {
      const x0 = Math.max(0, x - yaricap);
      const x1 = Math.min(en, x + yaricap + 1);
      const ortalama =
        (toplam[y1 * w + x1] - toplam[y0 * w + x1] - toplam[y1 * w + x0] + toplam[y0 * w + x0]) / ((x1 - x0) * (y1 - y0));
      if (veri[y * en + x] < ortalama * (1 - pay) - 2) koyu[y * en + x] = 1;
    }
  }
  return koyu;
}

/**
 * Birbirine bağlı koyu bölgeleri bulur. Her satırdaki koyu parçalar bir düğümdür; alt alta
 * değen parçalar birleştirilir (birleştir-bul). Dönüş: [{ noktalar, alan, en, boy }].
 */
export function bolgeleriBul(koyu, en, boy, enKucukBoy) {
  const bas = [];
  const son = [];
  const satirNo = [];
  const ata = [];
  const kok = (i) => {
    while (ata[i] !== i) i = ata[i] = ata[ata[i]];
    return i;
  };
  let oncekiSatir = 0;
  for (let y = 0; y < boy; y++) {
    const buSatir = bas.length;
    let aday = oncekiSatir;
    for (let x = 0; x < en;) {
      if (!koyu[y * en + x]) {
        x++;
        continue;
      }
      const x0 = x;
      while (x < en && koyu[y * en + x]) x++;
      const no = bas.length;
      bas.push(x0);
      son.push(x - 1);
      satirNo.push(y);
      ata.push(no);
      while (aday < buSatir && son[aday] < x0 - 1) aday++;
      for (let q = aday; q < buSatir && bas[q] <= x; q++) {
        const [a, b] = [kok(q), kok(no)];
        if (a !== b) ata[Math.max(a, b)] = Math.min(a, b);
      }
    }
    oncekiSatir = buSatir;
  }
  const bolgeler = new Map();
  for (let i = 0; i < bas.length; i++) {
    const k = kok(i);
    if (!bolgeler.has(k)) bolgeler.set(k, { noktalar: [], alan: 0, sol: en, sag: 0, ust: boy, alt: 0 });
    const b = bolgeler.get(k);
    b.noktalar.push([bas[i], satirNo[i]], [son[i], satirNo[i]]);
    b.alan += son[i] - bas[i] + 1;
    b.sol = Math.min(b.sol, bas[i]);
    b.sag = Math.max(b.sag, son[i]);
    b.ust = Math.min(b.ust, satirNo[i]);
    b.alt = Math.max(b.alt, satirNo[i]);
  }
  return [...bolgeler.values()]
    .map(({ noktalar, alan, sol, sag, ust, alt }) => ({ noktalar, alan, en: sag - sol + 1, boy: alt - ust + 1 }))
    .filter((b) => Math.max(b.en, b.boy) > enKucukBoy);
}

export const uzaklik = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Dışbükey zarf (Andrew'un monoton zincir yöntemi). */
export function disbukeyZarf(noktalar) {
  const sirali = noktalar.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const donus = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const yarim = (liste) => {
    const zincir = [];
    for (const n of liste) {
      while (zincir.length > 1 && donus(zincir.at(-2), zincir.at(-1), n) <= 0) zincir.pop();
      zincir.push(n);
    }
    return zincir.slice(0, -1);
  };
  return [...yarim(sirali), ...yarim(sirali.reverse())];
}

/** Kapalı çokgeni sadeleştirir (Douglas-Peucker). */
export function sadelestir(cokgen, hosgoru) {
  const enUzak = (p) => cokgen.reduce((eniyi, q, i) => (uzaklik(p, q) > uzaklik(p, cokgen[eniyi]) ? i : eniyi), 0);
  const a = enUzak(cokgen[0]);
  const b = enUzak(cokgen[a]);
  const dizi = [...cokgen.slice(a), ...cokgen.slice(0, a)];
  const orta = (b - a + cokgen.length) % cokgen.length;
  const indir = (parca) => {
    if (parca.length < 3) return parca.slice(0, -1);
    const [s, t] = [parca[0], parca.at(-1)];
    const boy = uzaklik(s, t) || 1;
    let enBuyuk = -1;
    let yer = 0;
    for (let i = 1; i < parca.length - 1; i++) {
      const d = Math.abs((t[0] - s[0]) * (parca[i][1] - s[1]) - (t[1] - s[1]) * (parca[i][0] - s[0])) / boy;
      if (d > enBuyuk) [enBuyuk, yer] = [d, i];
    }
    return enBuyuk > hosgoru ? [...indir(parca.slice(0, yer + 1)), ...indir(parca.slice(yer))] : [s];
  };
  return [...indir(dizi.slice(0, orta + 1)), ...indir([...dizi.slice(orta), dizi[0]])];
}

/** ab ve cd doğrularının kesişimi; paralelse null. */
export function kesisim(a, b, c, d) {
  const [x, y, u, v] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const payda = x * v - y * u;
  if (Math.abs(payda) < 1e-9) return null;
  const t = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / payda;
  return [a[0] + t * x, a[1] + t * y];
}

/** Doğrusal denklem takımı: n x (n+1) genişletilmiş matris, Gauss-Jordan, kısmi pivot. */
export function denklemCoz(M) {
  const n = M.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    if (Math.abs(M[p][i]) < 1e-12) return null;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const kat = M[r][i] / M[i][i];
      if (kat) for (let c = i; c <= n; c++) M[r][c] -= kat * M[i][c];
    }
  }
  return M.map((satir, i) => satir[n] / satir[i]);
}

/** En küçük kareler: satirlar * w = hedefler. tutucu: kararlılık için köşegene eklenen küçük sayılar. */
export function enKucukKareler(satirlar, hedefler, tutucu = []) {
  const n = satirlar[0].length;
  const M = Array.from({ length: n }, () => new Float64Array(n + 1));
  satirlar.forEach((s, k) => {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) M[i][j] += s[i] * s[j];
      M[i][n] += s[i] * hedefler[k];
    }
  });
  for (let i = 0; i < n; i++) M[i][i] += tutucu[i] ?? 0;
  return denklemCoz(M);
}

/**
 * Homografi: düzlemdeki noktaları (model) görüntüye taşıyan 3x3 dönüşüm. Perspektifi bu düzeltir.
 * Sayısal kararlılık için görüntü noktaları ortalanıp ölçeklenir.
 */
export function homografiBul(model, goruntu) {
  const n = goruntu.length;
  const mx = goruntu.reduce((t, p) => t + p[0], 0) / n;
  const my = goruntu.reduce((t, p) => t + p[1], 0) / n;
  const olcek = n / (goruntu.reduce((t, p) => t + uzaklik(p, [mx, my]), 0) || 1);
  const MODEL_OLCEGI = 1 / 20;
  const satirlar = [];
  const hedefler = [];
  model.forEach(([X, Y], i) => {
    const [x, y] = [X * MODEL_OLCEGI, Y * MODEL_OLCEGI];
    const [u, v] = [(goruntu[i][0] - mx) * olcek, (goruntu[i][1] - my) * olcek];
    satirlar.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]);
    hedefler.push(u, v);
  });
  const h = enKucukKareler(satirlar, hedefler);
  if (!h) return null;
  const k = MODEL_OLCEGI;
  return [
    k * (h[0] / olcek + mx * h[6]),
    k * (h[1] / olcek + mx * h[7]),
    h[2] / olcek + mx,
    k * (h[3] / olcek + my * h[6]),
    k * (h[4] / olcek + my * h[7]),
    h[5] / olcek + my,
    k * h[6],
    k * h[7],
    1,
  ];
}

/** Modeldeki (x, y) noktasının görüntüdeki yeri. */
export function tasi(H, x, y) {
  const w = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}

/** Görüntüdeki noktanın modeldeki yeri (tasi'nin tersi). */
export function geriTasi(H, [px, py]) {
  const [a, b, c] = [H[0] - px * H[6], H[1] - px * H[7], px * H[8] - H[2]];
  const [d, e, f] = [H[3] - py * H[6], H[4] - py * H[7], py * H[8] - H[5]];
  const payda = a * e - b * d;
  return [(c * e - b * f) / payda, (a * f - c * d) / payda];
}

export function medyan(sayilar) {
  return sayilar.slice().sort((a, b) => a - b)[sayilar.length >> 1];
}
