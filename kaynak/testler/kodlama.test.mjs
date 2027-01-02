// Kodlama, Reed-Solomon ve ödeme testleri:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUBUK_SAYILARI, EN_COK_SATIR, KENAR_BOSLUGU, SATIR_ARALIGI, SIRALI_KODLAR, cubukKodu } from '../udili/dil.js';
import { TABLOLAR, cubuklariMetneCevir, metniCubuklaraCevir } from '../udili/alfabe.js';
import { coz } from '../udili/index.js';
import { kodla, yerlestir } from '../udili/kodlayici.js';
import { ibanGecerli, odemeMetni, odemeOku } from '../udili/odeme.js';
import { planYap } from '../udili/plan.js';
import { SAGLAMA, blokTamamla, duzelt, yedekHesapla } from '../udili/reedSolomon.js';

const rastgele = (n) => Math.floor(Math.random() * n);
const planlar = CUBUK_SAYILARI.flatMap((c) => Array.from({ length: EN_COK_SATIR }, (_, s) => planYap(c, s + 1))).filter(Boolean);

test('tek çubuk 48 farklı değer taşır, (0,0) kullanılmaz', () => {
  assert.equal(new Set(SIRALI_KODLAR).size, 48);
  assert.ok(!SIRALI_KODLAR.includes(0));
});

test('tablolar 48 değere sığar, girdiler tekrarsızdır', () => {
  for (const tablo of TABLOLAR) assert.ok(tablo.length <= 47);
  assert.equal(new Set(TABLOLAR.flat()).size, TABLOLAR.flat().length);
});

test('küçük harfli Türkçe metinde bir karakter tam bir çubuktur', () => {
  const metin = 'pijamalı hasta yağız şoföre çabucak güvendi 0123456789 .,:/ qwx';
  assert.equal(metniCubuklaraCevir(metin).length, metin.length);
});

test('metin aynen geri okunur (baştaki ve sondaki boşluk hariç) ve hiçbir çubuk boş değildir', () => {
  for (const metin of [
    'Çığ, ŞÖFÖR ve İğne!',
    'https://avesis.yildiz.edu.tr/usakarya',
    'Merhaba 🙂',
    'mailto:a@b.com',
    '%50 Ω',
    'KN-3',
  ]) {
    assert.equal(cubuklariMetneCevir(metniCubuklaraCevir(metin)), metin);
    for (const { cubuklar } of kodla(metin).satirlar) for (const [yukari, asagi] of cubuklar) assert.ok(yukari + asagi > 0);
  }
});

test('Reed-Solomon söz verdiği kadar hatayı düzeltir', () => {
  for (const { blokBoyu, veriSayisi, yedekSayisi } of planlar) {
    for (let tekrar = 0; tekrar < 50; tekrar++) {
      const veri = Array.from({ length: veriSayisi + 1 }, () => 1 + rastgele(48));
      const blok = [...veri, ...yedekHesapla(veri, yedekSayisi)];
      const silintiSayisi = rastgele(yedekSayisi - SAGLAMA + 1);
      const hataSayisi = Math.floor((yedekSayisi - SAGLAMA - silintiSayisi) / 2);
      const yerler = new Set();
      while (yerler.size < silintiSayisi + hataSayisi) yerler.add(rastgele(blokBoyu));
      const bozuk = blok.slice();
      for (const yer of yerler) bozuk[yer] = (bozuk[yer] + 1 + rastgele(48)) % 49;
      assert.deepEqual(duzelt(bozuk, yedekSayisi, [...yerler].slice(0, silintiSayisi))?.blok, blok);
    }
  }
});

test('rastgele çubuklar geçerli kod sanılmaz', () => {
  let kabul = 0;
  for (const { blokBoyu, yedekSayisi } of planlar)
    for (let i = 0; i < 1500; i++)
      if (
        duzelt(
          Array.from({ length: blokBoyu }, () => 1 + rastgele(48)),
          yedekSayisi,
        )
      )
        kabul++;
  assert.ok(kabul <= 5, `${kabul} rastgele dizi kabul edildi`);
});

