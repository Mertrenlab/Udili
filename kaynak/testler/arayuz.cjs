// Arayüz testi: sahte kamera görüntüsüyle okuyucu, üretici ve Android sayfası (Chrome içinde).
//   Önce depo kökünü http://localhost:8200/Udili/ adresinden sun.
const { execSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');

const KOK = 'http://localhost:8200/Udili/';
const ADRES = 'https://avesis.yildiz.edu.tr/usakarya';
const ODEME = 'tr330006100519786457841326/hasan yıldız/150,50';
const KLASOR = process.env.CIKTI ?? '/tmp/udili-arayuz';

/** Verilen metnin etiketini kameranın karşısında gösteren kısa bir video üretir. */
function kameraVideosu(metin, dosya) {
  const betik = `
import sys; sys.path.insert(0, ${JSON.stringify(__dirname)})
import numpy as np, kamera_kareleri as k
rng = np.random.default_rng(5); etiket = k.etiketleri_ciz([sys.argv[1]])[0]
for i in range(30):
    sys.stdout.buffer.write((k.arka_plan(rng) if i < 10 else k.kare_uret(etiket, (460, 20, 1.1, 0, 5, .3), rng)).tobytes())`;
  const kareler = spawnSync('python3', ['-c', betik, metin], { maxBuffer: 1e9 }).stdout;
  const secenek = [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'gray',
    '-s',
    '1280x720',
    '-r',
    '10',
    '-i',
    '-',
    '-pix_fmt',
    'yuv420p',
    dosya,
  ];
  spawnSync('ffmpeg', secenek, { input: kareler });
}

async function tarayiciAc(video) {
  const bayraklar = ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
  if (video) bayraklar.push('--use-file-for-fake-video-capture=' + video);
  const tarayici = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: bayraklar });
  const baglam = await tarayici.newContext({
    viewport: { width: 393, height: 800 },
    isMobile: true,
    hasTouch: true,
    permissions: ['camera'],
  });
  const sayfa = await baglam.newPage();
  sayfa.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
  return { tarayici, sayfa };
}

(async () => {
  fs.mkdirSync(KLASOR, { recursive: true });
  for (const [ad, metin] of [
    ['adres', ADRES],
    ['odeme', ODEME],
  ]) {
    const video = path.join(KLASOR, ad + '.y4m');
    kameraVideosu(metin, video);
    const { tarayici, sayfa } = await tarayiciAc(video);
    await sayfa.goto(KOK + 'okuyucu/');
    await sayfa.click('#go');
    await sayfa.waitForSelector('#res:not([hidden])', { timeout: 30000 });
    console.log(
      'okuyucu',
      ad,
      '->',
      await sayfa.textContent('#rt'),
      '|',
      await sayfa.textContent('#ri'),
      '|',
      await sayfa.getAttribute('#open', 'href'),
    );
    await sayfa.screenshot({ path: path.join(KLASOR, 'okuyucu_' + ad + '.png') });
    await tarayici.close();
  }
  // Android uygulamasının sayfası (kaynak/derle.py üretir); telefondaki köprü burada taklit edilir
  const android = path.join(__dirname, '../android/sayfa.html');
  if (fs.existsSync(android)) {
    const { tarayici, sayfa } = await tarayiciAc(path.join(KLASOR, 'adres.y4m'));
    await sayfa.addInitScript(() => (window.Android = { open() {}, copy: () => true, savePng: (ad) => ad + ' kaydedildi' }));
    await sayfa.goto(KOK + 'kaynak/android/sayfa.html');
    await sayfa.waitForSelector('#res:not([hidden])', { timeout: 30000 });
    console.log('android okuyucu ->', await sayfa.textContent('#rt'));
    await sayfa.click('#tMake');
    await sayfa.click('#save');
    console.log('android üretici ->', await sayfa.textContent('#info'));
    await tarayici.close();
  }
  const { tarayici, sayfa } = await tarayiciAc();
  await sayfa.goto(KOK + 'uretici/');
  for (const metin of ['yildiz.edu.tr', 'Türkçe: ğüşıöç İĞÜŞÖÇ', 'kn3', ODEME, 'x'.repeat(400)]) {
    await sayfa.fill('#txt', metin);
    console.log('üretici', metin.slice(0, 30), '->', await sayfa.textContent('#info'));
  }
  await sayfa.fill('#txt', ODEME);
  await sayfa.screenshot({ path: path.join(KLASOR, 'uretici_telefon.png') });
  await sayfa.setViewportSize({ width: 1280, height: 760 });
  await sayfa.fill('#txt', ADRES);
  await sayfa.screenshot({ path: path.join(KLASOR, 'uretici_masaustu.png') });
  await tarayici.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
