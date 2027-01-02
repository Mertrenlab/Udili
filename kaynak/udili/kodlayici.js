/**
 * 6. ADIM - Kodlayıcı: metin -> çubuklar -> çizim.
 */
import {
  CUBUK_KALINLIGI,
  GOVDE,
  GOVDE_KALINLIGI,
  KENAR_BOSLUGU,
  ORAN,
  SATIR_ARALIGI,
  YARIM_GOVDE,
  asagiBoy,
  cubukX,
  govdeTipi,
  uGenisligi,
  yukariBoy,
} from './dil.js';
import { BOSLUK, metniCubuklaraCevir } from './alfabe.js';
import { GF49 } from './cisim.js';
import { etiketBoyutu, planSec } from './plan.js';
import { yedekHesapla } from './reedSolomon.js';

/**
 * Bir bloğu tamamlar: veri + denge çubuğu + yedekler.
 * Boyu (0, 0) olan çubuk çizilemez. Yedeklerden biri 0 çıkarsa denge çubuğunun başka bir değeri denenir.
 * Her yedek en çok bir denge değerini yasaklar, bu yüzden uygun bir değer her zaman vardır.
 */
function blokTamamla({ yedekSayisi }, veri) {
  for (let denge = 1; denge < GF49.boyut; denge++) {
    const yedek = yedekHesapla([...veri, denge], yedekSayisi);
    if (yedek.every((y) => y !== 0)) return [...veri, denge, ...yedek];
  }
  throw new Error('Denge çubuğu bulunamadı');
}

/** Metni kodlar. Dönüş: { metin, plan, satirlar: [{ govde, cubuklar: [[yukari, asagi], ...] }] } */
export function kodla(metin, secenek = {}) {
  const yazilacak = metin.trim();
  if (!yazilacak) throw new Error('Metin boş');
  const veri = metniCubuklaraCevir(yazilacak);
  const plan = planSec(veri.length, secenek);
  if (!plan) throw new Error('Metin çok uzun, sığmıyor');

  while (veri.length < plan.kapasite) veri.push(BOSLUK);

  const bloklar = Array.from({ length: plan.blokSayisi }, (_, b) =>
    blokTamamla(
      plan,
      veri.filter((_, i) => i % plan.blokSayisi === b),
    ),
  );
  const cubuklar = [];
  for (let i = 0; i < plan.blokBoyu; i++) for (const blok of bloklar) cubuklar.push(blok[i]);

  const satirlar = Array.from({ length: plan.satirSayisi }, (_, s) => ({
    govde: govdeTipi(s, plan.satirSayisi),
    cubuklar: cubuklar.slice(s * plan.cubukSayisi, (s + 1) * plan.cubukSayisi).map((kod) => [yukariBoy(kod), asagiBoy(kod)]),
  }));
  return { metin: yazilacak, plan, satirlar };
}

/** Kodu siyah dikdörtgenlere çevirir: { genislik, yukseklik, kutular: [[x, y, en, boy]] }, y AŞAĞI. */
export function yerlestir({ plan, satirlar }) {
  const sag = uGenisligi(plan.cubukSayisi);
  const x0 = KENAR_BOSLUGU + YARIM_GOVDE;
  const kutular = [];
  satirlar.forEach(({ govde, cubuklar }, s) => {
    const ufuk = KENAR_BOSLUGU + ORAN + YARIM_GOVDE + s * SATIR_ARALIGI;
    const ust = ufuk - YARIM_GOVDE - ORAN;
    const sinirBoyu = (cikintili) => ORAN + GOVDE_KALINLIGI + (cikintili ? 1 : 0);
    kutular.push([x0 - YARIM_GOVDE, ufuk - YARIM_GOVDE, sag + GOVDE_KALINLIGI, GOVDE_KALINLIGI]);
    kutular.push([x0 - YARIM_GOVDE, ust, GOVDE_KALINLIGI, sinirBoyu(govde & GOVDE.SOL)]);
    kutular.push([x0 + sag - YARIM_GOVDE, ust, GOVDE_KALINLIGI, sinirBoyu(govde & GOVDE.SAG)]);
    cubuklar.forEach(([yukari, asagi], j) => {
      const ustUc = yukari ? YARIM_GOVDE + yukari : 0;
      const altUc = asagi ? YARIM_GOVDE + asagi : 0;
      kutular.push([x0 + cubukX(j) - CUBUK_KALINLIGI / 2, ufuk - ustUc, CUBUK_KALINLIGI, ustUc + altUc]);
    });
  });
  return { ...etiketBoyutu(plan), kutular };
}

export function svgCiz(kod) {
  const { genislik, yukseklik, kutular } = yerlestir(kod);
  const f = (v) => +v.toFixed(3);
  const yol = kutular.map(([x, y, en, boy]) => `M${f(x)} ${f(y)}h${f(en)}v${f(boy)}h${f(-en)}z`).join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(genislik)} ${f(yukseklik)}" shape-rendering="geometricPrecision">` +
    `<rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="${yol}"/></svg>`
  );
}

/** Tuvale çizer. olcek: UnitL başına piksel. */
export function tuvaleCiz(tuval, kod, olcek) {
  const { genislik, yukseklik, kutular } = yerlestir(kod);
  const cizim = tuval.getContext('2d');
  tuval.width = Math.round(genislik * olcek);
  tuval.height = Math.round(yukseklik * olcek);
  cizim.fillStyle = '#fff';
  cizim.fillRect(0, 0, tuval.width, tuval.height);
  cizim.fillStyle = '#000';
  for (const [x, y, en, boy] of kutular) {
    const [sol, ust] = [Math.round(x * olcek), Math.round(y * olcek)];
    cizim.fillRect(sol, ust, Math.round((x + en) * olcek) - sol, Math.round((y + boy) * olcek) - ust);
  }
}
