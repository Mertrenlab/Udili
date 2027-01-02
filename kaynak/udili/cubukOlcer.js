/**
 * 10. ADIM - Çubuk boylarını ölçme (bulanıklığa dayanıklı kısım burasıdır).
 *
 * Her çubuğun üst ve alt tarafı boyunca "koyuluk profili" çıkarılır: yandaki boşluklara göre ne kadar
 * koyu? Bulanıklıkta ince çubuk soluklaşır ve komşu çubuklar birbirine taşar. Haberleşmedeki semboller
 * arası girişimle (ISI) aynı durumdur. Profili şöyle modelleriz:
 *
 *     profil = A x (çubuğun kendisi) + B x (soldaki + sağdaki çubuk)
 *
 * A (solma) ve B (taşma) görüntünün kendisinden en küçük karelerle bulunur. Sonra her çubuk için
 * modele en iyi uyan boy seçilir; komşular değiştikçe birkaç kez tekrarlanır.
 */
import { ORAN, YARIM_GOVDE, cubukX } from './dil.js';
import { ornekle, tasi } from './goruntu.js';

const ORNEK = 6; // UnitL başına profil örneği
const BASLANGIC = 0.2; // ufuk çizgisinin kenarından ilk örneğe uzaklık
const [YUKARI, ASAGI] = [0, 1];

/** IDEAL[boy]: 0..6 boyundaki ideal çubuğun profili (ucu hafif yumuşatılmış basamak). */
const PROFIL_UZUNLUGU = Math.round((ORAN + 0.35 - BASLANGIC) * ORNEK);
const ornekYeri = (i) => BASLANGIC + (i + 0.5) / ORNEK;
const IDEAL = Array.from({ length: ORAN + 1 }, (_, boy) =>
  Float64Array.from({ length: PROFIL_UZUNLUGU }, (_, i) => (boy ? 1 / (1 + Math.exp((ornekYeri(i) - boy) / 0.09)) : 0)),
);

/**
 * Bir satırın bütün profilleri: profiller[j][YUKARI | ASAGI]. Ufuk çizgisi kadrajda değilse null.
 * Bir çubuğun bir kısmı kadraj dışındaysa profiller[j].eksik = true olur; boyuna güvenilmez.
 */
export function profilleriCikar(goruntu, H, cubukSayisi, ufuk) {
  const bak = (x, y) => ornekle(goruntu, tasi(H, x, y));
  const ufukKoyulugu = Array.from({ length: cubukSayisi + 1 }, (_, j) => bak(j + 1, ufuk));
  if (ufukKoyulugu.some((v) => v < 0)) return null;
  const profiller = [];
  for (let j = 0; j < cubukSayisi; j++) {
    const x = cubukX(j);
    const ikiYon = [new Float64Array(PROFIL_UZUNLUGU), new Float64Array(PROFIL_UZUNLUGU)];
    let zeminToplami = 0;
    let gorunen = 0;
    for (const yon of [YUKARI, ASAGI]) {
      for (let i = 0; i < PROFIL_UZUNLUGU; i++) {
        const y = ufuk + (yon === YUKARI ? 1 : -1) * (YARIM_GOVDE + ornekYeri(i));
        const [c1, c2, sol, sag] = [bak(x - 0.09, y), bak(x + 0.09, y), bak(x - 0.5, y), bak(x + 0.5, y)];
        if (Math.min(c1, c2, sol, sag) < 0) {
          ikiYon.eksik = true;
          continue;
        }
        const zemin = (sol + sag) / 2;
        zeminToplami += zemin;
        gorunen++;
        ikiYon[yon][i] = zemin - (c1 + c2) / 2;
      }
    }
    if (!gorunen) return null;
    const siyah = (ufukKoyulugu[j] + ufukKoyulugu[j + 1]) / 2;
    const kontrast = Math.max(12, zeminToplami / gorunen - siyah);
    for (const p of ikiYon) for (let i = 0; i < PROFIL_UZUNLUGU; i++) p[i] /= kontrast;
    profiller.push(ikiYon);
  }
  return profiller;
}

/** İlk kaba tahmin: profilin alanı / tepe değeri. */
function kabaBoy(profil) {
  const tepe = Math.max(...profil);
  if (tepe < 0.2) return 0;
  const alan = profil.reduce((t, v) => t + Math.max(0, v), 0);
  return Math.min(ORAN, Math.round(BASLANGIC + alan / tepe / ORNEK));
}

