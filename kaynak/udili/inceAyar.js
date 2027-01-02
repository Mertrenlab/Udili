/**
 * 9. ADIM - Homografiye ince ayar.
 *
 * Köşelerden gelen ilk tahmin bir iki piksel kayabilir. U'nun kalın gövdesinin kenarları piksel altı
 * hassasiyetle aranır ve model bu ölçümlere göre yeniden oturtulur. Kalın çizginin iki kenarının
 * ORTASI alınır, çünkü bulanıklık iki kenarı eşit kaydırır ve orta nokta yerinde kalır.
 *
 * Gövde, ufkun altında en çok 1 birim iner; uzun çubuklar ise 6 birim iner. Bu yüzden çubuk boyları
 * bir kez ölçüldükten sonra çubuk UÇLARI da referans alınıp ayar tekrarlanır.
 */
import { GOVDE, ORAN, YARIM_GOVDE, uGenisligi } from './dil.js';
import { enKucukKareler, homografiBul, ornekle, tasi } from './goruntu.js';

const ARAMA = 0.42; // kenarın iki yanında aranan uzaklık (UnitL)
const ADIM = 14;

/** (x, y) civarında, (dx, dy) yönünde koyudan açığa geçişin yeri; bulunamazsa undefined. */
function kenarAra(bak, x, y, dx, dy) {
  const yer = (i) => -ARAMA + (2 * ARAMA * i) / ADIM;
  const v = Array.from({ length: ADIM + 1 }, (_, i) => bak(x + dx * yer(i), y + dy * yer(i)));
  if (v.some((d) => d < 0)) return undefined;
  const koyu = Math.min(...v.slice(0, 3));
  const acik = Math.max(...v.slice(-3));
  if (acik - koyu < 14) return undefined;
  const esik = (koyu + acik) / 2;
  const i = v.findIndex((d, k) => k < ADIM && d < esik && v[k + 1] >= esik);
  return i < 0 ? undefined : yer(i + (esik - v[i]) / (v[i + 1] - v[i]));
}

/**
 * satirlar: [{ y, govde }] - her U'nun ufuk yüksekliği ve gövde tipi.
 * uclar: [[x, y, yon]] - ölçülmüş çubukların uçları; yon +1 yukarı, -1 aşağı.
 */
export function inceAyar(goruntu, H, cubukSayisi, satirlar, uclar = []) {
  const bak = (x, y) => ornekle(goruntu, tasi(H, x, y));
  const sag = uGenisligi(cubukSayisi);
  const yatay = []; // [x, y, kayma]
  const dusey = [];
  const ekle = (liste, x, y, ...kaymalar) => {
    if (kaymalar.every((k) => k !== undefined)) liste.push([x, y, kaymalar.reduce((a, b) => a + b, 0) / kaymalar.length]);
  };
  const eksi = (k) => (k === undefined ? undefined : -k);

  for (const { y: ufuk, govde } of satirlar) {
    for (const [x, cikinti] of [
      [0, govde & GOVDE.SOL],
      [sag, govde & GOVDE.SAG],
    ]) {
      for (const pay of [0.25, 0.5, 0.75]) {
        const y = ufuk + YARIM_GOVDE + ORAN * pay;
        ekle(yatay, x, y, kenarAra(bak, x + YARIM_GOVDE, y, 1, 0), eksi(kenarAra(bak, x - YARIM_GOVDE, y, -1, 0)));
      }
      const ust = ufuk + YARIM_GOVDE + ORAN;
      const alt = ufuk - YARIM_GOVDE - 1;
      ekle(dusey, x, ust, kenarAra(bak, x, ust, 0, 1));
      if (cikinti) ekle(dusey, x, alt, eksi(kenarAra(bak, x, alt, 0, -1)));
    }
    for (let j = 0; j <= cubukSayisi; j++) {
      const x = j === 0 ? 0.75 : j === cubukSayisi ? sag - 0.75 : j + 1; // çubuk araları
      ekle(dusey, x, ufuk, kenarAra(bak, x, ufuk + YARIM_GOVDE, 0, 1), eksi(kenarAra(bak, x, ufuk - YARIM_GOVDE, 0, -1)));
    }
  }

  for (const [x, y, yon] of uclar) {
    const kayma = kenarAra(bak, x, y, 0, yon);
    ekle(dusey, x, y, yon > 0 ? kayma : eksi(kayma));
  }

  // Kayma alanı: 1, u, v, u*v terimleri (perspektif hatasını karşılar)
  const ortaY = (satirlar[0].y + satirlar.at(-1).y) / 2;
  const yariBoy = Math.max(ORAN, (satirlar[0].y - satirlar.at(-1).y) / 2);
  const terimler = (x, y) => {
    const [u, v] = [(2 * x) / sag - 1, (y - ortaY) / yariBoy];
    return [1, u, v, u * v];
  };
  const kaymaBul = (olcumler) => {
    if (olcumler.length < 4) return null;
    const w = enKucukKareler(
      olcumler.map(([x, y]) => terimler(x, y)),
      olcumler.map((o) => o[2]),
      [1e-6, 0.05, 0.05, 0.05],
    );
    return w && ((x, y) => terimler(x, y).reduce((t, d, i) => t + d * w[i], 0));
  };
  const [kaymaX, kaymaY] = [kaymaBul(yatay), kaymaBul(dusey)];
  if (!kaymaX || !kaymaY) return H;

  const model = [];
  const hedef = [];
  for (const { y: ufuk } of satirlar) {
    for (const x of [0, sag / 2, sag]) {
      for (const y of [ufuk - ORAN, ufuk, ufuk + ORAN]) {
        model.push([x, y]);
        hedef.push(tasi(H, x + kaymaX(x, y), y + kaymaY(x, y)));
      }
    }
  }
  return homografiBul(model, hedef) ?? H;
}
