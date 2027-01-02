/**
 * Dışarıya açılan işlevler. Sayfalar, Android uygulaması ve simülasyon yalnız bunları kullanır.
 *
 *   UDili.kodla('merhaba')             -> kod
 *   UDili.svg('merhaba')               -> SVG metni
 *   UDili.ciz(tuval, 'merhaba', 20)    -> tuvale çizer (UnitL = 20 piksel)
 *   UDili.coz(gri, en, boy)            -> { metin, satir, cubuk, duzeltilen, koseler, cerceve } | null
 *   UDili.griyeCevir(rgba, en, boy)    -> Uint8Array
 *   UDili.odemeMetni({ iban, ad, tutar, aciklama }) / UDili.odemeOku(metin)
 */
import { SIRALI_KODLAR, asagiBoy, yukariBoy } from './dil.js';
import { TABLOLAR } from './alfabe.js';
import { kodla, svgCiz, tuvaleCiz, yerlestir } from './kodlayici.js';
import { cerceveOrani, coz as goruntuyuCoz } from './cozucu.js';
import { griyeCevir } from './goruntu.js';
import { ibanGecerli, odemeMetni, odemeOku } from './odeme.js';

export { kodla, yerlestir, griyeCevir, ibanGecerli, odemeMetni, odemeOku };

export const svg = (metin, secenek) => svgCiz(kodla(metin, secenek));
export const ciz = (tuval, metin, olcek, secenek) => tuvaleCiz(tuval, kodla(metin, secenek), olcek);

export function coz(gri, en, boy) {
  const sonuc = goruntuyuCoz({ veri: gri, en, boy });
  if (!sonuc) return null;
  const { metin, duzeltilen, koseler, plan } = sonuc;
  return { metin, duzeltilen, koseler, satir: plan.satirSayisi, cubuk: plan.cubukSayisi, cerceve: cerceveOrani(plan) };
}

/** Harf tablosu: [{ karakter, yukari, asagi, tablo }]. Sayfada göstermek için. */
export const harfTablosu = () =>
  TABLOLAR.flatMap((tablo, t) =>
    tablo.map((karakter, i) => ({
      karakter,
      yukari: yukariBoy(SIRALI_KODLAR[i]),
      asagi: asagiBoy(SIRALI_KODLAR[i]),
      tablo: t + 1,
    })),
  );