test('ödeme bilgisi kodlanıp geri okunur', () => {
  const iban = 'TR33 0006 1005 1978 6457 8413 26';
  const metin = odemeMetni({ iban, ad: 'Işıl Şahin', tutar: '150.50', aciklama: 'Kira' });
  assert.equal(metin, 'tr330006100519786457841326/ışıl şahin/150,50/kira');
  assert.deepEqual(odemeOku(metin), { iban, ad: 'IŞIL ŞAHİN', tutar: '150,50', aciklama: 'KİRA' });
  assert.ok(!ibanGecerli('TR33 0006 1005 1978 6457 8413 27'));
  assert.equal(odemeOku('https://www.yildiz.edu.tr'), null);
  assert.equal(odemeOku('tr330006100519786457841326/ali/abc'), null);
});

/** Üreticinin çıktısını gri resme çevirir. kirp(genislik, yukseklik) -> [üst, alt] yalnız o aralığı bırakır (UnitL). */
function temizResim(metin, secenek, kirp = (_, yukseklik) => [0, yukseklik]) {
  const olcek = 20;
  const { genislik, yukseklik, kutular } = yerlestir(kodla(metin, secenek));
  const [ust, alt] = kirp(genislik, yukseklik);
  const [en, boy] = [Math.round(genislik * olcek), Math.round((alt - ust) * olcek)];
  const gri = new Uint8Array(en * boy).fill(255);
  for (const [x, y, w, h] of kutular) {
    const [y0, y1] = [Math.max(0, Math.round((y - ust) * olcek)), Math.min(boy, Math.round((y + h - ust) * olcek))];
    for (let satir = y0; satir < y1; satir++) {
      gri.fill(0, satir * en + Math.round(x * olcek), satir * en + Math.round((x + w) * olcek));
    }
  }
  return coz(gri, en, boy)?.metin;
}

test('üretilen etiket temiz resimden okunur, hep aynı karakterli metinler dahil', () => {
  for (const karakter of 'a0fig9x.,/')
    for (const adet of [3, 20, 48, 80]) assert.equal(temizResim(karakter.repeat(adet)), karakter.repeat(adet));
  for (const metin of ['https://avesis.yildiz.edu.tr/usakarya', 'ğüşiöç çalışıyor', 'KN-3'])
    assert.equal(temizResim(metin), metin);
});

test('okuyucunun tanımadığı çubuk sayısıyla etiket üretilmez', () => {
  assert.throws(() => kodla('merhaba', { cubukSayisi: 13 }));
});

test('rastgele çubuklar denge kuralı sayesinde metne dönüşmez', () => {
  let kabul = 0;
  const { blokBoyu, veriSayisi, yedekSayisi } = planYap(8, 1);
  for (let i = 0; i < 300000; i++) {
    const sonuc = duzelt(
      Array.from({ length: blokBoyu }, () => 1 + rastgele(48)),
      yedekSayisi,
    );
    if (sonuc && blokTamamla(sonuc.blok.slice(0, veriSayisi), yedekSayisi).join() === sonuc.blok.join()) kabul++;
  }
  assert.ok(kabul <= 1, `${kabul} rastgele dizi kabul edildi`);
});

test('çok satırlı etiketin yalnız ara satırı görünüyorsa okunmaz', () => {
  // Ara satırı, tek başına geçerli bir "kn3" kodu olacak biçimde hazırlanmış en kötü durum
  const cubukSayisi = 18;
  const gizli = kodla('kn3', { cubukSayisi }).satirlar[0].cubuklar.map(([yukari, asagi]) => cubukKodu(yukari, asagi));
  const metin = 'a'.repeat(cubukSayisi) + cubuklariMetneCevir(gizli);
  const kod = kodla(metin, { cubukSayisi });
  assert.equal(kod.satirlar.length, 3);
  assert.deepEqual(
    kod.satirlar[1].cubuklar.map(([yukari, asagi]) => cubukKodu(yukari, asagi)),
    gizli,
  );
  assert.equal(temizResim(metin, { cubukSayisi }), metin);
  for (const pay of [0, 0.5, 1, 1.5, 2.5]) {
    const kirp = () => [KENAR_BOSLUGU + SATIR_ARALIGI - pay, KENAR_BOSLUGU + 2 * SATIR_ARALIGI - 1 + pay];
    assert.equal(temizResim(metin, { cubukSayisi }, kirp), undefined, 'pay ' + pay);
  }
});