/** j. çubuğun soldaki ve sağdaki komşusunun ideal profilleri. */
const komsular = (satir, j, yon) => [IDEAL[satir[j - 1]?.[yon] ?? 0], IDEAL[satir[j + 1]?.[yon] ?? 0]];

/** Verilen boylar için profilleri en iyi açıklayan A (solma) ve B (taşma): en küçük kareler. */
function modelOturt(satirlar, boylar) {
  let [aa, ab, bb, ay, by] = [1e-6, 0, 1e-2, 0, 0];
  satirlar.forEach((satir, s) =>
    satir.forEach((ikiYon, j) => {
      for (const yon of [YUKARI, ASAGI]) {
        const kendi = IDEAL[boylar[s][j][yon]];
        const [sol, sag] = komsular(boylar[s], j, yon);
        for (let i = 0; i < PROFIL_UZUNLUGU; i++) {
          const komsu = sol[i] + sag[i];
          aa += kendi[i] * kendi[i];
          ab += kendi[i] * komsu;
          bb += komsu * komsu;
          ay += kendi[i] * ikiYon[yon][i];
          by += komsu * ikiYon[yon][i];
        }
      }
    }),
  );
  const payda = aa * bb - ab * ab;
  const A = Math.max(0.08, (ay * bb - by * ab) / payda);
  const B = Math.max(-0.6 * A, Math.min(0.1 * A, (by * aa - ay * ab) / payda));
  return { A, B };
}

/** Çubuk "boy" uzunluğunda olsaydı model ile ölçülen profil arasındaki kare hata. */
function kareHata(profil, boy, [sol, sag], { A, B }) {
  const kendi = IDEAL[boy];
  let hata = 0;
  for (let i = 0; i < PROFIL_UZUNLUGU; i++) hata += (profil[i] - A * kendi[i] - B * (sol[i] + sag[i])) ** 2;
  return hata;
}

/**
 * satirlar: her satırın profilleri. Dönüş:
 *   boylar[s][j] = [yukari, asagi],  guven[s][j] = en iyi ile ikinci seçenek arasındaki fark
 */
export function boylariOlc(satirlar) {
  const boylar = satirlar.map((satir) => satir.map((ikiYon) => ikiYon.map((p) => kabaBoy(p))));
  const guven = satirlar.map((satir) => satir.map(() => 0));
  for (let tur = 0; tur < 5; tur++) {
    const model = modelOturt(satirlar, boylar);
    let degisen = 0;
    satirlar.forEach((satir, s) =>
      satir.forEach((ikiYon, j) => {
        const secim = [YUKARI, ASAGI].map((yon) => {
          const h = IDEAL.map((_, boy) => kareHata(ikiYon[yon], boy, komsular(boylar[s], j, yon), model));
          const boy = h.indexOf(Math.min(...h));
          const ikinci = Math.min(...h.filter((_, b) => b !== boy));
          return { boy, fark: (ikinci - h[boy]) / (model.A * model.A * ORNEK), birEksigi: h[1] - h[0] };
        });
        if (!secim[YUKARI].boy && !secim[ASAGI].boy) {
          // (0, 0) olamaz: bir birimlik çubuğa daha yakın olan yönü seç, güveni sıfırla
          const yon = secim[YUKARI].birEksigi < secim[ASAGI].birEksigi ? YUKARI : ASAGI;
          secim[yon] = { boy: 1, fark: 0 };
        }
        for (const yon of [YUKARI, ASAGI]) {
          if (boylar[s][j][yon] !== secim[yon].boy) degisen++;
          boylar[s][j][yon] = secim[yon].boy;
        }
        guven[s][j] = ikiYon.eksik ? 0 : Math.min(secim[YUKARI].fark, secim[ASAGI].fark);
      }),
    );
    if (!degisen && tur) break;
  }
  return { boylar, guven };
}

/**
 * Bu boylar, ölçülen profillerin ne kadarını açıklıyor? 1: görüntü tam bu çubuklar, 0: ilgisiz.
 * (İstatistikteki R^2: 1 - açıklanamayan / toplam.)
 */
export function aciklananOran(satirlar, boylar) {
  const model = modelOturt(satirlar, boylar);
  let kalan = 0;
  let toplam = 1e-9;
  satirlar.forEach((satir, s) =>
    satir.forEach((ikiYon, j) => {
      if (ikiYon.eksik) return;
      for (const yon of [YUKARI, ASAGI]) {
        kalan += kareHata(ikiYon[yon], boylar[s][j][yon], komsular(boylar[s], j, yon), model);
        for (const v of ikiYon[yon]) toplam += v * v;
      }
    }),
  );
  return 1 - kalan / toplam;
}
