// Sürüş ve görev mantığı testi: kamera yerine ideal izdüşüm kullanılır, çizim yoktur, hızlıdır.
//   node kaynak/testler/sim_cekirdek.mjs 60
import { CAM, World, etiketMetni, TAG } from '../../lib/sim.js';
import { cerceveOrani } from '../udili/cozucu.js';
import { kodla } from '../udili/kodlayici.js';

const gorevSayisi = +process.argv[2] || 40;
const ADIM = 0.02; // saniye
const KOSE_GURULTUSU = 0.4; // piksel

/** Robotun gerçek konumundan etiketin dört köşesinin görüntüdeki yeri; kod kadrajda değilse null. */
function idealOkuma(dunya, robot) {
  const nokta = robot.target;
  const metin = etiketMetni(nokta.id);
  const cerceve = cerceveOrani(kodla(metin).plan);
  const birim = TAG / Math.max(cerceve.genislik, cerceve.yukseklik);
  const [en, boy] = [cerceve.yariEn * birim, cerceve.yariBoy * birim];
  const [c, s] = [Math.cos(robot.th), Math.sin(robot.th)];
  const koseler = [
    [-en, boy],
    [en, boy],
    [en, -boy],
    [-en, -boy],
  ].map(([a, b]) => {
    const dx = nokta.x - nokta.ny * a - robot.x - CAM.f * c;
    const dy = nokta.y + nokta.nx * a - robot.y - CAM.f * s;
    const derinlik = dx * c + dy * s;
    return [
      CAM.w / 2 + (CAM.fx * (dx * s - dy * c)) / derinlik + dunya.r.n(KOSE_GURULTUSU),
      CAM.H / 2 - (CAM.fx * b) / derinlik + dunya.r.n(KOSE_GURULTUSU),
    ];
  });
  return koseler.every(([x]) => x > 0 && x < CAM.w) ? { metin, cerceve, koseler, duzeltilen: 0 } : null;
}

const t = { gorev: gorevSayisi, biten: 0, carpma: 0, okunmayan: 0, arizaBulunan: 0, arizaKacan: 0, yanlisAlarm: 0 };
const once = [];
const sonra = [];
for (let tohum = 1; tohum <= gorevSayisi; tohum++) {
  const dunya = new World(tohum);
  const arizali = dunya.kn.map((k) => k.add > 0);
  dunya.running = true;
  while (!dunya.done && dunya.t < 500) {
    dunya.step(ADIM);
    if (!dunya.pending) continue;
    const { screen, r } = dunya.pending;
    dunya.answer(screen ? { metin: dunya.msg, duzeltilen: 0 } : idealOkuma(dunya, r));
  }
  t.biten += dunya.done ? 1 : 0;
  t.carpma += dunya.d.contacts + dunya.y.contacts;
  dunya.kn.forEach((k, i) => {
    if (k.e0 === null) return t.okunmayan++;
    once.push(k.e0);
    sonra.push(k.e1);
    if (arizali[i]) k.bad ? t.arizaBulunan++ : t.arizaKacan++;
    else if (k.bad) t.yanlisAlarm++;
  });
}
const cm = (dizi) => ((dizi.reduce((a, b) => a + b, 0) / dizi.length) * 100).toFixed(1) + ' cm';
console.log({ ...t, hataOnce: cm(once), hataSonra: cm(sonra), enBuyukSonra: (Math.max(...sonra) * 100).toFixed(1) + ' cm' });
