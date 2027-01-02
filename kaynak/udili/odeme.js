/**
 * 12. ADIM - Ödeme kodu: TR Karekod'un kişiden kişiye ödeme bilgileri, U Dili ile.
 *
 * TR Karekod alanları (TCMB, FAST TR Karekod Teknik İlke ve Kurallar Rehberi, akış türü 03):
 *   IBAN (zorunlu), alıcının adı soyadı (zorunlu, en çok 26), tutar (isteğe bağlı),
 *   referans no (en çok 12, dinamik karekodda zorunlu).
 *
 * Burada alanlar "/" ile ayrılır ve büyük/küçük harf ayrımı yoktur; her karakter tek çubuktur:
 *   tr330006100519786457841326/hasan yıldız/150,50/kira ocak
 *
 * TR Karekod'daki biçim göstergesi ve CRC'ye gerek kalmaz: alan başlıklarının işini sıra, CRC'nin işini
 * Reed-Solomon ile IBAN'ın kendi sağlama basamakları görür. Referans no açıklama alanına yazılabilir.
 */
const KALIP = /^tr\d{24}\/[^/]+(\/[^/]*){0,2}$/;
const TUTAR = /^\d{1,9}(,\d{1,2})?$/;
const EN_UZUN_AD = 26;
const EN_UZUN_ACIKLAMA = 40;

/** IBAN sağlaması (ISO 13616): ilk 4 karakter sona alınır, harfler sayıya çevrilir, mod 97 = 1 olmalı. */
export function ibanGecerli(iban) {
  const sade = iban.replace(/\s/g, '').toUpperCase();
  if (!/^TR\d{24}$/.test(sade)) return false;
  const sayi = (sade.slice(4) + sade.slice(0, 4)).replace(/[A-Z]/g, (h) => h.charCodeAt(0) - 55);
  return [...sayi].reduce((kalan, basamak) => (kalan * 10 + +basamak) % 97, 0) === 1;
}

const sadelestir = (metin) => metin.replace(/\//g, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');

/** { iban, ad, tutar?, aciklama? } -> kodlanacak metin. Hatalı alanda açıklamalı hata verir. */
export function odemeMetni({ iban, ad, tutar = '', aciklama = '' }) {
  if (!ibanGecerli(iban)) throw new Error('IBAN hatalı');
  const alici = sadelestir(ad);
  if (alici.length < 2 || alici.length > EN_UZUN_AD) throw new Error(`Ad soyad 2-${EN_UZUN_AD} karakter olmalı`);
  const miktar = String(tutar).trim().replace('.', ',');
  if (miktar && !TUTAR.test(miktar)) throw new Error('Tutar hatalı');
  const not = sadelestir(aciklama);
  if (not.length > EN_UZUN_ACIKLAMA) throw new Error(`Açıklama en çok ${EN_UZUN_ACIKLAMA} karakter olmalı`);
  return [iban.replace(/\s/g, '').toLowerCase(), alici, miktar, not].join('/').replace(/\/+$/, '');
}

/** Okunan metin bir ödeme koduysa alanlarını döndürür, değilse null. */
export function odemeOku(metin) {
  if (!KALIP.test(metin)) return null;
  const [iban, ad, tutar = '', aciklama = ''] = metin.split('/');
  if (!ibanGecerli(iban) || (tutar && !TUTAR.test(tutar))) return null;
  return {
    iban: iban.toUpperCase().replace(/(.{4})(?=.)/g, '$1 '),
    ad: ad.toLocaleUpperCase('tr'),
    tutar,
    aciklama: aciklama.toLocaleUpperCase('tr'),
  };
}
