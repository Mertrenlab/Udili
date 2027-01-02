/**
 * 11. ADIM - Çözücü: gri görüntü -> metin.
 *
 *   eşikle -> koyu bölgeler -> U adayları -> alt alta U'ları grupla -> ince ayar
 *   -> çubuk boylarını ölç -> Reed-Solomon ile düzelt -> metne çevir
 */
import { EN_COK_SATIR, GOVDE, ORAN, SATIR_ARALIGI, SATIR_BOSLUGU, YARIM_GOVDE, cubukKodu, cubukX, uGenisligi } from './dil.js';
import { cubuklariMetneCevir } from './alfabe.js';
import { boylariOlc, profilleriCikar } from './cubukOlcer.js';
import { bolgeleriBul, esikle, geriTasi, homografiBul, ornekle, tasi } from './goruntu.js';
import { inceAyar } from './inceAyar.js';
import { etiketBoyutu, planYap } from './plan.js';
import { SAGLAMA, blokTamamla, duzelt } from './reedSolomon.js';
import { disKoseler, uAdaylari, yerindeU } from './uBulucu.js';

/** Eşikleme ayarları: [görüntünün kısa kenarı / yarıçap, pay]. Sırayla denenir. */
const ESIKLER = [
  [14, 0.12],
  [34, 0.08],
  [6, 0.18],
];
const EN_COK_BOLGE = 100;
const ZAYIF_GUVEN = 0.4;
const SAGLAM_GUVEN = 0.6;

/** Ölçülen çubukları bloklara ayırıp düzeltir ve metne çevirir. */
function cubuklariCoz(boylar, guven, plan) {
  const kodlar = boylar.flat().map(([yukari, asagi]) => cubukKodu(yukari, asagi));
  const guvenler = guven.flat();
  const metinKodlari = new Array(plan.kapasite);
  let duzeltilen = 0;
  for (let b = 0; b < plan.blokSayisi; b++) {
    const blok = kodlar.filter((_, i) => i % plan.blokSayisi === b);
    const blokGuveni = guvenler.filter((_, i) => i % plan.blokSayisi === b);
    const zayiflar = blok
      .map((_, i) => i)
      .filter((i) => blokGuveni[i] < ZAYIF_GUVEN)
      .sort((i, j) => blokGuveni[i] - blokGuveni[j]);
    const butce = plan.yedekSayisi - SAGLAMA;
    let sonuc = null;
    for (const adet of new Set([0, Math.min(zayiflar.length, butce >> 1), Math.min(zayiflar.length, butce)])) {
      sonuc = duzelt(blok, plan.yedekSayisi, zayiflar.slice(0, adet));
      if (sonuc) break;
    }
    if (!sonuc || sonuc.blok.includes(0)) return null; // (0, 0) çubuğu olamaz
    const veri = sonuc.blok.slice(0, plan.veriSayisi);
    if (blokTamamla(veri, plan.yedekSayisi).some((kod, i) => kod !== sonuc.blok[i])) return null; // denge kuralı
    duzeltilen += sonuc.duzeltilen;
    for (let i = 0; i < plan.veriSayisi; i++) metinKodlari[i * plan.blokSayisi + b] = sonuc.blok[i];
  }
  const metin = cubuklariMetneCevir(metinKodlari);
  return metin && { metin, duzeltilen };
}

/** Aynı koda ait U'ları toplar: bir U'nun homografisi diğerlerinin nerede olması gerektiğini söyler. */
function satirlariGrupla(ilk, adaylar) {
  const { cubukSayisi } = ilk;
  const solUst = [-YARIM_GOVDE, YARIM_GOVDE + ORAN];
  const sagUstX = uGenisligi(cubukSayisi) + YARIM_GOVDE;
  let grup = [{ aday: ilk, sira: 0 }]; // sira: ilk'e göre kaç satır yukarıda
  for (let tur = 0; tur < 2; tur++) {
    const H = ortakHomografi(grup);
    if (!H) break;
    const yeni = [];
    for (const aday of adaylar) {
      const [a, b] = [geriTasi(H, aday.koseler[0]), geriTasi(H, aday.koseler[1])];
      const sira = Math.round((a[1] - solUst[1]) / SATIR_ARALIGI);
      const hosgoru = 0.7 + 0.35 * Math.abs(sira);
      const yerinde =
        Math.abs(sira) < EN_COK_SATIR &&
        Math.abs(a[0] - solUst[0]) < hosgoru &&
        Math.abs(b[0] - sagUstX) < hosgoru &&
        Math.abs(a[1] - solUst[1] - sira * SATIR_ARALIGI) < 1.5 * hosgoru;
      if (yerinde && !yeni.some((g) => g.sira === sira)) yeni.push({ aday, sira });
    }
    if (yeni.length) grup = yeni;
  }
  return grup.sort((p, q) => q.sira - p.sira);
}

