// kaynak/derle.py üretti. Okunacak kaynak: kaynak/udili/ (başlangıç: kaynak/KOD_REHBERI.md)
var UDili = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../udili/index.js
  var index_exports = {};
  __export(index_exports, {
    ciz: () => ciz,
    coz: () => coz2,
    griyeCevir: () => griyeCevir,
    harfTablosu: () => harfTablosu,
    ibanGecerli: () => ibanGecerli,
    kodla: () => kodla,
    odemeMetni: () => odemeMetni,
    odemeOku: () => odemeOku,
    svg: () => svg,
    yerlestir: () => yerlestir
  });

  // ../udili/dil.js
  var ORAN = 6;
  var CUBUK_SAYILARI = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40];
  var EN_COK_SATIR = 8;
  var GOVDE_KALINLIGI = 0.7;
  var CUBUK_KALINLIGI = 0.46;
  var YARIM_GOVDE = GOVDE_KALINLIGI / 2;
  var KENAR_BOSLUGU = 1.5;
  var SATIR_BOSLUGU = 1;
  var ILK_CUBUK = 1.5;
  var cubukX = (j) => ILK_CUBUK + j;
  var uGenisligi = (cubukSayisi) => cubukSayisi + 2;
  var SATIR_ARALIGI = 2 * (YARIM_GOVDE + ORAN) + SATIR_BOSLUGU;
  var GOVDE = { SOL: 1, SAG: 2 };
  var GOVDE_TIPLERI = [0, GOVDE.SOL, GOVDE.SAG, GOVDE.SOL | GOVDE.SAG];
  var govdeTipi = (satir, satirSayisi) => (satir === 0 ? GOVDE.SOL : 0) | (satir === satirSayisi - 1 ? GOVDE.SAG : 0);
  var cubukKodu = (yukari, asagi) => yukari * (ORAN + 1) + asagi;
  var yukariBoy = (kod) => Math.floor(kod / (ORAN + 1));
  var asagiBoy = (kod) => kod % (ORAN + 1);
  var BOYLAR = [1, 2, 3, 4, 5, 6];
  var SIRALI_KODLAR = [
    ...BOYLAR.map((boy) => cubukKodu(boy, 0)),
    ...BOYLAR.map((boy) => cubukKodu(0, boy)),
    ...BOYLAR.flatMap((yukari) => BOYLAR.map((asagi) => cubukKodu(yukari, asagi)))
  ];

  // ../udili/alfabe.js
  var KUCUK = [..."abcçdefgğhıijklmnoöprsştuüvyz", ..."qwx"];
  var BUYUK = [..."ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ", ..."QWX"];
  var RAKAM = [..."0123456789"];
  var ADRES_PARCALARI = [
    ".com.tr",
    ".edu.tr",
    ".gov.tr",
    ".com",
    ".org",
    ".net",
    ".html",
    "www.",
    "index",
    "https://",
    "https://www."
  ];
  var SEYREK_BASLAR = ["http://", "http://www.", "mailto:", "tel:"];
  var UNICODE = "unicode";
  var UNICODE_CUBUK = 4;
  var TABLOLAR = [
    [...KUCUK, ...RAKAM, " ", ...".,:/"],
    [...BUYUK, ...ADRES_PARCALARI, ..."-_?="],
    [...SEYREK_BASLAR, ...`&#%+@!()';~"*$<>[]{}|\\^€₺°`, UNICODE]
  ];
  var GECIS = SIRALI_KODLAR.at(-1);
  var BOSLUK = SIRALI_KODLAR[TABLOLAR[0].indexOf(" ")];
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
  function metniCubuklaraCevir(metin) {
    const parcalar = [...ADRES_PARCALARI, ...SEYREK_BASLAR].sort((a, b) => b.length - a.length);
    const kodlar = [];
    for (let i = 0; i < metin.length; ) {
      const girdi = parcalar.find((p) => metin.startsWith(p, i)) ?? String.fromCodePoint(metin.codePointAt(i));
      kodlar.push(...girdiCubuklari(girdi) ?? unicodeCubuklari(girdi));
      i += girdi.length;
    }
    return kodlar;
  }
  function cubuklariMetneCevir(kodlar) {
    const sira = (kod) => SIRALI_KODLAR.indexOf(kod);
    let metin = "";
    for (let i = 0; i < kodlar.length; i++) {
      let tablo = 0;
      while (kodlar[i] === GECIS) {
        tablo++;
        i++;
      }
      const girdi = TABLOLAR[tablo]?.[sira(kodlar[i])];
      if (girdi === void 0) return null;
      if (girdi !== UNICODE) {
        metin += girdi;
        continue;
      }
      if (i + UNICODE_CUBUK >= kodlar.length) return null;
      const sayi = kodlar.slice(i + 1, i + 1 + UNICODE_CUBUK).reduce((t, kod) => t * SIRALI_KODLAR.length + sira(kod), 0);
      if (sayi > 1114111) return null;
      metin += String.fromCodePoint(sayi);
      i += UNICODE_CUBUK;
    }
    return metin.trimEnd() || null;
  }

  // ../udili/cisim.js
  var gf49 = {
    boyut: 49,
    karakteristik: 7,
    topla: (p, q) => ((p / 7 | 0) + (q / 7 | 0)) % 7 * 7 + (p % 7 + q % 7) % 7,
    eksi: (p) => (7 - (p / 7 | 0)) % 7 * 7 + (7 - p % 7) % 7,
    hamCarp(p, q) {
      const [a, b, c, d] = [p / 7 | 0, p % 7, q / 7 | 0, q % 7];
      return (a * d + b * c) % 7 * 7 + (b * d + 3 * a * c) % 7;
    }
  };
  function tablolariKur(cisim) {
    const grup = cisim.boyut - 1;
    const us = new Uint8Array(2 * grup);
    const log = new Uint8Array(cisim.boyut);
    for (let alfa = 2; alfa < cisim.boyut; alfa++) {
      let x = 1;
      let mertebe = 0;
      do {
        us[mertebe] = us[mertebe + grup] = x;
        log[x] = mertebe++;
        x = cisim.hamCarp(x, alfa);
      } while (x !== 1);
      if (mertebe === grup) break;
    }
    return {
      boyut: cisim.boyut,
      karakteristik: cisim.karakteristik,
      topla: cisim.topla,
      eksi: cisim.eksi,
      cikar: (p, q) => cisim.topla(p, cisim.eksi(q)),
      carp: (p, q) => p && q ? us[log[p] + log[q]] : 0,
      tersi: (p) => us[grup - log[p]],
      alfaUssu: (e) => us[(e % grup + grup) % grup]
    };
  }
  var GF49 = tablolariKur(gf49);

  // ../udili/reedSolomon.js
  var SAGLAMA = 3;
  function degerlendir(katsayilar, x) {
    let y = 0;
    for (let i = katsayilar.length - 1; i >= 0; i--) y = GF49.topla(GF49.carp(y, x), katsayilar[i]);
    return y;
  }
  function yedekHesapla(veri, yedekSayisi) {
    let uretec = [1];
    for (let i = 0; i < yedekSayisi; i++) {
      const kok = GF49.eksi(GF49.alfaUssu(i));
      const yeni = [...uretec, 0];
      uretec.forEach((k, j) => yeni[j + 1] = GF49.topla(yeni[j + 1], GF49.carp(k, kok)));
      uretec = yeni;
    }
    const kalan = [...veri, ...new Array(yedekSayisi).fill(0)];
    for (let i = 0; i < veri.length; i++) {
      const kat = kalan[i];
      for (let j = 0; j <= yedekSayisi; j++) kalan[i + j] = GF49.cikar(kalan[i + j], GF49.carp(uretec[j], kat));
    }
    return kalan.slice(veri.length).map(GF49.eksi);
  }
  function blokTamamla(veri, yedekSayisi) {
    for (let denge = 1; denge < GF49.boyut; denge++) {
      const yedek = yedekHesapla([...veri, denge], yedekSayisi);
      if (yedek.every((y) => y !== 0)) return [...veri, denge, ...yedek];
    }
    throw new Error("Denge çubuğu bulunamadı");
  }
  function sendromlar(blok, yedekSayisi) {
    const tersSira = [...blok].reverse();
    return Array.from({ length: yedekSayisi }, (_, i) => degerlendir(tersSira, GF49.alfaUssu(i)));
  }
  function hataYeriPolinomu(S, silintiYerleri, n) {
    const { topla, cikar, carp, eksi, tersi, alfaUssu } = GF49;
    let silinti = [1];
    for (const yer of silintiYerleri) {
      const X = eksi(alfaUssu(n - 1 - yer));
      const yeni = [...silinti, 0];
      silinti.forEach((k, i) => yeni[i + 1] = topla(yeni[i + 1], carp(k, X)));
      silinti = yeni;
    }
    let lambda = silinti;
    let onceki = silinti;
    let derece = silintiYerleri.length;
    for (let r = silintiYerleri.length; r < S.length; r++) {
      let fark = 0;
      for (let i = 0; i < lambda.length && i <= r; i++) fark = topla(fark, carp(lambda[i], S[r - i]));
      onceki = [0, ...onceki];
      if (!fark) continue;
      const yeni = lambda.slice();
      while (yeni.length < onceki.length) yeni.push(0);
      onceki.forEach((k, i) => yeni[i] = cikar(yeni[i], carp(fark, k)));
      if (2 * derece <= r + silintiYerleri.length) {
        onceki = lambda.map((k) => carp(k, tersi(fark)));
        derece = r + 1 + silintiYerleri.length - derece;
      }
      lambda = yeni;
    }
    while (lambda.length > 1 && !lambda.at(-1)) lambda.pop();
    return lambda;
  }
  function duzelt(okunan, yedekSayisi, silintiler = []) {
    const { topla, carp, tersi, alfaUssu } = GF49;
    const n = okunan.length;
    const butce = yedekSayisi - SAGLAMA;
    if (silintiler.length > butce) return null;
    const S = sendromlar(okunan, yedekSayisi);
    if (S.every((s) => s === 0)) return { blok: okunan.slice(), duzeltilen: 0 };
    const lambda = hataYeriPolinomu(S, silintiler, n);
    const toplamHata = lambda.length - 1;
    const bilinmeyen = toplamHata - silintiler.length;
    if (bilinmeyen < 0 || 2 * bilinmeyen + silintiler.length > butce) return null;
    const yerler = [];
    for (let i = 0; i < n; i++) if (degerlendir(lambda, alfaUssu(-(n - 1 - i))) === 0) yerler.push(i);
    if (yerler.length !== toplamHata) return null;
    const omega = S.map((_, i) => {
      let t = 0;
      for (let j = 0; j < lambda.length && j <= i; j++) t = topla(t, carp(lambda[j], S[i - j]));
      return t;
    });
    const turev = lambda.slice(1).map((k, i) => {
      let t = 0;
      for (let tekrar = 0; tekrar < (i + 1) % GF49.karakteristik; tekrar++) t = topla(t, k);
      return t;
    });
    const blok = okunan.slice();
    for (const yer of yerler) {
      const X = alfaUssu(n - 1 - yer);
      const payda = degerlendir(turev, tersi(X));
      if (!payda) return null;
      blok[yer] = topla(blok[yer], carp(X, carp(degerlendir(omega, tersi(X)), tersi(payda))));
    }
    if (sendromlar(blok, yedekSayisi).some((s) => s !== 0)) return null;
    return { blok, duzeltilen: yerler.length };
  }

  // ../udili/plan.js
  var EN_COK_BLOK = 48;
  var DUZELTME_ORANI = 0.08;
  function planYap(cubukSayisi, satirSayisi) {
    const toplam = cubukSayisi * satirSayisi;
    let blokSayisi = Math.ceil(toplam / EN_COK_BLOK);
    while (toplam % blokSayisi) blokSayisi++;
    const blokBoyu = toplam / blokSayisi;
    const duzeltilebilir = Math.max(1, Math.round(blokBoyu * DUZELTME_ORANI));
    const yedekSayisi = SAGLAMA + 2 * duzeltilebilir;
    const veriSayisi = blokBoyu - 1 - yedekSayisi;
    if (veriSayisi < 1) return null;
    return {
      cubukSayisi,
      satirSayisi,
      blokSayisi,
      blokBoyu,
      veriSayisi,
      // blok başına metin çubuğu
      yedekSayisi,
      // blok başına yedek çubuk
      duzeltilebilir,
      // blok başına, yeri bilinmeyen yanlış çubuk
      kapasite: veriSayisi * blokSayisi
    };
  }
  var etiketBoyutu = ({ cubukSayisi, satirSayisi }) => ({
    genislik: uGenisligi(cubukSayisi) + GOVDE_KALINLIGI + 2 * KENAR_BOSLUGU,
    yukseklik: satirSayisi * SATIR_ARALIGI - SATIR_BOSLUGU + 2 * KENAR_BOSLUGU
  });
  function planSec(gereken, { cubukSayisi } = {}) {
    if (cubukSayisi && !CUBUK_SAYILARI.includes(cubukSayisi))
      throw new Error("Çubuk sayısı şunlardan biri olmalı: " + CUBUK_SAYILARI.join(", "));
    let secilen = null;
    let enKucuk = Infinity;
    for (const c of cubukSayisi ? [cubukSayisi] : CUBUK_SAYILARI) {
      for (let s = 1; s <= EN_COK_SATIR; s++) {
        const plan = planYap(c, s);
        if (!plan || plan.kapasite < gereken) continue;
        const { genislik, yukseklik } = etiketBoyutu(plan);
        const kenar = Math.max(genislik, yukseklik) + 1e-3 * c * s;
        if (kenar < enKucuk) [enKucuk, secilen] = [kenar, plan];
        break;
      }
    }
    return secilen;
  }

  // ../udili/kodlayici.js
  function kodla(metin, secenek = {}) {
    const yazilacak = metin.trim();
    if (!yazilacak) throw new Error("Metin boş");
    const veri = metniCubuklaraCevir(yazilacak);
    const plan = planSec(veri.length, secenek);
    if (!plan) throw new Error("Metin çok uzun, sığmıyor");
    while (veri.length < plan.kapasite) veri.push(BOSLUK);
    const bloklar = Array.from(
      { length: plan.blokSayisi },
      (_, b) => blokTamamla(
        veri.filter((_2, i) => i % plan.blokSayisi === b),
        plan.yedekSayisi
      )
    );
    const cubuklar = [];
    for (let i = 0; i < plan.blokBoyu; i++) for (const blok of bloklar) cubuklar.push(blok[i]);
    const satirlar = Array.from({ length: plan.satirSayisi }, (_, s) => ({
      govde: govdeTipi(s, plan.satirSayisi),
      cubuklar: cubuklar.slice(s * plan.cubukSayisi, (s + 1) * plan.cubukSayisi).map((kod) => [yukariBoy(kod), asagiBoy(kod)])
    }));
    return { metin: yazilacak, plan, satirlar };
  }
  function yerlestir({ plan, satirlar }) {
    const sag = uGenisligi(plan.cubukSayisi);
    const x0 = KENAR_BOSLUGU + YARIM_GOVDE;
    const kutular = [];
    satirlar.forEach(({ govde, cubuklar }, s) => {
      const ufuk = KENAR_BOSLUGU + ORAN + YARIM_GOVDE + s * SATIR_ARALIGI;
      const ust = ufuk - YARIM_GOVDE - ORAN;
      const sinirBoyu = (cikintili) => ORAN + GOVDE_KALINLIGI + (cikintili ? 1 : 0);
      kutular.push([x0 - YARIM_GOVDE, ufuk - YARIM_GOVDE, sag + GOVDE_KALINLIGI, GOVDE_KALINLIGI]);
      kutular.push([x0 - YARIM_GOVDE, ust, GOVDE_KALINLIGI, sinirBoyu(govde & GOVDE.SOL)]);
      kutular.push([x0 + sag - YARIM_GOVDE, ust, GOVDE_KALINLIGI, sinirBoyu(govde & GOVDE.SAG)]);
      cubuklar.forEach(([yukari, asagi], j) => {
        const ustUc = yukari ? YARIM_GOVDE + yukari : 0;
        const altUc = asagi ? YARIM_GOVDE + asagi : 0;
        kutular.push([x0 + cubukX(j) - CUBUK_KALINLIGI / 2, ufuk - ustUc, CUBUK_KALINLIGI, ustUc + altUc]);
      });
    });
    return { ...etiketBoyutu(plan), kutular };
  }
  function svgCiz(kod) {
    const { genislik, yukseklik, kutular } = yerlestir(kod);
    const f = (v) => +v.toFixed(3);
    const yol = kutular.map(([x, y, en, boy]) => `M${f(x)} ${f(y)}h${f(en)}v${f(boy)}h${f(-en)}z`).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(genislik)} ${f(yukseklik)}" shape-rendering="geometricPrecision"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="${yol}"/></svg>`;
  }
  function tuvaleCiz(tuval, kod, olcek) {
    const { genislik, yukseklik, kutular } = yerlestir(kod);
    const cizim = tuval.getContext("2d");
    tuval.width = Math.round(genislik * olcek);
    tuval.height = Math.round(yukseklik * olcek);
    cizim.fillStyle = "#fff";
    cizim.fillRect(0, 0, tuval.width, tuval.height);
    cizim.fillStyle = "#000";
    for (const [x, y, en, boy] of kutular) {
      const [sol, ust] = [Math.round(x * olcek), Math.round(y * olcek)];
      cizim.fillRect(sol, ust, Math.round((x + en) * olcek) - sol, Math.round((y + boy) * olcek) - ust);
    }
  }

  // ../udili/goruntu.js
  function griyeCevir(rgba, en, boy) {
    const gri = new Uint8Array(en * boy);
    for (let i = 0, j = 0; i < gri.length; i++, j += 4) gri[i] = 77 * rgba[j] + 150 * rgba[j + 1] + 29 * rgba[j + 2] >> 8;
    return gri;
  }
  function ornekle({ veri, en, boy }, [x, y]) {
    if (!(x >= 0 && y >= 0 && x < en - 1 && y < boy - 1)) return -1;
    const [x0, y0] = [x | 0, y | 0];
    const [sag, alt] = [x - x0, y - y0];
    const i = y0 * en + x0;
    const ust = veri[i] * (1 - sag) + veri[i + 1] * sag;
    const altSatir = veri[i + en] * (1 - sag) + veri[i + en + 1] * sag;
    return ust * (1 - alt) + altSatir * alt;
  }
  function esikle({ veri, en, boy }, yaricap, pay) {
    const w = en + 1;
    const toplam = new Uint32Array(w * (boy + 1));
    for (let y = 0; y < boy; y++) {
      let satir = 0;
      for (let x = 0; x < en; x++) {
        satir += veri[y * en + x];
        toplam[(y + 1) * w + x + 1] = toplam[y * w + x + 1] + satir;
      }
    }
    const koyu = new Uint8Array(en * boy);
    for (let y = 0; y < boy; y++) {
      const [y0, y1] = [Math.max(0, y - yaricap), Math.min(boy, y + yaricap + 1)];
      for (let x = 0; x < en; x++) {
        const x0 = Math.max(0, x - yaricap);
        const x1 = Math.min(en, x + yaricap + 1);
        const ortalama = (toplam[y1 * w + x1] - toplam[y0 * w + x1] - toplam[y1 * w + x0] + toplam[y0 * w + x0]) / ((x1 - x0) * (y1 - y0));
        if (veri[y * en + x] < ortalama * (1 - pay) - 2) koyu[y * en + x] = 1;
      }
    }
    return koyu;
  }
  function bolgeleriBul(koyu, en, boy, enKucukBoy) {
    const bas = [];
    const son = [];
    const satirNo = [];
    const ata = [];
    const kok = (i) => {
      while (ata[i] !== i) i = ata[i] = ata[ata[i]];
      return i;
    };
    let oncekiSatir = 0;
    for (let y = 0; y < boy; y++) {
      const buSatir = bas.length;
      let aday = oncekiSatir;
      for (let x = 0; x < en; ) {
        if (!koyu[y * en + x]) {
          x++;
          continue;
        }
        const x0 = x;
        while (x < en && koyu[y * en + x]) x++;
        const no = bas.length;
        bas.push(x0);
        son.push(x - 1);
        satirNo.push(y);
        ata.push(no);
        while (aday < buSatir && son[aday] < x0 - 1) aday++;
        for (let q = aday; q < buSatir && bas[q] <= x; q++) {
          const [a, b] = [kok(q), kok(no)];
          if (a !== b) ata[Math.max(a, b)] = Math.min(a, b);
        }
      }
      oncekiSatir = buSatir;
    }
    const bolgeler = /* @__PURE__ */ new Map();
    for (let i = 0; i < bas.length; i++) {
      const k = kok(i);
      if (!bolgeler.has(k)) bolgeler.set(k, { noktalar: [], alan: 0, sol: en, sag: 0, ust: boy, alt: 0 });
      const b = bolgeler.get(k);
      b.noktalar.push([bas[i], satirNo[i]], [son[i], satirNo[i]]);
      b.alan += son[i] - bas[i] + 1;
      b.sol = Math.min(b.sol, bas[i]);
      b.sag = Math.max(b.sag, son[i]);
      b.ust = Math.min(b.ust, satirNo[i]);
      b.alt = Math.max(b.alt, satirNo[i]);
    }
    return [...bolgeler.values()].map(({ noktalar, alan, sol, sag, ust, alt }) => ({ noktalar, alan, en: sag - sol + 1, boy: alt - ust + 1 })).filter((b) => Math.max(b.en, b.boy) > enKucukBoy);
  }
  var uzaklik = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function disbukeyZarf(noktalar) {
    const sirali = noktalar.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const donus = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const yarim = (liste) => {
      const zincir = [];
      for (const n of liste) {
        while (zincir.length > 1 && donus(zincir.at(-2), zincir.at(-1), n) <= 0) zincir.pop();
        zincir.push(n);
      }
      return zincir.slice(0, -1);
    };
    return [...yarim(sirali), ...yarim(sirali.reverse())];
  }
  function sadelestir(cokgen, hosgoru) {
    const enUzak = (p) => cokgen.reduce((eniyi, q, i) => uzaklik(p, q) > uzaklik(p, cokgen[eniyi]) ? i : eniyi, 0);
    const a = enUzak(cokgen[0]);
    const b = enUzak(cokgen[a]);
    const dizi = [...cokgen.slice(a), ...cokgen.slice(0, a)];
    const orta = (b - a + cokgen.length) % cokgen.length;
    const indir = (parca) => {
      if (parca.length < 3) return parca.slice(0, -1);
      const [s, t] = [parca[0], parca.at(-1)];
      const boy = uzaklik(s, t) || 1;
      let enBuyuk = -1;
      let yer = 0;
      for (let i = 1; i < parca.length - 1; i++) {
        const d = Math.abs((t[0] - s[0]) * (parca[i][1] - s[1]) - (t[1] - s[1]) * (parca[i][0] - s[0])) / boy;
        if (d > enBuyuk) [enBuyuk, yer] = [d, i];
      }
      return enBuyuk > hosgoru ? [...indir(parca.slice(0, yer + 1)), ...indir(parca.slice(yer))] : [s];
    };
    return [...indir(dizi.slice(0, orta + 1)), ...indir([...dizi.slice(orta), dizi[0]])];
  }
  function kesisim(a, b, c, d) {
    const [x, y, u, v] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
    const payda = x * v - y * u;
    if (Math.abs(payda) < 1e-9) return null;
    const t = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / payda;
    return [a[0] + t * x, a[1] + t * y];
  }
  function denklemCoz(M) {
    const n = M.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      if (Math.abs(M[p][i]) < 1e-12) return null;
      [M[i], M[p]] = [M[p], M[i]];
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const kat = M[r][i] / M[i][i];
        if (kat) for (let c = i; c <= n; c++) M[r][c] -= kat * M[i][c];
      }
    }
    return M.map((satir, i) => satir[n] / satir[i]);
  }
  function enKucukKareler(satirlar, hedefler, tutucu = []) {
    const n = satirlar[0].length;
    const M = Array.from({ length: n }, () => new Float64Array(n + 1));
    satirlar.forEach((s, k) => {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) M[i][j] += s[i] * s[j];
        M[i][n] += s[i] * hedefler[k];
      }
    });
    for (let i = 0; i < n; i++) M[i][i] += tutucu[i] ?? 0;
    return denklemCoz(M);
  }
  function homografiBul(model, goruntu) {
    const n = goruntu.length;
    const mx = goruntu.reduce((t, p) => t + p[0], 0) / n;
    const my = goruntu.reduce((t, p) => t + p[1], 0) / n;
    const olcek = n / (goruntu.reduce((t, p) => t + uzaklik(p, [mx, my]), 0) || 1);
    const MODEL_OLCEGI = 1 / 20;
    const satirlar = [];
    const hedefler = [];
    model.forEach(([X, Y], i) => {
      const [x, y] = [X * MODEL_OLCEGI, Y * MODEL_OLCEGI];
      const [u, v] = [(goruntu[i][0] - mx) * olcek, (goruntu[i][1] - my) * olcek];
      satirlar.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]);
      hedefler.push(u, v);
    });
    const h = enKucukKareler(satirlar, hedefler);
    if (!h) return null;
    const k = MODEL_OLCEGI;
    return [
      k * (h[0] / olcek + mx * h[6]),
      k * (h[1] / olcek + mx * h[7]),
      h[2] / olcek + mx,
      k * (h[3] / olcek + my * h[6]),
      k * (h[4] / olcek + my * h[7]),
      h[5] / olcek + my,
      k * h[6],
      k * h[7],
      1
    ];
  }
  function tasi(H, x, y) {
    const w = H[6] * x + H[7] * y + H[8];
    return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
  }
  function geriTasi(H, [px, py]) {
    const [a, b, c] = [H[0] - px * H[6], H[1] - px * H[7], px * H[8] - H[2]];
    const [d, e, f] = [H[3] - py * H[6], H[4] - py * H[7], py * H[8] - H[5]];
    const payda = a * e - b * d;
    return [(c * e - b * f) / payda, (a * f - c * d) / payda];
  }
  function medyan(sayilar) {
    return sayilar.slice().sort((a, b) => a - b)[sayilar.length >> 1];
  }

  // ../udili/cubukOlcer.js
  var ORNEK = 6;
  var BASLANGIC = 0.2;
  var [YUKARI, ASAGI] = [0, 1];
  var PROFIL_UZUNLUGU = Math.round((ORAN + 0.35 - BASLANGIC) * ORNEK);
  var ornekYeri = (i) => BASLANGIC + (i + 0.5) / ORNEK;
  var IDEAL = Array.from(
    { length: ORAN + 1 },
    (_, boy) => Float64Array.from({ length: PROFIL_UZUNLUGU }, (_2, i) => boy ? 1 / (1 + Math.exp((ornekYeri(i) - boy) / 0.09)) : 0)
  );
  function profilleriCikar(goruntu, H, cubukSayisi, ufuk) {
    const bak = (x, y) => ornekle(goruntu, tasi(H, x, y));
    const ufukKoyulugu = Array.from({ length: cubukSayisi + 1 }, (_, j) => bak(j + 1, ufuk));
    if (ufukKoyulugu.some((v) => v < 0)) return null;
    const profiller = [];
    for (let j = 0; j < cubukSayisi; j++) {
      const x = cubukX(j);
      const ikiYon = [new Float64Array(PROFIL_UZUNLUGU), new Float64Array(PROFIL_UZUNLUGU)];
      let zeminToplami = 0;
      let gorunen = 0;
      for (const yon of [YUKARI, ASAGI]) {
        for (let i = 0; i < PROFIL_UZUNLUGU; i++) {
          const y = ufuk + (yon === YUKARI ? 1 : -1) * (YARIM_GOVDE + ornekYeri(i));
          const [c1, c2, sol, sag] = [bak(x - 0.09, y), bak(x + 0.09, y), bak(x - 0.5, y), bak(x + 0.5, y)];
          if (Math.min(c1, c2, sol, sag) < 0) {
            ikiYon.eksik = true;
            continue;
          }
          const zemin = (sol + sag) / 2;
          zeminToplami += zemin;
          gorunen++;
          ikiYon[yon][i] = zemin - (c1 + c2) / 2;
        }
      }
      if (!gorunen) return null;
      const siyah = (ufukKoyulugu[j] + ufukKoyulugu[j + 1]) / 2;
      const kontrast = Math.max(12, zeminToplami / gorunen - siyah);
      for (const p of ikiYon) for (let i = 0; i < PROFIL_UZUNLUGU; i++) p[i] /= kontrast;
      profiller.push(ikiYon);
    }
    return profiller;
  }
  function kabaBoy(profil) {
    const tepe = Math.max(...profil);
    if (tepe < 0.2) return 0;
    const alan = profil.reduce((t, v) => t + Math.max(0, v), 0);
    return Math.min(ORAN, Math.round(BASLANGIC + alan / tepe / ORNEK));
  }
  var komsular = (satir, j, yon) => [IDEAL[satir[j - 1]?.[yon] ?? 0], IDEAL[satir[j + 1]?.[yon] ?? 0]];
  function modelOturt(satirlar, boylar) {
    let [aa, ab, bb, ay, by] = [1e-6, 0, 0.01, 0, 0];
    satirlar.forEach(
      (satir, s) => satir.forEach((ikiYon, j) => {
        for (const yon of [YUKARI, ASAGI]) {
          const kendi = IDEAL[boylar[s][j][yon]];
          const [sol, sag] = komsular(boylar[s], j, yon);
          for (let i = 0; i < PROFIL_UZUNLUGU; i++) {
            const komsu = sol[i] + sag[i];
            aa += kendi[i] * kendi[i];
            ab += kendi[i] * komsu;
            bb += komsu * komsu;
            ay += kendi[i] * ikiYon[yon][i];
            by += komsu * ikiYon[yon][i];
          }
        }
      })
    );
    const payda = aa * bb - ab * ab;
    const A = Math.max(0.08, (ay * bb - by * ab) / payda);
    const B = Math.max(-0.6 * A, Math.min(0.1 * A, (by * aa - ay * ab) / payda));
    return { A, B };
  }
  function kareHata(profil, boy, [sol, sag], { A, B }) {
    const kendi = IDEAL[boy];
    let hata = 0;
    for (let i = 0; i < PROFIL_UZUNLUGU; i++) hata += (profil[i] - A * kendi[i] - B * (sol[i] + sag[i])) ** 2;
    return hata;
  }
  function boylariOlc(satirlar) {
    const boylar = satirlar.map((satir) => satir.map((ikiYon) => ikiYon.map((p) => kabaBoy(p))));
    const guven = satirlar.map((satir) => satir.map(() => 0));
    for (let tur = 0; tur < 5; tur++) {
      const model = modelOturt(satirlar, boylar);
      let degisen = 0;
      satirlar.forEach(
        (satir, s) => satir.forEach((ikiYon, j) => {
          const secim = [YUKARI, ASAGI].map((yon) => {
            const h = IDEAL.map((_, boy2) => kareHata(ikiYon[yon], boy2, komsular(boylar[s], j, yon), model));
            const boy = h.indexOf(Math.min(...h));
            const ikinci = Math.min(...h.filter((_, b) => b !== boy));
            return { boy, fark: (ikinci - h[boy]) / (model.A * model.A * ORNEK), birEksigi: h[1] - h[0] };
          });
          if (!secim[YUKARI].boy && !secim[ASAGI].boy) {
            const yon = secim[YUKARI].birEksigi < secim[ASAGI].birEksigi ? YUKARI : ASAGI;
            secim[yon] = { boy: 1, fark: 0 };
          }
          for (const yon of [YUKARI, ASAGI]) {
            if (boylar[s][j][yon] !== secim[yon].boy) degisen++;
            boylar[s][j][yon] = secim[yon].boy;
          }
          guven[s][j] = ikiYon.eksik ? 0 : Math.min(secim[YUKARI].fark, secim[ASAGI].fark);
        })
      );
      if (!degisen && tur) break;
    }
    return { boylar, guven };
  }
  function aciklananOran(satirlar, boylar) {
    const model = modelOturt(satirlar, boylar);
    let kalan = 0;
    let toplam = 1e-9;
    satirlar.forEach(
      (satir, s) => satir.forEach((ikiYon, j) => {
        if (ikiYon.eksik) return;
        for (const yon of [YUKARI, ASAGI]) {
          kalan += kareHata(ikiYon[yon], boylar[s][j][yon], komsular(boylar[s], j, yon), model);
          for (const v of ikiYon[yon]) toplam += v * v;
        }
      })
    );
    return 1 - kalan / toplam;
  }

  // ../udili/inceAyar.js
  var ARAMA = 0.42;
  var ADIM = 14;
  function kenarAra(bak, x, y, dx, dy) {
    const yer = (i2) => -ARAMA + 2 * ARAMA * i2 / ADIM;
    const v = Array.from({ length: ADIM + 1 }, (_, i2) => bak(x + dx * yer(i2), y + dy * yer(i2)));
    if (v.some((d) => d < 0)) return void 0;
    const koyu = Math.min(...v.slice(0, 3));
    const acik = Math.max(...v.slice(-3));
    if (acik - koyu < 14) return void 0;
    const esik = (koyu + acik) / 2;
    const i = v.findIndex((d, k) => k < ADIM && d < esik && v[k + 1] >= esik);
    return i < 0 ? void 0 : yer(i + (esik - v[i]) / (v[i + 1] - v[i]));
  }
  function inceAyar(goruntu, H, cubukSayisi, satirlar, uclar = []) {
    const bak = (x, y) => ornekle(goruntu, tasi(H, x, y));
    const sag = uGenisligi(cubukSayisi);
    const yatay = [];
    const dusey = [];
    const ekle = (liste, x, y, ...kaymalar) => {
      if (kaymalar.every((k) => k !== void 0)) liste.push([x, y, kaymalar.reduce((a, b) => a + b, 0) / kaymalar.length]);
    };
    const eksi = (k) => k === void 0 ? void 0 : -k;
    for (const { y: ufuk, govde } of satirlar) {
      for (const [x, cikinti] of [
        [0, govde & GOVDE.SOL],
        [sag, govde & GOVDE.SAG]
      ]) {
        for (const pay of [0.25, 0.5, 0.75]) {
          const y = ufuk + YARIM_GOVDE + ORAN * pay;
          ekle(yatay, x, y, kenarAra(bak, x + YARIM_GOVDE, y, 1, 0), eksi(kenarAra(bak, x - YARIM_GOVDE, y, -1, 0)));
        }
        const ust = ufuk + YARIM_GOVDE + ORAN;
        const alt = ufuk - YARIM_GOVDE - 1;
        ekle(dusey, x, ust, kenarAra(bak, x, ust, 0, 1));
        if (cikinti) ekle(dusey, x, alt, eksi(kenarAra(bak, x, alt, 0, -1)));
      }
      for (let j = 0; j <= cubukSayisi; j++) {
        const x = j === 0 ? 0.75 : j === cubukSayisi ? sag - 0.75 : j + 1;
        ekle(dusey, x, ufuk, kenarAra(bak, x, ufuk + YARIM_GOVDE, 0, 1), eksi(kenarAra(bak, x, ufuk - YARIM_GOVDE, 0, -1)));
      }
    }
    for (const [x, y, yon] of uclar) {
      const kayma = kenarAra(bak, x, y, 0, yon);
      ekle(dusey, x, y, yon > 0 ? kayma : eksi(kayma));
    }
    const ortaY = (satirlar[0].y + satirlar.at(-1).y) / 2;
    const yariBoy = Math.max(ORAN, (satirlar[0].y - satirlar.at(-1).y) / 2);
    const terimler = (x, y) => {
      const [u, v] = [2 * x / sag - 1, (y - ortaY) / yariBoy];
      return [1, u, v, u * v];
    };
    const kaymaBul = (olcumler) => {
      if (olcumler.length < 4) return null;
      const w = enKucukKareler(
        olcumler.map(([x, y]) => terimler(x, y)),
        olcumler.map((o) => o[2]),
        [1e-6, 0.05, 0.05, 0.05]
      );
      return w && ((x, y) => terimler(x, y).reduce((t, d, i) => t + d * w[i], 0));
    };
    const [kaymaX, kaymaY] = [kaymaBul(yatay), kaymaBul(dusey)];
    if (!kaymaX || !kaymaY) return H;
    const model = [];
    const hedef = [];
    for (const { y: ufuk } of satirlar) {
      for (const x of [0, sag / 2, sag]) {
        for (const y of [ufuk - ORAN, ufuk, ufuk + ORAN]) {
          model.push([x, y]);
          hedef.push(tasi(H, x + kaymaX(x, y), y + kaymaY(x, y)));
        }
      }
    }
    return homografiBul(model, hedef) ?? H;
  }

  // ../udili/uBulucu.js
  var EN_AZ_KONTRAST = 14;
  var EN_AZ_UYUM = 0.8;
  var EN_KISA_KENAR = 0.03;
  var EN_COK_EGIKLIK = 1.8;
  function disKoseler(cubukSayisi, govde) {
    const sag = uGenisligi(cubukSayisi) + YARIM_GOVDE;
    const ust = YARIM_GOVDE + ORAN;
    const alt = (cikintili) => -YARIM_GOVDE - (cikintili ? 1 : 0);
    return [
      [-YARIM_GOVDE, ust],
      [sag, ust],
      [sag, alt(govde & GOVDE.SAG)],
      [-YARIM_GOVDE, alt(govde & GOVDE.SOL)]
    ];
  }
  function dortgenOrani(k) {
    for (let i = 0; i < 4; i++) {
      const [a, b, c] = [k[i], k[(i + 1) % 4], k[(i + 2) % 4]];
      if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return 0;
    }
    const [ust, sag, alt, sol] = [0, 1, 2, 3].map((i) => uzaklik(k[i], k[(i + 1) % 4]));
    const benzer = (p, q, kat) => p / q < kat && q / p < kat;
    return benzer(ust, alt, 2) && benzer(sol, sag, 2) ? (sol + sag) / (ust + alt) : 0;
  }
  function uyumOlc(goruntu, H, cubukSayisi, govde) {
    const bak = (x, y) => ornekle(goruntu, tasi(H, x, y));
    const sag = uGenisligi(cubukSayisi);
    const yakin = YARIM_GOVDE + 0.5;
    const koyu = [];
    const acik = [bak(-1, 1), bak(sag + 1, 1)];
    for (let j = 0; j <= cubukSayisi; j++) {
      const araX = j === 0 ? 0.75 : j === cubukSayisi ? sag - 0.75 : j + 1;
      koyu.push(bak(araX, 0));
      acik.push(bak(araX, yakin), bak(araX, -yakin));
    }
    for (const pay of [0.3, 0.6, 0.9]) koyu.push(bak(0, YARIM_GOVDE + ORAN * pay), bak(sag, YARIM_GOVDE + ORAN * pay));
    const solCikinti = bak(0, -yakin);
    const sagCikinti = bak(sag, -yakin);
    (govde & GOVDE.SOL ? koyu : acik).push(solCikinti);
    (govde & GOVDE.SAG ? koyu : acik).push(sagCikinti);
    if (koyu.some((v) => v < 0) || acik.filter((v) => v < 0).length > 2) return 0;
    const [koyuOrta, acikOrta] = [medyan(koyu), medyan(acik)];
    if (acikOrta - koyuOrta < EN_AZ_KONTRAST) return 0;
    const esik = (koyuOrta + acikOrta) / 2;
    if (solCikinti < esik !== !!(govde & GOVDE.SOL) || sagCikinti < esik !== !!(govde & GOVDE.SAG)) return 0;
    let tutan = koyu.filter((v) => v < esik).length + acik.filter((v) => v > esik).length;
    const cikintiAlti = [bak(0, -YARIM_GOVDE - 1.5), bak(sag, -YARIM_GOVDE - 1.5)];
    tutan += cikintiAlti.filter((v) => v > esik || v < 0).length;
    const inceEsik = (esik + acikOrta) / 2;
    for (let j = 0; j < cubukSayisi; j++) {
      if (Math.min(bak(cubukX(j), yakin), bak(cubukX(j), -yakin)) < inceEsik) tutan++;
    }
    return tutan / (koyu.length + acik.length + cikintiAlti.length + cubukSayisi);
  }
  function altKose(goruntu, kose, asagi, ice, birim) {
    const bak = (boy, derinlik) => ornekle(goruntu, [
      kose[0] + asagi[0] * boy + ice[0] * derinlik * birim,
      kose[1] + asagi[1] * boy + ice[1] * derinlik * birim
    ]);
    const cizgi = (boy) => (bak(boy, YARIM_GOVDE - 0.12) + bak(boy, YARIM_GOVDE) + bak(boy, YARIM_GOVDE + 0.12)) / 3;
    const ornekler = [0.5, 1, 1.5, 2, 2.5].map((b) => b * birim);
    const koyu = medyan(ornekler.map(cizgi));
    const acik = medyan(ornekler.map((boy) => bak(boy, GOVDE_KALINLIGI + 0.4)));
    if (koyu < 0 || acik - koyu < EN_AZ_KONTRAST) return null;
    for (let boy = 2.5 * birim; boy < 16 * birim; boy += 0.5) {
      const v = cizgi(boy);
      if (v < 0 || v > (koyu + acik) / 2) return [kose[0] + asagi[0] * boy, kose[1] + asagi[1] * boy];
    }
    return null;
  }
  function* olasiUstKenarlar(zarf, cevre, hosgoru) {
    const kose = sadelestir(zarf, Math.max(1, cevre * hosgoru));
    const kenarlar = kose.map((a, i) => ({ a, b: kose[(i + 1) % kose.length] })).filter(({ a, b }) => uzaklik(a, b) > cevre * EN_KISA_KENAR);
    const n = kenarlar.length;
    if (n < 3) return;
    const boy = (i) => uzaklik(kenarlar[i].a, kenarlar[i].b);
    const yon = (a, b) => [(b[0] - a[0]) / uzaklik(a, b), (b[1] - a[1]) / uzaklik(a, b)];
    const uzundanKisaya = kenarlar.map((_, i) => i).sort((i, j) => boy(j) - boy(i));
    for (const i of uzundanKisaya.slice(0, 4)) {
      const [ust, sol, sag] = [kenarlar[i], kenarlar[(i + n - 1) % n], kenarlar[(i + 1) % n]];
      const solUst = kesisim(sol.a, sol.b, ust.a, ust.b);
      const sagUst = kesisim(ust.a, ust.b, sag.a, sag.b);
      if (solUst && sagUst)
        yield { solUst, sagUst, solAsagi: yon(sol.b, sol.a), sagAsagi: yon(sag.a, sag.b), ice: yon(solUst, sagUst) };
    }
  }
  function dortKose(goruntu, { solUst, sagUst, solAsagi, sagAsagi, ice }, cubukSayisi) {
    const birim = uzaklik(solUst, sagUst) / (uGenisligi(cubukSayisi) + GOVDE_KALINLIGI);
    const solAlt = altKose(goruntu, solUst, solAsagi, ice, birim);
    const sagAlt = solAlt && altKose(goruntu, sagUst, sagAsagi, [-ice[0], -ice[1]], birim);
    if (!sagAlt) return null;
    const koseler = [solUst, sagUst, sagAlt, solAlt];
    const beklenen = (ORAN + GOVDE_KALINLIGI + 0.5) / (uGenisligi(cubukSayisi) + GOVDE_KALINLIGI);
    const egiklik = dortgenOrani(koseler) / beklenen;
    return egiklik > 1 / EN_COK_EGIKLIK && egiklik < EN_COK_EGIKLIK ? koseler : null;
  }
  function yerindeU(goruntu, cubukSayisi, koseTahmini) {
    let eniyi = null;
    for (const govde of GOVDE_TIPLERI) {
      const koseler = koseTahmini(disKoseler(cubukSayisi, govde));
      const H = homografiBul(disKoseler(cubukSayisi, govde), koseler);
      const uyum = H ? uyumOlc(goruntu, H, cubukSayisi, govde) : 0;
      if (uyum > EN_AZ_UYUM && uyum > (eniyi?.uyum ?? 0)) eniyi = { cubukSayisi, govde, koseler, uyum };
    }
    return eniyi;
  }
  function uAdaylari(goruntu, bolge) {
    const zarf = disbukeyZarf(bolge.noktalar);
    const cevre = zarf.reduce((t, p, i) => t + uzaklik(p, zarf[(i + 1) % zarf.length]), 0);
    if (zarf.length < 3 || cevre < 90) return [];
    const eniyi = /* @__PURE__ */ new Map();
    for (const hosgoru of [6e-3, 0.01, 35e-4]) {
      for (const ustKenar of olasiUstKenarlar(zarf, cevre, hosgoru)) {
        for (const cubukSayisi of CUBUK_SAYILARI) {
          const koseler = dortKose(goruntu, ustKenar, cubukSayisi);
          if (!koseler) continue;
          for (const govde of GOVDE_TIPLERI) {
            const H = homografiBul(disKoseler(cubukSayisi, govde), koseler);
            const uyum = H ? uyumOlc(goruntu, H, cubukSayisi, govde) : 0;
            const anahtar = cubukSayisi + "," + govde;
            if (uyum > EN_AZ_UYUM && uyum > (eniyi.get(anahtar)?.uyum ?? 0)) {
              eniyi.set(anahtar, { cubukSayisi, govde, koseler, uyum });
            }
          }
        }
      }
      if ([...eniyi.values()].some((a) => a.uyum > 0.97)) break;
    }
    return [...eniyi.values()].sort((a, b) => b.uyum - a.uyum).slice(0, 6);
  }

  // ../udili/cozucu.js
  var ESIKLER = [
    [14, 0.12],
    [34, 0.08],
    [6, 0.18]
  ];
  var EN_COK_BOLGE = 100;
  var ZAYIF_GUVEN = 0.4;
  var SAGLAM_GUVEN = 0.6;
  var EN_AZ_ACIKLANAN = 0.8;
  function cubuklariCoz(boylar, guven, plan) {
    const kodlar = boylar.flat().map(([yukari, asagi]) => cubukKodu(yukari, asagi));
    const guvenler = guven.flat();
    const duzeltilmis = new Array(kodlar.length);
    let duzeltilen = 0;
    for (let b = 0; b < plan.blokSayisi; b++) {
      const blok = kodlar.filter((_, i) => i % plan.blokSayisi === b);
      const blokGuveni = guvenler.filter((_, i) => i % plan.blokSayisi === b);
      const zayiflar = blok.map((_, i) => i).filter((i) => blokGuveni[i] < ZAYIF_GUVEN).sort((i, j) => blokGuveni[i] - blokGuveni[j]);
      const butce = plan.yedekSayisi - SAGLAMA;
      let sonuc = null;
      for (const adet of /* @__PURE__ */ new Set([0, Math.min(zayiflar.length, butce >> 1), Math.min(zayiflar.length, butce)])) {
        sonuc = duzelt(blok, plan.yedekSayisi, zayiflar.slice(0, adet));
        if (sonuc) break;
      }
      if (!sonuc) return null;
      duzeltilen += sonuc.duzeltilen;
      sonuc.blok.forEach((kod, i) => duzeltilmis[i * plan.blokSayisi + b] = kod);
    }
    const metin = cubuklariMetneCevir(duzeltilmis.slice(0, plan.kapasite));
    return metin && { metin, duzeltilen, kodlar: duzeltilmis };
  }
  function dogrula({ metin, kodlar }, plan, profiller) {
    const beklenen = kodla(metin, { cubukSayisi: plan.cubukSayisi }).satirlar.map((satir) => satir.cubuklar);
    const ayni = beklenen.flat().length === kodlar.length && beklenen.flat().every(([y, a], i) => cubukKodu(y, a) === kodlar[i]);
    return ayni && aciklananOran(profiller, beklenen) > EN_AZ_ACIKLANAN;
  }
  function satirlariGrupla(ilk, adaylar) {
    const { cubukSayisi } = ilk;
    const solUst = [-YARIM_GOVDE, YARIM_GOVDE + ORAN];
    const sagUstX = uGenisligi(cubukSayisi) + YARIM_GOVDE;
    let grup = [{ aday: ilk, sira: 0 }];
    for (let tur = 0; tur < 2; tur++) {
      const H = ortakHomografi(grup);
      if (!H) break;
      const yeni = [];
      for (const aday of adaylar) {
        const [a, b] = [geriTasi(H, aday.koseler[0]), geriTasi(H, aday.koseler[1])];
        const sira = Math.round((a[1] - solUst[1]) / SATIR_ARALIGI);
        const hosgoru = 0.7 + 0.35 * Math.abs(sira);
        const yerinde = Math.abs(sira) < EN_COK_SATIR && Math.abs(a[0] - solUst[0]) < hosgoru && Math.abs(b[0] - sagUstX) < hosgoru && Math.abs(a[1] - solUst[1] - sira * SATIR_ARALIGI) < 1.5 * hosgoru;
        if (yerinde && !yeni.some((g) => g.sira === sira)) yeni.push({ aday, sira });
      }
      if (yeni.length) grup = yeni;
    }
    return grup.sort((p, q) => q.sira - p.sira);
  }
  function ortakHomografi(grup) {
    const model = [];
    const goruntu = [];
    for (const { aday, sira } of grup) {
      const kayma = sira * SATIR_ARALIGI;
      disKoseler(aday.cubukSayisi, aday.govde).forEach(([x, y], i) => {
        model.push([x, y + kayma]);
        goruntu.push(aday.koseler[i]);
      });
    }
    return homografiBul(model, goruntu);
  }
  function eksikSatirlariBul(goruntu, grup) {
    const { cubukSayisi } = grup[0].aday;
    const hizala = (parca) => {
      const H = ortakHomografi(parca);
      return H && inceAyar(
        goruntu,
        H,
        cubukSayisi,
        parca.map((g) => ({ y: g.sira * SATIR_ARALIGI, govde: g.aday.govde }))
      );
    };
    const ara = (sira) => {
      const yakin = grup.reduce((a, b) => Math.abs(b.sira - sira) < Math.abs(a.sira - sira) ? b : a);
      let eniyi = null;
      for (const H of [hizala(grup), grup.length > 1 && hizala([yakin])]) {
        for (const kayma of H ? [0, -0.5, 0.5, -1, 1] : []) {
          const aday = yerindeU(
            goruntu,
            cubukSayisi,
            (koseler) => koseler.map(([x, y]) => tasi(H, x, y + sira * SATIR_ARALIGI + kayma))
          );
          if (aday && aday.uyum > (eniyi?.uyum ?? 0)) eniyi = aday;
        }
        if (eniyi) break;
      }
      if (eniyi) grup.push({ aday: eniyi, sira });
      grup.sort((p, q) => q.sira - p.sira);
      return !!eniyi;
    };
    for (let i = grup[0].sira; i > grup.at(-1).sira; i--) if (!grup.some((g) => g.sira === i)) ara(i);
    const sigar = () => grup[0].sira - grup.at(-1).sira + 1 < EN_COK_SATIR;
    while (sigar() && !(grup[0].aday.govde & GOVDE.SOL) && ara(grup[0].sira + 1)) ;
    while (sigar() && !(grup.at(-1).aday.govde & GOVDE.SAG) && ara(grup.at(-1).sira - 1)) ;
    return grup;
  }
  function satirAraligiBul(grup) {
    const [ust, alt] = [grup[0], grup.at(-1)];
    return [ust.sira + (ust.aday.govde & GOVDE.SOL ? 0 : 1), alt.sira - (alt.aday.govde & GOVDE.SAG ? 0 : 1)];
  }
  function grubuCoz(goruntu, grup) {
    const { cubukSayisi } = grup[0].aday;
    let H = ortakHomografi(grup);
    if (!H) return null;
    const satirlar = grup.map(({ aday, sira }) => ({ y: sira * SATIR_ARALIGI, govde: aday.govde }));
    H = inceAyar(goruntu, inceAyar(goruntu, H, cubukSayisi, satirlar), cubukSayisi, satirlar);
    const satirHomografisi = (sira) => {
      const g = grup.find((e) => e.sira === sira);
      const kendi = g && ortakHomografi([g]);
      return kendi ? inceAyar(goruntu, kendi, cubukSayisi, [{ y: sira * SATIR_ARALIGI, govde: g.aday.govde }]) : H;
    };
    const [ust, alt] = satirAraligiBul(grup);
    const siralar = Array.from({ length: ust - alt + 1 }, (_, i) => ust - i);
    const plan = siralar.length <= EN_COK_SATIR && planYap(cubukSayisi, siralar.length);
    if (!plan) return null;
    const oku = (homografiSec) => {
      const profiller = siralar.map((s) => profilleriCikar(goruntu, homografiSec(s), cubukSayisi, s * SATIR_ARALIGI));
      if (profiller.some((p) => !p)) return null;
      const olcum = boylariOlc(profiller);
      const sonuc = cubuklariCoz(olcum.boylar, olcum.guven, plan);
      return { ...olcum, sonuc: sonuc && dogrula(sonuc, plan, profiller) ? sonuc : null };
    };
    const tamam = ({ metin, duzeltilen }) => ({
      metin,
      duzeltilen,
      plan,
      koseler: kodKoseleri(H, plan, ust * SATIR_ARALIGI, alt * SATIR_ARALIGI)
    });
    let okuma = oku(() => H);
    for (let tur = 0; okuma && !okuma.sonuc && tur < 2; tur++) {
      H = inceAyar(
        goruntu,
        H,
        cubukSayisi,
        satirlar,
        cubukUclari(
          okuma,
          siralar.map((s) => s * SATIR_ARALIGI)
        )
      );
      okuma = oku(() => H);
    }
    if (!okuma?.sonuc && siralar.length > 1) okuma = oku(satirHomografisi);
    return okuma?.sonuc ? tamam(okuma.sonuc) : null;
  }
  function cubukUclari({ boylar, guven }, ufuklar) {
    const uclar = [];
    boylar.forEach(
      (satir, s) => satir.forEach(([yukari, asagi], j) => {
        if (guven[s][j] < SAGLAM_GUVEN) return;
        if (yukari) uclar.push([cubukX(j), ufuklar[s] + YARIM_GOVDE + yukari, 1]);
        if (asagi) uclar.push([cubukX(j), ufuklar[s] - YARIM_GOVDE - asagi, -1]);
      })
    );
    return uclar;
  }
  var CERCEVE_PAYI = 0.65;
  function kodKoseleri(H, { cubukSayisi }, ustUfuk, altUfuk) {
    const [sol, sag] = [-YARIM_GOVDE - CERCEVE_PAYI, uGenisligi(cubukSayisi) + YARIM_GOVDE + CERCEVE_PAYI];
    const [ust, alt] = [ustUfuk + YARIM_GOVDE + ORAN + CERCEVE_PAYI, altUfuk - YARIM_GOVDE - ORAN - CERCEVE_PAYI];
    return [tasi(H, sol, ust), tasi(H, sag, ust), tasi(H, sag, alt), tasi(H, sol, alt)];
  }
  function cerceveOrani(plan) {
    const { genislik, yukseklik } = etiketBoyutu(plan);
    return {
      yariEn: uGenisligi(plan.cubukSayisi) / 2 + YARIM_GOVDE + CERCEVE_PAYI,
      yariBoy: (plan.satirSayisi - 1) * SATIR_ARALIGI / 2 + YARIM_GOVDE + ORAN + CERCEVE_PAYI,
      genislik,
      yukseklik
    };
  }
  function coz(goruntu) {
    const kisaKenar = Math.min(goruntu.en, goruntu.boy);
    for (const [bolen, pay] of ESIKLER) {
      const koyu = esikle(goruntu, Math.round(kisaKenar / bolen), pay);
      const bolgeler = bolgeleriBul(koyu, goruntu.en, goruntu.boy, 30).filter((b) => b.alan < 0.72 * b.en * b.boy).sort((a, b) => Math.max(b.en, b.boy) - Math.max(a.en, a.boy)).slice(0, EN_COK_BOLGE);
      const adayListeleri = bolgeler.map((b) => uAdaylari(goruntu, b)).filter((l) => l.length);
      const oylar = /* @__PURE__ */ new Map();
      for (const liste of adayListeleri) {
        const sayilan = /* @__PURE__ */ new Set();
        for (const aday of liste) {
          const tur = aday.cubukSayisi;
          if (!sayilan.has(tur)) oylar.set(tur, (oylar.get(tur) ?? 0) + aday.uyum - 0.75);
          sayilan.add(tur);
        }
      }
      for (const [tur] of [...oylar].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
        const adaylar = adayListeleri.map((l) => l.find((a) => a.cubukSayisi === tur)).filter(Boolean);
        const denenen = /* @__PURE__ */ new Set();
        for (const ilk of adaylar.sort((a, b) => b.uyum - a.uyum)) {
          if (denenen.has(ilk)) continue;
          const grup = satirlariGrupla(ilk, adaylar);
          grup.forEach((g) => denenen.add(g.aday));
          denenen.add(ilk);
          const sonuc = grubuCoz(goruntu, eksikSatirlariBul(goruntu, grup));
          if (sonuc) return sonuc;
        }
      }
    }
    return null;
  }

  // ../udili/odeme.js
  var KALIP = /^tr\d{24}\/[^/]+(\/[^/]*){0,2}$/;
  var TUTAR = /^\d{1,9}(,\d{1,2})?$/;
  var EN_UZUN_AD = 26;
  var EN_UZUN_ACIKLAMA = 40;
  function ibanGecerli(iban) {
    const sade = iban.replace(/\s/g, "").toUpperCase();
    if (!/^TR\d{24}$/.test(sade)) return false;
    const sayi = (sade.slice(4) + sade.slice(0, 4)).replace(/[A-Z]/g, (h) => h.charCodeAt(0) - 55);
    return [...sayi].reduce((kalan, basamak) => (kalan * 10 + +basamak) % 97, 0) === 1;
  }
  var sadelestir2 = (metin) => metin.replace(/\//g, " ").replace(/\s+/g, " ").trim().toLocaleLowerCase("tr");
  function odemeMetni({ iban, ad, tutar = "", aciklama = "" }) {
    if (!ibanGecerli(iban)) throw new Error("IBAN hatalı");
    const alici = sadelestir2(ad);
    if (alici.length < 2 || alici.length > EN_UZUN_AD) throw new Error(`Ad soyad 2-${EN_UZUN_AD} karakter olmalı`);
    const miktar = String(tutar).trim().replace(".", ",");
    if (miktar && !TUTAR.test(miktar)) throw new Error("Tutar hatalı");
    const not = sadelestir2(aciklama);
    if (not.length > EN_UZUN_ACIKLAMA) throw new Error(`Açıklama en çok ${EN_UZUN_ACIKLAMA} karakter olmalı`);
    return [iban.replace(/\s/g, "").toLowerCase(), alici, miktar, not].join("/").replace(/\/+$/, "");
  }
  function odemeOku(metin) {
    if (!KALIP.test(metin)) return null;
    const [iban, ad, tutar = "", aciklama = ""] = metin.split("/");
    if (!ibanGecerli(iban) || tutar && !TUTAR.test(tutar)) return null;
    return {
      iban: iban.toUpperCase().replace(/(.{4})(?=.)/g, "$1 "),
      ad: ad.toLocaleUpperCase("tr"),
      tutar,
      aciklama: aciklama.toLocaleUpperCase("tr")
    };
  }

  // ../udili/index.js
  var svg = (metin, secenek) => svgCiz(kodla(metin, secenek));
  var ciz = (tuval, metin, olcek, secenek) => tuvaleCiz(tuval, kodla(metin, secenek), olcek);
  function coz2(gri, en, boy) {
    const sonuc = coz({ veri: gri, en, boy });
    if (!sonuc) return null;
    const { metin, duzeltilen, koseler, plan } = sonuc;
    return { metin, duzeltilen, koseler, satir: plan.satirSayisi, cubuk: plan.cubukSayisi, cerceve: cerceveOrani(plan) };
  }
  var harfTablosu = () => TABLOLAR.flatMap(
    (tablo, t) => tablo.map((karakter, i) => ({
      karakter,
      yukari: yukariBoy(SIRALI_KODLAR[i]),
      asagi: asagiBoy(SIRALI_KODLAR[i]),
      tablo: t + 1
    }))
  );
  return __toCommonJS(index_exports);
})();
if (typeof module !== "undefined") module.exports = UDili;
