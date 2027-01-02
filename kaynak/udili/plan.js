/**
 * 5. ADIM - Kod planı: kaç satır, kaç çubuk, kaçı yedek?
 *
 * Çubuklar soldan sağa, yukarıdan aşağıya sıralanır:
 *   [ metin çubukları ][ denge çubuğu ][ yedek çubuklar ]
 * Reed-Solomon bloğu en çok 48 çubuk tutar. Daha uzun kodda çubuklar bloklara sırayla dağıtılır.
 */
import { CUBUK_SAYILARI, EN_COK_SATIR, GOVDE_KALINLIGI, KENAR_BOSLUGU, SATIR_ARALIGI, SATIR_BOSLUGU, uGenisligi } from './dil.js';
import { SAGLAMA } from './reedSolomon.js';

const EN_COK_BLOK = 48;
const DUZELTME_ORANI = 0.08; // blok uzunluğunun yaklaşık %8'i kadar yanlış çubuk düzeltilebilsin

/** Plan yalnız (çubuk sayısı, satır sayısı) ile belirlenir; okuyucu da aynı hesabı yapar. */
export function planYap(cubukSayisi, satirSayisi) {
  const toplam = cubukSayisi * satirSayisi;
  let blokSayisi = Math.ceil(toplam / EN_COK_BLOK);
  while (toplam % blokSayisi) blokSayisi++; // bloklar eşit boyda olmalı
  const blokBoyu = toplam / blokSayisi;
  const duzeltilebilir = Math.max(1, Math.round(blokBoyu * DUZELTME_ORANI));
  const yedekSayisi = SAGLAMA + 2 * duzeltilebilir;
  const veriSayisi = blokBoyu - 1 - yedekSayisi;
  if (veriSayisi < 1) return null;
  return {
    cubukSayisi,
    satirSayisi,
    blokSayisi,
    blokBoyu,
    veriSayisi, // blok başına metin çubuğu
    yedekSayisi, // blok başına yedek çubuk
    duzeltilebilir, // blok başına, yeri bilinmeyen yanlış çubuk
    kapasite: veriSayisi * blokSayisi,
  };
}

/** Etiketin dış ölçüsü (UnitL). */
export const etiketBoyutu = ({ cubukSayisi, satirSayisi }) => ({
  genislik: uGenisligi(cubukSayisi) + GOVDE_KALINLIGI + 2 * KENAR_BOSLUGU,
  yukseklik: satirSayisi * SATIR_ARALIGI - SATIR_BOSLUGU + 2 * KENAR_BOSLUGU,
});

/**
 * Gereken çubuk sayısını taşıyan planlardan, aynı boy etikette çubukları en KALIN yapanı seçer
 * (en uzaktan o okunur). secenek.cubukSayisi verilirse satırlar o genişlikte olur.
 */
export function planSec(gereken, { cubukSayisi } = {}) {
  if (cubukSayisi && !CUBUK_SAYILARI.includes(cubukSayisi))
    throw new Error('Çubuk sayısı şunlardan biri olmalı: ' + CUBUK_SAYILARI.join(', '));
  let secilen = null;
  let enKucuk = Infinity;
  for (const c of cubukSayisi ? [cubukSayisi] : CUBUK_SAYILARI) {
    for (let s = 1; s <= EN_COK_SATIR; s++) {
      const plan = planYap(c, s);
      if (!plan || plan.kapasite < gereken) continue;
      const { genislik, yukseklik } = etiketBoyutu(plan);
      const kenar = Math.max(genislik, yukseklik) + 0.001 * c * s;
      if (kenar < enKucuk) [enKucuk, secilen] = [kenar, plan];
      break;
    }
  }
  return secilen;
}