function ortakHomografi(grup) {
  const model = [];
  const goruntu = [];
  for (const { aday, sira } of grup) {
    const kayma = sira * SATIR_ARALIGI;
    disKoseler(aday.cubukSayisi, aday.govde).forEach(([x, y], i) => {
      model.push([x, y + kayma]);
      goruntu.push(aday.koseler[i]);
    });
  }
  return homografiBul(model, goruntu);
}

/** Gövde tipi "devamı var" diyorsa eksik satırları yukarıda, aşağıda ve arada arar. */
function eksikSatirlariBul(goruntu, grup) {
  const { cubukSayisi } = grup[0].aday;
  const hizala = (parca) => {
    const H = ortakHomografi(parca);
    return (
      H &&
      inceAyar(
        goruntu,
        H,
        cubukSayisi,
        parca.map((g) => ({ y: g.sira * SATIR_ARALIGI, govde: g.aday.govde })),
      )
    );
  };
  const ara = (sira) => {
    const yakin = grup.reduce((a, b) => (Math.abs(b.sira - sira) < Math.abs(a.sira - sira) ? b : a));
    let eniyi = null;
    for (const H of [hizala(grup), grup.length > 1 && hizala([yakin])]) {
      for (const kayma of H ? [0, -0.5, 0.5, -1, 1] : []) {
        const aday = yerindeU(goruntu, cubukSayisi, (koseler) =>
          koseler.map(([x, y]) => tasi(H, x, y + sira * SATIR_ARALIGI + kayma)),
        );
        if (aday && aday.uyum > (eniyi?.uyum ?? 0)) eniyi = aday;
      }
      if (eniyi) break;
    }
    if (eniyi) grup.push({ aday: eniyi, sira });
    grup.sort((p, q) => q.sira - p.sira);
    return !!eniyi;
  };
  for (let i = grup[0].sira; i > grup.at(-1).sira; i--) if (!grup.some((g) => g.sira === i)) ara(i);
  const sigar = () => grup[0].sira - grup.at(-1).sira + 1 < EN_COK_SATIR;
  while (sigar() && grup[0].aday.govde !== GOVDE.IKI_YAN && ara(grup[0].sira + 1));
  while (sigar() && grup.at(-1).aday.govde !== GOVDE.SOL && ara(grup.at(-1).sira - 1));
  return grup;
}

/** Gövde tipleri ilk ve son satırı işaretler; uçta eksik satır varsa aralık bir satır genişletilir. */
function satirAraligiBul(grup) {
  const [ust, alt] = [grup[0], grup.at(-1)];
  if (grup.length === 1 && ust.aday.govde === GOVDE.SAG) return [ust.sira, alt.sira];
  return [ust.sira + (ust.aday.govde === GOVDE.IKI_YAN ? 0 : 1), alt.sira - (alt.aday.govde === GOVDE.SOL ? 0 : 1)];
}

/**
 * Tek satırlı kod ile çok satırlı kodun ara satırı aynı gövde tipindedir. Ara satırın altında, 1 birim
 * sonra alttaki U'nun sınır çizgileri başlar; tek satırlı kodun altı ise boştur. Orası dolu ya da tümüyle
 * kadraj dışıysa kodun yalnız bir parçası görünüyordur, okunmaz.
 */
function altiBos(goruntu, H, cubukSayisi) {
  const bak = (x, y) => ornekle(goruntu, tasi(H, x, y));
  const altSinir = -(YARIM_GOVDE + ORAN + SATIR_BOSLUGU + 0.25);
  const sag = uGenisligi(cubukSayisi);
  const koyu = (bak(0, 1) + bak(sag, 1)) / 2;
  const acik = bak(0.75, 1);
  const gorunen = [bak(0, altSinir), bak(sag, altSinir)].filter((v) => v >= 0);
  return gorunen.some((v) => v > (koyu + acik) / 2); // ara satırda ikisi de koyu olurdu
}

function grubuCoz(goruntu, grup) {
  const { cubukSayisi } = grup[0].aday;
  let H = ortakHomografi(grup);
  if (!H) return null;
  const satirlar = grup.map(({ aday, sira }) => ({ y: sira * SATIR_ARALIGI, govde: aday.govde }));
  H = inceAyar(goruntu, inceAyar(goruntu, H, cubukSayisi, satirlar), cubukSayisi, satirlar);

  /** Kağıt bükükse ortak homografi yetmez: her satır kendi köşelerinden ayrıca hizalanır. */
  const satirHomografisi = (sira) => {
    const g = grup.find((e) => e.sira === sira);
    const kendi = g && ortakHomografi([g]);
    return kendi ? inceAyar(goruntu, kendi, cubukSayisi, [{ y: sira * SATIR_ARALIGI, govde: g.aday.govde }]) : H;
  };

  const [ust, alt] = satirAraligiBul(grup);
  const siralar = Array.from({ length: ust - alt + 1 }, (_, i) => ust - i);
  const plan = siralar.length <= EN_COK_SATIR && planYap(cubukSayisi, siralar.length);
  if (!plan) return null;

  if (siralar.length === 1 && !altiBos(goruntu, H, cubukSayisi)) return null;

  const oku = (homografiSec) => {
    const profiller = siralar.map((s) => profilleriCikar(goruntu, homografiSec(s), cubukSayisi, s * SATIR_ARALIGI));
    if (profiller.some((p) => !p)) return null;
    const olcum = boylariOlc(profiller);
    return olcum.solma < 0.1 ? null : { ...olcum, sonuc: cubuklariCoz(olcum.boylar, olcum.guven, plan) };
  };
  const tamam = (sonuc) => ({ ...sonuc, plan, koseler: kodKoseleri(H, plan, ust * SATIR_ARALIGI, alt * SATIR_ARALIGI) });

  let okuma = oku(() => H);
  for (let tur = 0; okuma && !okuma.sonuc && tur < 2; tur++) {
    H = inceAyar(
      goruntu,
      H,
      cubukSayisi,
      satirlar,
      cubukUclari(
        okuma,
        siralar.map((s) => s * SATIR_ARALIGI),
      ),
    );
    okuma = oku(() => H);
  }
  if (!okuma?.sonuc && siralar.length > 1) okuma = oku(satirHomografisi);
  return okuma?.sonuc ? tamam(okuma.sonuc) : null;
}

