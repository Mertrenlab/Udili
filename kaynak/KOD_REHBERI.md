# Kod rehberi

Kodlayıcı ve okuyucu `kaynak/udili/` içindedir. Dış kütüphane kullanılmaz. Her dosya tek bir iş yapar; aşağıdaki sırayla okunabilir.

| Sıra | Dosya | Ne yapar |
|---|---|---|
| 1 | `dil.js` | U Dili'nin kuralları: oran 6, çubuk değerleri, gövde tipleri, ölçüler |
| 2 | `alfabe.js` | Karakter tablosu: bir çubuk = bir karakter |
| 3 | `cisim.js` | GF(49) aritmetiği |
| 4 | `reedSolomon.js` | Hata düzeltme |
| 5 | `plan.js` | Satır, çubuk ve yedek sayısının seçimi |
| 6 | `kodlayici.js` | Metin → çubuklar → çizim |
| 7 | `goruntu.js` | Genel görüntü işleme: eşikleme, bölge bulma, homografi |
| 8 | `uBulucu.js` | Görüntüde U gövdesini bulma |
| 9 | `inceAyar.js` | Homografiyi piksel altı hassasiyete getirme |
| 10 | `cubukOlcer.js` | Çubuk boylarını ölçme, bulanıklık modeli |
| 11 | `cozucu.js` | Hepsini birleştirir: görüntü → metin |
| 12 | `odeme.js` | TR Karekod'daki ödeme alanları için örnek düzen |
| | `index.js` | Dışarıya açılan işlevler |

## Bir çubuk nasıl bir karakter tutar

Uzun/kısa çubuk oranı 6'dır. Çubuk ufuk çizgisinden yukarı 0-6, aşağı 0-6 birim uzanır. İkisi birden 0 olamaz:

    7 x 7 - 1 = 48 değer

48 değer: 29 Türkçe harf, q w x, 10 rakam, boşluk, `. , : /` ve bir geçiş çubuğu. Geçiş çubuğu, sonraki çubuğun ikinci tablodan okunacağını söyler. İkinci tabloda büyük harfler ve `https://`, `www.`, `.com`, `.edu.tr` gibi sık geçen adres parçaları vardır (2 çubuk). Üçüncü tabloda seyrek işaretler bulunur (3 çubuk); hiçbir tabloda olmayan karakter Unicode numarasıyla yazılır.

Örnek: "a" yalnız yukarı 1 birim, "f" yalnız aşağı 1 birimdir. Çizim (0,0) kullanılmadığı için bu değer GF(49)'un sıfırına denk gelir ve hiçbir çubuk boş kalmaz.

Harf sırası bu çalışmanın seçimidir. Başka bir tabloyla uyum gerekirse yalnız `alfabe.js` değişir.

## Kodun düzeni

    [ metin ][ denge çubuğu ][ Reed-Solomon yedekleri ]

- Metin çubukları olduğu gibi durur, gözle okunabilir.
- Denge çubuğu, yedek çubuklardan hiçbiri (0,0) çıkmasın diye seçilir.
- p yedek çubuk, yeri bilinmeyen (p - 3) / 2 yanlış çubuğu düzeltir. 3 yedek, rastgele bir şeklin kod sanılmasını önlemeye ayrılmıştır.
- Gövde çıkıntıları kodun sınırlarını söyler: sol çıkıntı "kod bu satırda başlar", sağ çıkıntı "kod bu satırda biter" demektir. Tek satırlı kodda ikisi de vardır, ara satırda ikisi de yoktur. Bir satırın tek başına görünmesi bu yüzden tam kod sanılmaz.


## Okunan sonuç nasıl doğrulanır

Okuyucu bulduğu metni yeniden kodlar (`cozucu.js`, `dogrula`). İki koşul aranır:

1. Aynı çubuklar çıkmalıdır. Satır sayısı, denge çubuğu ve dolgu da böylece denetlenir.
2. Bu çubuklar görüntüde ölçülen profillerin en az %80'ini açıklamalıdır. Kod olmayan bir şekil tesadüfen düzeltilse bile burada elenir.

## Örnek: "a" harfinin yolculuğu

`kodla('a')` sekiz çubuk üretir (yukarı, aşağı):

| Çubuk | 1 | 2 | 3 | 4 - 8 |
|---|---|---|---|---|
| Değer | 1, 0 | 6, 1 | 0, 1 | 4,1  2,4  6,3  6,0  3,4 |
| Görev | "a" | boşluk (dolgu) | denge | Reed-Solomon yedekleri |

Bir karakter bir çubuktur, ama en kısa etikette bile denge ve yedek çubukları bulunur. 5 yedek, yanlış ölçülen 1 çubuğu düzeltir.

Okuma ters yönde gider: `uBulucu` gövdeyi bulur, `inceAyar` homografiyi düzeltir, `cubukOlcer` sekiz çubuğun boylarını ölçer, `reedSolomon` yanlış ölçülen çubuğu düzeltir, `alfabe` ilk iki çubuğu "a" ve boşluk olarak okur, sondaki boşluk atılır.

## Konum bulma (`lib/sim.js`, `solvePose`)

    yukarıdan bakış                  kameranın gördüğü

      duvar ====[etiket]====           1 +--------+ 2
                   ^                     |  kod   |
                   | 0,7 m               |        |
                 [robot] -> th         4 +--------+ 3

Etiketin duvardaki yeri ve boyu bilinir. Okuyucu dört köşenin görüntüdeki yerini verir. Robotun (x, y, th) tahmini, bu köşeleri aynı yere düşürecek biçimde Gauss-Newton ile düzeltilir.

## Derleme ve testler

    npm i -g esbuild
    python3 kaynak/derle.py                        # lib/udili.js ve sayfaları üretir
    node --test kaynak/testler/kodlama.test.mjs    # kodlama, hata düzeltme, ödeme
    python3 kaynak/testler/kamera_kareleri.py 60 2027 && node kaynak/testler/kamera_testi.js
    node kaynak/testler/sim_cekirdek.mjs 60        # robotların sürüş ve görev mantığı

`testler/arayuz.cjs` okuyucu ve üretici sayfalarını, `testler/sim_tarayici.cjs` simülasyonun tam zincirini Chrome içinde sınar (Playwright gerekir).
