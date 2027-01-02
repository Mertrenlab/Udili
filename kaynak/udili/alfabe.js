/**
 * 2. ADIM - Karakter tablosu: bir çubuk = bir karakter.
 *
 * 1. tablo (1 çubuk): 29 Türkçe harf + q w x + rakamlar + boşluk + noktalama.
 * 2. tablo (2 çubuk): büyük harfler ve sık geçen adres parçaları (".edu.tr", "https://" ...).
 * 3. tablo (3 çubuk): seyrek işaretler ve "unicode" işareti.
 *
 * Son değer GEÇİŞ çubuğudur: her geçiş çubuğu, sonraki çubuğun bir üst tablodan okunacağını söyler.
 *     k -> [k]      K -> [geçiş][K]      % -> [geçiş][geçiş][%]
 *
 *     32 harf + 10 rakam + boşluk + 4 işaret + geçiş = 48
 *
 * Tabloyu değiştirmek için yalnız bu dosya değişir.
 */
import { SIRALI_KODLAR } from './dil.js';

const KUCUK = [...'abcçdefgğhıijklmnoöprsştuüvyz', ...'qwx'];
const BUYUK = [...'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ', ...'QWX'];
const RAKAM = [...'0123456789'];
const ADRES_PARCALARI = [
  '.com.tr',
  '.edu.tr',
  '.gov.tr',
  '.com',
  '.org',
  '.net',
  '.html',
  'www.',
  'index',
  'https://',
  'https://www.',
];
const SEYREK_BASLAR = ['http://', 'http://www.', 'mailto:', 'tel:'];

/** Tablolarda olmayan karakter: bu işaretten sonra karakterin Unicode numarası 4 çubukla yazılır. */
const UNICODE = 'unicode';
const UNICODE_CUBUK = 4;

export const TABLOLAR = [
  [...KUCUK, ...RAKAM, ' ', ...'.,:/'],
  [...BUYUK, ...ADRES_PARCALARI, ...'-_?='],
  [...SEYREK_BASLAR, ...`&#%+@!()';~"*$<>[]{}|\\^€₺°`, UNICODE],
];
const GECIS = SIRALI_KODLAR.at(-1);

/** Sona eklenen dolgu boşluktur; okurken sondaki boşluklar atılır. */
export const BOSLUK = SIRALI_KODLAR[TABLOLAR[0].indexOf(' ')];

/** Tablodaki bir girdinin çubukları: tablo sırası kadar geçiş çubuğu + girdinin kendisi. */
function girdiCubuklari(girdi) {
  const tablo = TABLOLAR.findIndex((t) => t.includes(girdi));
  if (tablo < 0) return null;
  return [...new Array(tablo).fill(GECIS), SIRALI_KODLAR[TABLOLAR[tablo].indexOf(girdi)]];
}

function unicodeCubuklari(karakter) {
  const taban = SIRALI_KODLAR.length;
  const basamaklar = [];
  for (let sayi = karakter.codePointAt(0), i = 0; i < UNICODE_CUBUK; i++) {
    basamaklar.unshift(SIRALI_KODLAR[sayi % taban]);
    sayi = Math.floor(sayi / taban);
  }
  return [...girdiCubuklari(UNICODE), ...basamaklar];
}

/** Metni çubuk kodlarına çevirir. Uzun parçalar önce denenir: ".com.tr", ".com"dan önce. */
export function metniCubuklaraCevir(metin) {
  const parcalar = [...ADRES_PARCALARI, ...SEYREK_BASLAR].sort((a, b) => b.length - a.length);
  const kodlar = [];
  for (let i = 0; i < metin.length;) {
    const girdi = parcalar.find((p) => metin.startsWith(p, i)) ?? String.fromCodePoint(metin.codePointAt(i));
    kodlar.push(...(girdiCubuklari(girdi) ?? unicodeCubuklari(girdi)));
    i += girdi.length;
  }
  return kodlar;
}

/** Çubuk kodlarını metne çevirir. Geçersiz bir sıra varsa null döner. */
export function cubuklariMetneCevir(kodlar) {
  const sira = (kod) => SIRALI_KODLAR.indexOf(kod);
  let metin = '';
  for (let i = 0; i < kodlar.length; i++) {
    let tablo = 0;
    while (kodlar[i] === GECIS) {
      tablo++;
      i++;
    }
    const girdi = TABLOLAR[tablo]?.[sira(kodlar[i])];
    if (girdi === undefined) return null;
    if (girdi !== UNICODE) {
      metin += girdi;
      continue;
    }
    if (i + UNICODE_CUBUK >= kodlar.length) return null;
    const sayi = kodlar.slice(i + 1, i + 1 + UNICODE_CUBUK).reduce((t, kod) => t * SIRALI_KODLAR.length + sira(kod), 0);
    if (sayi > 0x10ffff) return null;
    metin += String.fromCodePoint(sayi);
    i += UNICODE_CUBUK;
  }
  return metin.trimEnd() || null;
}