/** Boyu güvenle ölçülen çubukların uçları; ince ayarın ikinci turunda referans olur. */
function cubukUclari({ boylar, guven }, ufuklar) {
  const uclar = [];
  boylar.forEach((satir, s) =>
    satir.forEach(([yukari, asagi], j) => {
      if (guven[s][j] < SAGLAM_GUVEN) return;
      if (yukari) uclar.push([cubukX(j), ufuklar[s] + YARIM_GOVDE + yukari, 1]);
      if (asagi) uclar.push([cubukX(j), ufuklar[s] - YARIM_GOVDE - asagi, -1]);
    }),
  );
  return uclar;
}

/** Kodun dört köşesi, gövdeden 0,65 birim dışarıda (ekranda çerçeve çizmek ve konum bulmak için). */
const CERCEVE_PAYI = 0.65;
function kodKoseleri(H, { cubukSayisi }, ustUfuk, altUfuk) {
  const [sol, sag] = [-YARIM_GOVDE - CERCEVE_PAYI, uGenisligi(cubukSayisi) + YARIM_GOVDE + CERCEVE_PAYI];
  const [ust, alt] = [ustUfuk + YARIM_GOVDE + ORAN + CERCEVE_PAYI, altUfuk - YARIM_GOVDE - ORAN - CERCEVE_PAYI];
  return [tasi(H, sol, ust), tasi(H, sag, ust), tasi(H, sag, alt), tasi(H, sol, alt)];
}
/** Aynı çerçevenin yarı ölçüleri, etiketin genişlik ve yüksekliğine oranla. */
export function cerceveOrani(plan) {
  const { genislik, yukseklik } = etiketBoyutu(plan);
  return {
    yariEn: uGenisligi(plan.cubukSayisi) / 2 + YARIM_GOVDE + CERCEVE_PAYI,
    yariBoy: ((plan.satirSayisi - 1) * SATIR_ARALIGI) / 2 + YARIM_GOVDE + ORAN + CERCEVE_PAYI,
    genislik,
    yukseklik,
  };
}

/** Görüntüdeki kodu çözer. Dönüş: { metin, duzeltilen, plan, koseler } ya da null. */
export function coz(goruntu) {
  const kisaKenar = Math.min(goruntu.en, goruntu.boy);
  for (const [bolen, pay] of ESIKLER) {
    const koyu = esikle(goruntu, Math.round(kisaKenar / bolen), pay);
    const bolgeler = bolgeleriBul(koyu, goruntu.en, goruntu.boy, 30)
      .filter((b) => b.alan < 0.72 * b.en * b.boy)
      .sort((a, b) => Math.max(b.en, b.boy) - Math.max(a.en, a.boy))
      .slice(0, EN_COK_BOLGE);
    const adayListeleri = bolgeler.map((b) => uAdaylari(goruntu, b)).filter((l) => l.length);

    // Aynı çubuk sayısını veren U'lar oy birliği yapar; en çok oy alan önce denenir
    const oylar = new Map();
    for (const liste of adayListeleri) {
      const sayilan = new Set();
      for (const aday of liste) {
        const tur = aday.cubukSayisi;
        if (!sayilan.has(tur)) oylar.set(tur, (oylar.get(tur) ?? 0) + aday.uyum - 0.75);
        sayilan.add(tur);
      }
    }
    for (const [tur] of [...oylar].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
      const adaylar = adayListeleri.map((l) => l.find((a) => a.cubukSayisi === tur)).filter(Boolean);
      const denenen = new Set();
      for (const ilk of adaylar.sort((a, b) => b.uyum - a.uyum)) {
        if (denenen.has(ilk)) continue;
        const grup = satirlariGrupla(ilk, adaylar);
        grup.forEach((g) => denenen.add(g.aday));
        denenen.add(ilk);
        const sonuc = grubuCoz(goruntu, eksikSatirlariBul(goruntu, grup));
        if (sonuc) return sonuc;
      }
    }
  }
  return null;
}
