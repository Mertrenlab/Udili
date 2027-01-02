// Girdi (stdin): metin listesi. Çıktı: her metin için etiketin ölçüsü ve siyah dikdörtgenleri.
import fs from 'node:fs';
import { kodla, yerlestir } from '../udili/index.js';

const metinler = JSON.parse(fs.readFileSync(0, 'utf8'));
console.log(JSON.stringify(metinler.map((metin) => yerlestir(kodla(metin)))));
