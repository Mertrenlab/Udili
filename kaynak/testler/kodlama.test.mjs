// Kodlama, Reed-Solomon ve ödeme testleri:  node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUBUK_SAYILARI, EN_COK_SATIR, SIRALI_KODLAR } from '../udili/dil.js';
import { TABLOLAR, cubuklariMetneCevir, metniCubuklaraCevir } from '../udili/alfabe.js';
import { kodla } from '../udili/kodlayici.js';
import { ibanGecerli, odemeMetni, odemeOku } from '../udili/odeme.js';
import { planYap } from '../udili/plan.js';
import { SAGLAMA, duzelt, yedekHesapla } from '../udili/reedSolomon.js';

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

test('her metin aynen geri okunur ve hiçbir çubuk boş değildir', () => {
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
});
