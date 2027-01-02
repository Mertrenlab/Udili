/**
 * 8. ADIM - Görüntüde U gövdesini bulma.
 *
 * Bir U ve üstündeki çubuklar tek parça koyu bölgedir. Bölgenin dışbükey zarfının uzun kenarlarından
 * biri U'nun açık üst kenarıdır. O kenardan dört dış köşe, köşelerden homografi bulunur. Çubuk
 * sayısı ve gövde tipi bilinmediğinden hepsi denenir, görüntüyle en iyi uyuşanlar aday kalır.
 */
import { CUBUK_SAYILARI, GOVDE, GOVDE_KALINLIGI, ORAN, YARIM_GOVDE, cubukX, uGenisligi } from './dil.js';
import { disbukeyZarf, homografiBul, kesisim, medyan, ornekle, sadelestir, tasi, uzaklik } from './goruntu.js';

const EN_AZ_KONTRAST = 14; // gri seviye
const EN_AZ_UYUM = 0.8;

/** U'nun dört dış köşesi: sol üst, sağ üst, sağ alt, sol alt (model koordinatı). */
export function disKoseler(cubukSayisi, govde) {
  const sag = uGenisligi(cubukSayisi) + YARIM_GOVDE;
  const ust = YARIM_GOVDE + ORAN;
  const alt = (cikintili) => -YARIM_GOVDE - (cikintili ? 1 : 0);
  return [
    [-YARIM_GOVDE, ust],
    [sag, ust],
    [sag, alt(govde & GOVDE.SAG)],
    [-YARIM_GOVDE, alt(govde & GOVDE.SOL)],
  ];
}

/** Dörtgen dışbükey ve makul bir perspektifte mi? Dönüş: boy/en oranı, değilse 0. */
function dortgenOrani(k) {
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [k[i], k[(i + 1) % 4], k[(i + 2) % 4]];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return 0;
  }
  const [ust, sag, alt, sol] = [0, 1, 2, 3].map((i) => uzaklik(k[i], k[(i + 1) % 4]));
  const benzer = (p, q, kat) => p / q < kat && q / p < kat;
  return benzer(ust, alt, 2) && benzer(sol, sag, 2) ? (sol + sag) / (ust + alt) : 0;
}

/**
 * Varsayılan (çubuk sayısı, gövde) görüntüyle ne kadar uyuşuyor? 0..1.
 * Koyu olması gereken yerlerle (ufuk, sınır çizgileri, çıkıntı, her çubuğun dibi) açık olması
 * gereken yerler (çubuk araları, U'nun dışı) örneklenir.
 */
function uyumOlc(goruntu, H, cubukSayisi, govde) {
  const bak = (x, y) => ornekle(goruntu, tasi(H, x, y));
  const sag = uGenisligi(cubukSayisi);
  const yakin = YARIM_GOVDE + 0.5; // ufkun hemen üstü / altı
  const koyu = [];
  const acik = [bak(-1, 1), bak(sag + 1, 1)];
  for (let j = 0; j <= cubukSayisi; j++) {
    const araX = j === 0 ? 0.75 : j === cubukSayisi ? sag - 0.75 : j + 1;
    koyu.push(bak(araX, 0));
    acik.push(bak(araX, yakin), bak(araX, -yakin));
  }
  for (const pay of [0.3, 0.6, 0.9]) koyu.push(bak(0, YARIM_GOVDE + ORAN * pay), bak(sag, YARIM_GOVDE + ORAN * pay));
  const solCikinti = bak(0, -yakin);
  const sagCikinti = bak(sag, -yakin);
  (govde & GOVDE.SOL ? koyu : acik).push(solCikinti);
  (govde & GOVDE.SAG ? koyu : acik).push(sagCikinti);
  if (koyu.some((v) => v < 0) || acik.filter((v) => v < 0).length > 2) return 0;

  const [koyuOrta, acikOrta] = [medyan(koyu), medyan(acik)];
  if (acikOrta - koyuOrta < EN_AZ_KONTRAST) return 0;
  const esik = (koyuOrta + acikOrta) / 2;
  if (solCikinti < esik !== !!(govde & GOVDE.SOL) || sagCikinti < esik !== !!(govde & GOVDE.SAG)) return 0;

  let tutan = koyu.filter((v) => v < esik).length + acik.filter((v) => v > esik).length;
  const cikintiAlti = [bak(0, -YARIM_GOVDE - 1.5), bak(sag, -YARIM_GOVDE - 1.5)];
  tutan += cikintiAlti.filter((v) => v > esik || v < 0).length;
  const inceEsik = (esik + acikOrta) / 2; // ince çubuk bulanıkta soluklaşır
  for (let j = 0; j < cubukSayisi; j++) {
    if (Math.min(bak(cubukX(j), yakin), bak(cubukX(j), -yakin)) < inceEsik) tutan++; // en az bir yöne uzanmalı
  }
  return tutan / (koyu.length + acik.length + cikintiAlti.length + cubukSayisi);
}

/**
 * Alt köşeyi görüntüden bulur: sınır çizgisinin ortasından aşağı yürür, koyudan açığa geçtiği yerde durur.
 * Sınırın hemen yanındaki çubuk uzunsa zarfın kenarları neredeyse paralel olur ve kesişim güvenilmezdir.
 */
