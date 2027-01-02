# U Dili destekli otonom fabrika denetim robotu

Canlı: https://mertrenlab.github.io/Udili/

Robot fabrikayı dolaşır, U Dili etiketlerinden konumunu düzeltir, sıcaklık ölçer ve bulduğu arızayı ikinci robota ekranındaki U Dili koduyla bildirir. Depoda ayrıca telefonda çalışan U Dili okuyucusu ve kod üretici vardır.

**Kodu incelemek için buradan başlayın: [kaynak/KOD_REHBERI.md](kaynak/KOD_REHBERI.md)**

| Klasör | İçerik |
|---|---|
| `kaynak/udili/` | Kodlayıcı ve okuyucu, her iş ayrı dosyada |
| `kaynak/testler/` | Testler ve yapay kamera görüntüsü üreticisi |
| `kaynak/android/` | Android projesi |
| `demo/`, `robot/`, `rapor/` | 3B simülasyon, robot tasarımı, telefonda açılan görev raporu |
| `lib/` | Simülasyon çekirdeği (`sim.js`), robot ve fabrika modelleri, three.js. `lib/udili.js` derlenmiş çıktıdır |
| `okuyucu/`, `uretici/` | Tarayıcıda çalışan okuyucu ve kod üretici (derlenmiş) |
| `indir/` | Android uygulaması (APK, Android 8 ve üstü) |
| `ornekler/` | Hazır örnek kodlar |

## Kod

- Oran 6: çubuk yukarı 0-6, aşağı 0-6 birim uzanır. 7 x 7 - 1 = 48 değer, yani bir çubuk bir karakterdir.
- 29 Türkçe harf, q w x, rakamlar, boşluk ve `. , : /` tek çubuktur. Büyük harfler ve `https://`, `.edu.tr` gibi adres parçaları iki çubuktur.
- GF(49) üzerinde Reed-Solomon hata düzeltme vardır.
- Okunan metin yeniden kodlanıp görüntüyle karşılaştırılır; uyuşmayan sonuç kabul edilmez.
- Örnek ödeme düzeni (`odeme.js`), TR Karekod'daki IBAN, ad soyad ve tutar alanlarını taşır. Banka sistemlerine bağlı değildir.

Uygulama 2.2 yalnız bu sürümün kodlarını okur; önceki sürümlerle üretilen etiketler yeniden üretilmelidir.

## Yöntem ve katkı

- Robotik U Dili: Prof. Dr. Ufuk Sakarya, WO2024063722A1 ve *Signal, Image and Video Processing* 18(1), 2024, doi:10.1007/s11760-023-02713-w.
- İki yönlü çubuk, kod çarpanı ve gövde tipleri: Yasemin Yılmazoğlu, *Araç İçi Haberleşme Sistemleri ve Trafik İşaretlerinin Otomatizasyonu*, yüksek lisans tezi, YTÜ, 2025, 3. bölüm. Çıkıntıların "başlangıç/bitiş" anlamı ve çıkıntısız ara satır bu çalışmanındır.
- Oran 6, 48 karakterlik alfabe ve adres kısaltmalarının korunması Prof. Dr. Ufuk Sakarya'nın önerisidir.
- Harf sırası, denge çubuğu, Reed-Solomon düzeni, satırların yerleşimi ve okuyucu bu çalışmanındır. Yazılım bağımsız bir gerçeklemedir; yöntemin geliştiricisinin yazılımıyla uyumlu olduğu iddia edilmez.

## Test

Yapay kamera görüntüleri, koşul başına 60 kare:

| Koşul | Doğru | Yanlış |
|---|---|---|
| Normal; 30° ve 45° eğik; gölge; gürültü | 300 / 300 | 0 |
| Bulanık (sigma 2,2 ve 3,5 piksel) | 119 / 120 | 0 |
| Küçük (etiket 300, 200, 150 piksel) | 180 / 180 | 0 |
| Hareketli (8 ve 14 piksel) | 112 / 120 | 0 |
| Kod içermeyen | | 0 / 60 |

`python3 kaynak/testler/kamera_kareleri.py 60 2027 && node kaynak/testler/kamera_testi.js`

Gerçek kamera ile sistemli ölçüm henüz yapılmadı.

## Simülasyon testi

100 görev (40 normal, 30 loş, 30 parlamalı ışık): 500 etiketin 500'ü okundu, 151 arızanın 151'i bulundu, çarpma olmadı. Konum hatası ortalama 3,9 cm'den 0,7 cm'ye indi. Parlamada çekilen karelerin yarıdan fazlası okunamadı; robot başka açıdan bakarak okudu. Bunlar benzetim sonucudur, robotlar henüz üretilmedi.

`node kaynak/testler/sim_cekirdek.mjs 60` sürüş ve görev mantığını ideal kamerayla, `node kaynak/testler/sim_tarayici.cjs normal 40 5000` tam zinciri Chrome içinde sınar.

Yazılımın hazırlanmasında yapay zekâ destekli araçlardan yararlanılmıştır.
