/**
 * 3. ADIM - Sonlu cisim aritmetiği.
 *
 * Çubuğun iki boyu (yukari, asagi), ikisi de 0..6, doğrudan GF(49)'un bir elemanıdır.
 * Çizilemeyen tek çubuk (0, 0) cismin sıfırıdır. Kalan 48 eleman alfabeyi oluşturur.
 */

/** GF(49): a*x + b biçiminde, katsayılar mod 7, x^2 = 3. */
const gf49 = {
  boyut: 49,
  karakteristik: 7,
  topla: (p, q) => ((((p / 7) | 0) + ((q / 7) | 0)) % 7) * 7 + (((p % 7) + (q % 7)) % 7),
  eksi: (p) => ((7 - ((p / 7) | 0)) % 7) * 7 + ((7 - (p % 7)) % 7),
  hamCarp(p, q) {
    const [a, b, c, d] = [(p / 7) | 0, p % 7, (q / 7) | 0, q % 7];
    return ((a * d + b * c) % 7) * 7 + ((b * d + 3 * a * c) % 7);
  },
};

/** Çarpma ve bölmeyi üs/logaritma tablosuyla hızlandırır. alfa: bütün elemanları üreten eleman. */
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
    carp: (p, q) => (p && q ? us[log[p] + log[q]] : 0),
    tersi: (p) => us[grup - log[p]],
    alfaUssu: (e) => us[((e % grup) + grup) % grup],
  };
}

export const GF49 = tablolariKur(gf49);
