// Tam zincir: 3B sahneden robot kamerasının karesi çizilir, sitedeki çözücüyle okunur.
//   Önce depo kökünü http://localhost:8200/Udili/ adresinden sun, sonra:
//   node kaynak/testler/sim_tarayici.cjs <normal|los|parlama> <görev sayısı> <tohum>
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');

const [isik, gorevSayisi, tohum] = [process.argv[2], +process.argv[3], +process.argv[4]];
const BAYRAKLAR = [
  '--no-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
];

(async () => {
  const tarayici = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: BAYRAKLAR });
  const sayfa = await tarayici.newPage({ viewport: { width: 500, height: 400 } });
  sayfa.on('pageerror', (e) => console.log('HATA', e.message));
  await sayfa.goto('http://localhost:8200/Udili/demo/?seed=3&test');
  await sayfa.waitForFunction(() => window.__t);
  const sonuclar = [];
  for (let i = 1; i <= gorevSayisi; i++) {
    sonuclar.push(await sayfa.evaluate(([t, l]) => window.__t.run(t, l), [i * 31 + tohum, isik]));
    fs.writeFileSync(`sonuc_${isik}_${tohum}.json`, JSON.stringify(sonuclar));
  }
  await tarayici.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