function altKoseAra(goruntu, ust, digerUst, alt) {
  const SINIR_ORTASI = 0.019; // sınır çizgisinin yarı kalınlığı / U genişliği (yaklaşık)
  const ic = [(digerUst[0] - ust[0]) * SINIR_ORTASI, (digerUst[1] - ust[1]) * SINIR_ORTASI];
  const bak = (t, yan) =>
    ornekle(goruntu, [ust[0] + (alt[0] - ust[0]) * t + ic[0] * yan, ust[1] + (alt[1] - ust[1]) * t + ic[1] * yan]);
  const pay = [0.2, 0.35, 0.5, 0.65];
  const koyu = medyan(pay.map((t) => bak(t, 1)));
  const acik = medyan(pay.map((t) => bak(t, -2.5)));
  if (koyu < 0 || acik - koyu < EN_AZ_KONTRAST) return null;
  const adim = 0.5 / uzaklik(ust, alt);
  for (let t = 0.65; t < 1.4; t += adim) {
    if (bak(t, 1) > (koyu + acik) / 2) return [ust[0] + (alt[0] - ust[0]) * t, ust[1] + (alt[1] - ust[1]) * t];
  }
  return null;
}

/** Zarfın sadeleştirilmiş kenarlarından olası dörtgenleri üretir. */
function* olasiDortgenler(goruntu, zarf, cevre, hosgoru) {
  const kose = sadelestir(zarf, Math.max(1, cevre * hosgoru));
  const kenarlar = kose
    .map((a, i) => ({ a, b: kose[(i + 1) % kose.length] }))
    .filter(({ a, b }) => uzaklik(a, b) > cevre * 0.028);
  const n = kenarlar.length;
  if (n < 4) return;
  const kenar = (i) => kenarlar[(i + n) % n];
  const kes = (i, j) => kesisim(kenar(i).a, kenar(i).b, kenar(j).a, kenar(j).b);
  const uzundanKisaya = kenarlar
    .map((_, i) => i)
    .sort((i, j) => uzaklik(kenar(j).a, kenar(j).b) - uzaklik(kenar(i).a, kenar(i).b));
  for (const ust of uzundanKisaya.slice(0, 4)) {
    const dortgen = [kes(ust - 1, ust), kes(ust, ust + 1), kes(ust + 1, ust + 2), kes(ust - 2, ust - 1)];
    if (!dortgen.every(Boolean)) continue;
    yield dortgen;
    const [solUst, sagUst, sagAlt, solAlt] = dortgen;
    const aranan = [solUst, sagUst, altKoseAra(goruntu, sagUst, solUst, sagAlt), altKoseAra(goruntu, solUst, sagUst, solAlt)];
    const fark = aranan.every(Boolean) ? uzaklik(aranan[2], sagAlt) + uzaklik(aranan[3], solAlt) : 0;
    if (fark > 1.5) yield aranan;
  }
}

/**
 * Verilen köşe yerlerinde (tahmin) gerçekten bir U var mı? Küçük ya da bulanık kodda komşu satırların
 * çubukları birbirine değer, satır ayrı bölge olarak çıkmaz; o satırı buradan buluruz.
 */
export function yerindeU(goruntu, cubukSayisi, koseTahmini) {
  let eniyi = null;
  for (const govde of Object.values(GOVDE)) {
    const koseler = koseTahmini(disKoseler(cubukSayisi, govde));
    const H = homografiBul(disKoseler(cubukSayisi, govde), koseler);
    const uyum = H ? uyumOlc(goruntu, H, cubukSayisi, govde) : 0;
    if (uyum > EN_AZ_UYUM && uyum > (eniyi?.uyum ?? 0)) eniyi = { cubukSayisi, govde, koseler, uyum };
  }
  return eniyi;
}

/** Bir koyu bölge için U adayları: [{ cubukSayisi, govde, koseler, uyum }], iyiden kötüye. */
export function uAdaylari(goruntu, bolge) {
  const zarf = disbukeyZarf(bolge.noktalar);
  const cevre = zarf.reduce((t, p, i) => t + uzaklik(p, zarf[(i + 1) % zarf.length]), 0);
  if (zarf.length < 4 || cevre < 90) return [];
  const eniyi = new Map();
  for (const hosgoru of [0.006, 0.01, 0.0035]) {
    for (const koseler of olasiDortgenler(goruntu, zarf, cevre, hosgoru)) {
      const olculen = dortgenOrani(koseler);
      if (!olculen) continue;
      for (const cubukSayisi of CUBUK_SAYILARI) {
        const beklenen = (ORAN + GOVDE_KALINLIGI + 0.5) / (uGenisligi(cubukSayisi) + GOVDE_KALINLIGI);
        if (olculen / beklenen > 1.8 || beklenen / olculen > 1.8) continue;
        for (const govde of Object.values(GOVDE)) {
          const H = homografiBul(disKoseler(cubukSayisi, govde), koseler);
          const uyum = H ? uyumOlc(goruntu, H, cubukSayisi, govde) : 0;
          const anahtar = cubukSayisi + ',' + govde;
          if (uyum > EN_AZ_UYUM && uyum > (eniyi.get(anahtar)?.uyum ?? 0)) {
            eniyi.set(anahtar, { cubukSayisi, govde, koseler, uyum });
          }
        }
      }
    }
    if ([...eniyi.values()].some((a) => a.uyum > 0.97)) break;
  }
  return [...eniyi.values()].sort((a, b) => b.uyum - a.uyum).slice(0, 6);
}
