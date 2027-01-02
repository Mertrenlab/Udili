/**
 * 8. ADIM - Görüntüde U gövdesini bulma.
 *
 * Bir U ve üstündeki çubuklar tek parça koyu bölgedir. Bölgenin dışbükey zarfının uzun kenarlarından
 * biri U'nun açık üst kenarıdır; uçları iki üst köşeyi verir. Alt köşeleri çubuklar örtebilir, bu yüzden
 * sınır çizgileri görüntüde aşağı doğru izlenir ve bittikleri yer ölçülür. Dört köşeden homografi bulunur.
 * Çubuk sayısı ve gövde tipi bilinmediğinden hepsi denenir, görüntüyle en iyi uyuşanlar aday kalır.
 */
import { CUBUK_SAYILARI, GOVDE, GOVDE_KALINLIGI, GOVDE_TIPLERI, ORAN, YARIM_GOVDE, cubukX, uGenisligi } from './dil.js';
import { disbukeyZarf, homografiBul, kesisim, medyan, ornekle, sadelestir, tasi, uzaklik } from './goruntu.js';

const EN_AZ_KONTRAST = 14; // gri seviye
const EN_AZ_UYUM = 0.8;
const EN_KISA_KENAR = 0.03; // zarf kenarı / çevre; en geniş kodda sınır çizgisi bunun üstünde kalır
const EN_COK_EGIKLIK = 1.8; // perspektifte boy/en oranı en çok bu kadar değişebilir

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
 * Sınır çizgisini üst köşeden aşağı izler, koyudan açığa geçtiği yeri (alt köşeyi) döndürür.
 *   kose: üst köşe, asagi: çizginin yönü, ice: U'nun içine doğru yön (birim vektörler), birim: UnitL, piksel
 */
function altKose(goruntu, kose, asagi, ice, birim) {
  const bak = (boy, derinlik) =>
    ornekle(goruntu, [
      kose[0] + asagi[0] * boy + ice[0] * derinlik * birim,
      kose[1] + asagi[1] * boy + ice[1] * derinlik * birim,
    ]);
  const cizgi = (boy) => (bak(boy, YARIM_GOVDE - 0.12) + bak(boy, YARIM_GOVDE) + bak(boy, YARIM_GOVDE + 0.12)) / 3;
  const ornekler = [0.5, 1, 1.5, 2, 2.5].map((b) => b * birim);
  const koyu = medyan(ornekler.map(cizgi));
  const acik = medyan(ornekler.map((boy) => bak(boy, GOVDE_KALINLIGI + 0.4))); // sınırla ilk çubuğun arası
  if (koyu < 0 || acik - koyu < EN_AZ_KONTRAST) return null;
  for (let boy = 2.5 * birim; boy < 16 * birim; boy += 0.5) {
    const v = cizgi(boy);
    if (v < 0 || v > (koyu + acik) / 2) return [kose[0] + asagi[0] * boy, kose[1] + asagi[1] * boy];
  }
  return null;
}

/** Zarfın uzun kenarlarından olası üst kenarlar: iki üst köşe ve sınır çizgilerinin yönleri. */
function* olasiUstKenarlar(zarf, cevre, hosgoru) {
  const kose = sadelestir(zarf, Math.max(1, cevre * hosgoru));
  const kenarlar = kose
    .map((a, i) => ({ a, b: kose[(i + 1) % kose.length] }))
    .filter(({ a, b }) => uzaklik(a, b) > cevre * EN_KISA_KENAR);
  const n = kenarlar.length;
  if (n < 3) return;
  const boy = (i) => uzaklik(kenarlar[i].a, kenarlar[i].b);
  const yon = (a, b) => [(b[0] - a[0]) / uzaklik(a, b), (b[1] - a[1]) / uzaklik(a, b)];
  const uzundanKisaya = kenarlar.map((_, i) => i).sort((i, j) => boy(j) - boy(i));
  for (const i of uzundanKisaya.slice(0, 4)) {
    const [ust, sol, sag] = [kenarlar[i], kenarlar[(i + n - 1) % n], kenarlar[(i + 1) % n]];
    const solUst = kesisim(sol.a, sol.b, ust.a, ust.b);
    const sagUst = kesisim(ust.a, ust.b, sag.a, sag.b);
    if (solUst && sagUst)
      yield { solUst, sagUst, solAsagi: yon(sol.b, sol.a), sagAsagi: yon(sag.a, sag.b), ice: yon(solUst, sagUst) };
  }
}

/** Üst kenar ve varsayılan çubuk sayısından dört köşe; U'ya benzemiyorsa null. */
function dortKose(goruntu, { solUst, sagUst, solAsagi, sagAsagi, ice }, cubukSayisi) {
  const birim = uzaklik(solUst, sagUst) / (uGenisligi(cubukSayisi) + GOVDE_KALINLIGI);
  const solAlt = altKose(goruntu, solUst, solAsagi, ice, birim);
  const sagAlt = solAlt && altKose(goruntu, sagUst, sagAsagi, [-ice[0], -ice[1]], birim);
  if (!sagAlt) return null;
  const koseler = [solUst, sagUst, sagAlt, solAlt];
  const beklenen = (ORAN + GOVDE_KALINLIGI + 0.5) / (uGenisligi(cubukSayisi) + GOVDE_KALINLIGI);
  const egiklik = dortgenOrani(koseler) / beklenen;
  return egiklik > 1 / EN_COK_EGIKLIK && egiklik < EN_COK_EGIKLIK ? koseler : null;
}

/**
 * Verilen köşe yerlerinde (tahmin) gerçekten bir U var mı? Küçük ya da bulanık kodda komşu satırların
 * çubukları birbirine değer, satır ayrı bölge olarak çıkmaz; o satırı buradan buluruz.
 */
export function yerindeU(goruntu, cubukSayisi, koseTahmini) {
  let eniyi = null;
  for (const govde of GOVDE_TIPLERI) {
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
  if (zarf.length < 3 || cevre < 90) return [];
  const eniyi = new Map();
  for (const hosgoru of [0.006, 0.01, 0.0035]) {
    for (const ustKenar of olasiUstKenarlar(zarf, cevre, hosgoru)) {
      for (const cubukSayisi of CUBUK_SAYILARI) {
        const koseler = dortKose(goruntu, ustKenar, cubukSayisi);
        if (!koseler) continue;
        for (const govde of GOVDE_TIPLERI) {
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
