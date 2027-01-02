/**
 * 1. ADIM - Robotik U Dili'nin kuralları.
 *
 * Kaynak: U. Sakarya (WO2024063722A1; SIViP 18(1), 2024) ve Y. Yılmazoğlu'nun tezi, Bölüm 3.
 *
 *            |         |  yukari      Koordinatlar UnitL birimindedir.
 *            |    |    |              x sağa, y YUKARI; ufuk çizgisinin ekseni y = 0.
 *   ufuk  ---+----+----+---           Çubuk boyu ufuk çizgisinin KENARINDAN ölçülür.
 *                 |    |  asagi
 *
 * - ORAN (tezde CodeFactor): uzun çubuk / kısa çubuk. MaxL = ORAN x UnitL.
 * - Bir çubuk aynı anda iki yöne uzanabilir: yukari ve asagi, 0..ORAN arasında birer sayıdır.
 * - İkisi birden 0 olamaz. Çubuk başına 7 x 7 - 1 = 48 değer kalır: bir çubuk = bir karakter.
 */

export const ORAN = 6;

/** Bir U'daki çubuk sayısı (tezde NumL). Üretici birini seçer, okuyucu görüntüden bulur. */
export const CUBUK_SAYILARI = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40];

export const EN_COK_SATIR = 8;

/** Çizim ölçüleri (UnitL cinsinden). U'nun gövdesi kod çubuklarından kalındır. */
export const GOVDE_KALINLIGI = 0.7;
export const CUBUK_KALINLIGI = 0.46;
export const YARIM_GOVDE = GOVDE_KALINLIGI / 2;
export const KENAR_BOSLUGU = 1.5;
export const SATIR_BOSLUGU = 1;
const ILK_CUBUK = 1.5; // sol sınır çizgisinden ilk çubuğa uzaklık; çubuklar 1 birim aralıklı

/** j. çubuğun x konumu (sol sınır çizgisi x = 0). */
export const cubukX = (j) => ILK_CUBUK + j;

/** Sol ve sağ sınır çizgilerinin eksenleri arasındaki uzaklık. */
export const uGenisligi = (cubukSayisi) => cubukSayisi + 2;

/** Alt alta iki U'nun ufuk çizgileri arasındaki uzaklık. */
export const SATIR_ARALIGI = 2 * (YARIM_GOVDE + ORAN) + SATIR_BOSLUGU;

/**
 * Gövde çıkıntıları (tez, Şekil 3.2): sınır çizgisi ufkun altına 1 birim uzar. Burada anlamları şudur:
 *   SOL çıkıntı: kod bu satırda başlar.   SAG çıkıntı: kod bu satırda biter.
 * Tek satırlı kodda ikisi de vardır, ara satırda ikisi de yoktur. Böylece görünen her satır, kodun tamamı
 * mı yoksa bir parçası mı olduğunu kendisi söyler.
 */
export const GOVDE = { SOL: 1, SAG: 2 };
export const GOVDE_TIPLERI = [0, GOVDE.SOL, GOVDE.SAG, GOVDE.SOL | GOVDE.SAG];

export const govdeTipi = (satir, satirSayisi) => (satir === 0 ? GOVDE.SOL : 0) | (satir === satirSayisi - 1 ? GOVDE.SAG : 0);

/** Çubuğun iki uzunluğunu tek sayıda tutarız: yukari * 7 + asagi. 0 kullanılmaz. */
export const cubukKodu = (yukari, asagi) => yukari * (ORAN + 1) + asagi;
export const yukariBoy = (kod) => Math.floor(kod / (ORAN + 1));
export const asagiBoy = (kod) => kod % (ORAN + 1);

/**
 * Değer sırası: önce yalnız yukarı (6), sonra yalnız aşağı (6), sonra iki yönlü çubuklar (36).
 * SIRALI_KODLAR[i], alfabedeki i. karakterin çubuğudur.
 */
const BOYLAR = [1, 2, 3, 4, 5, 6];
export const SIRALI_KODLAR = [
  ...BOYLAR.map((boy) => cubukKodu(boy, 0)),
  ...BOYLAR.map((boy) => cubukKodu(0, boy)),
  ...BOYLAR.flatMap((yukari) => BOYLAR.map((asagi) => cubukKodu(yukari, asagi))),
];
