// kamera_kareleri.py'nin ürettiği kareleri okur, koşul başına sonucu yazar.
import fs from 'node:fs';
import { coz } from '../udili/index.js';

const EN = 1280;
const BOY = 720;
const klasor = process.env.KARE_KLASORU ?? '/tmp/udili-kareler';
const liste = JSON.parse(fs.readFileSync(klasor + '/liste.json', 'utf8'));
const dosya = fs.openSync(klasor + '/kareler.gri');
const sonuclar = new Map();

liste.forEach(({ kosul, metin }, i) => {
  const gri = new Uint8Array(EN * BOY);
  fs.readSync(dosya, gri, 0, gri.length, i * gri.length);
  const baslangic = performance.now();
  const okunan = coz(gri, EN, BOY)?.metin ?? null;
  const s = sonuclar.get(kosul) ?? { kare: 0, dogru: 0, yanlis: 0, sure: 0 };
  s.kare++;
  s.sure += performance.now() - baslangic;
  if (okunan !== null) okunan === metin ? s.dogru++ : s.yanlis++;
  sonuclar.set(kosul, s);
});

const tablo = {};
for (const [kosul, s] of sonuclar) {
  tablo[kosul] = { kare: s.kare, 'doğru okunan': s.dogru, 'yanlış okunan': s.yanlis, 'ms/kare': Math.round(s.sure / s.kare) };
}
console.table(tablo);
