/**
 * 4. ADIM - Reed-Solomon hata düzeltme.
 *
 * n çubukluk bir blokta p yedek çubuk varsa: 2 x (yeri bilinmeyen hata) + (yeri bilinen silinti) <= p
 * olduğu sürece veri geri kazanılır. Biz p'nin 3'ünü düzeltmeye harcamayız (SAGLAMA); bunlar rastgele
 * bir görüntünün geçerli kod sanılmasını önler (olasılık yaklaşık 1/49^3).
 */
import { GF49 } from './cisim.js';

export const SAGLAMA = 3;

/** Polinomun x'teki değeri; katsayilar[i], x^i'nin katsayısıdır. */
function degerlendir(katsayilar, x) {
  let y = 0;
  for (let i = katsayilar.length - 1; i >= 0; i--) y = GF49.topla(GF49.carp(y, x), katsayilar[i]);
  return y;
}

/** Veriden yedek çubukları hesaplar: veri(x) * x^p, üreteç polinomuna bölünür, kalan alınır. */
export function yedekHesapla(veri, yedekSayisi) {
  let uretec = [1]; // yüksek dereceden düşüğe; kökleri alfa^0 .. alfa^(p-1)
  for (let i = 0; i < yedekSayisi; i++) {
    const kok = GF49.eksi(GF49.alfaUssu(i));
    const yeni = [...uretec, 0];
    uretec.forEach((k, j) => (yeni[j + 1] = GF49.topla(yeni[j + 1], GF49.carp(k, kok))));
    uretec = yeni;
  }
  const kalan = [...veri, ...new Array(yedekSayisi).fill(0)];
  for (let i = 0; i < veri.length; i++) {
    const kat = kalan[i];
    for (let j = 0; j <= yedekSayisi; j++) kalan[i + j] = GF49.cikar(kalan[i + j], GF49.carp(uretec[j], kat));
  }
  return kalan.slice(veri.length).map(GF49.eksi);
}

/**
 * Bir bloğu tamamlar: veri + denge çubuğu + yedekler.
 * Boyu (0, 0) olan çubuk çizilemez. Bu yüzden yedeklerin hiçbirini 0 yapmayan EN KÜÇÜK denge değeri seçilir.
 * Her yedek en çok bir denge değerini yasaklar, uygun bir değer her zaman vardır.
 * Okuyucu aynı hesabı yapıp karşılaştırır: kurala uymayan blok bizim kodumuz değildir.
 */
export function blokTamamla(veri, yedekSayisi) {
  for (let denge = 1; denge < GF49.boyut; denge++) {
    const yedek = yedekHesapla([...veri, denge], yedekSayisi);
    if (yedek.every((y) => y !== 0)) return [...veri, denge, ...yedek];
  }
  throw new Error('Denge çubuğu bulunamadı');
}

function sendromlar(blok, yedekSayisi) {
  const tersSira = [...blok].reverse();
  return Array.from({ length: yedekSayisi }, (_, i) => degerlendir(tersSira, GF49.alfaUssu(i)));
}

/** Berlekamp-Massey: sendromlardan hata yeri polinomunu bulur. Silintilerin yeri baştan bilinir. */
function hataYeriPolinomu(S, silintiYerleri, n) {
  const { topla, cikar, carp, eksi, tersi, alfaUssu } = GF49;
  let silinti = [1];
  for (const yer of silintiYerleri) {
    const X = eksi(alfaUssu(n - 1 - yer));
    const yeni = [...silinti, 0];
    silinti.forEach((k, i) => (yeni[i + 1] = topla(yeni[i + 1], carp(k, X))));
    silinti = yeni;
  }
  let lambda = silinti;
  let onceki = silinti;
  let derece = silintiYerleri.length;
  for (let r = silintiYerleri.length; r < S.length; r++) {
    let fark = 0;
    for (let i = 0; i < lambda.length && i <= r; i++) fark = topla(fark, carp(lambda[i], S[r - i]));
    onceki = [0, ...onceki];
    if (!fark) continue;
    const yeni = lambda.slice();
    while (yeni.length < onceki.length) yeni.push(0);
    onceki.forEach((k, i) => (yeni[i] = cikar(yeni[i], carp(fark, k))));
    if (2 * derece <= r + silintiYerleri.length) {
      onceki = lambda.map((k) => carp(k, tersi(fark)));
      derece = r + 1 + silintiYerleri.length - derece;
    }
    lambda = yeni;
  }
  while (lambda.length > 1 && !lambda.at(-1)) lambda.pop();
  return lambda;
}

/**
 * Bloğu düzeltir. silintiler: okuyucunun "emin değilim" dediği çubukların sıraları.
 * Dönüş: { blok, duzeltilen } ya da düzeltilemiyorsa null.
 */
export function duzelt(okunan, yedekSayisi, silintiler = []) {
  const { topla, carp, tersi, alfaUssu } = GF49;
  const n = okunan.length;
  const butce = yedekSayisi - SAGLAMA;
  if (silintiler.length > butce) return null;

  const S = sendromlar(okunan, yedekSayisi);
  if (S.every((s) => s === 0)) return { blok: okunan.slice(), duzeltilen: 0 };

  const lambda = hataYeriPolinomu(S, silintiler, n);
  const toplamHata = lambda.length - 1;
  const bilinmeyen = toplamHata - silintiler.length;
  if (bilinmeyen < 0 || 2 * bilinmeyen + silintiler.length > butce) return null;

  // Chien araması: lambda'nın kökleri hatalı çubukların yerini verir
  const yerler = [];
  for (let i = 0; i < n; i++) if (degerlendir(lambda, alfaUssu(-(n - 1 - i))) === 0) yerler.push(i);
  if (yerler.length !== toplamHata) return null;

  // Forney: hatanın büyüklüğü
  const omega = S.map((_, i) => {
    let t = 0;
    for (let j = 0; j < lambda.length && j <= i; j++) t = topla(t, carp(lambda[j], S[i - j]));
    return t;
  });
  const turev = lambda.slice(1).map((k, i) => {
    let t = 0;
    for (let tekrar = 0; tekrar < (i + 1) % GF49.karakteristik; tekrar++) t = topla(t, k);
    return t;
  });
  const blok = okunan.slice();
  for (const yer of yerler) {
    const X = alfaUssu(n - 1 - yer);
    const payda = degerlendir(turev, tersi(X));
    if (!payda) return null;
    blok[yer] = topla(blok[yer], carp(X, carp(degerlendir(omega, tersi(X)), tersi(payda))));
  }
  if (sendromlar(blok, yedekSayisi).some((s) => s !== 0)) return null;
  return { blok, duzeltilen: yerler.length };
}
