# U Dili destekli otonom fabrika denetim robotu

Canlı: https://mertrenlab.github.io/Udili/

Robot fabrikayı dolaşır, U Dili etiketlerinden konumunu düzeltir, sıcaklık ölçer ve bulduğu arızayı ikinci robota ekranındaki U Dili koduyla bildirir. Depoda ayrıca telefonda çalışan U Dili okuyucusu ve kod üretici vardır.

| Klasör | İçerik |
|---|---|
| `demo/` | 3B fabrika simülasyonu |
| `robot/` | İki robotun tasarımı |
| `rapor/` | Görev sonu kodunun telefonda açtığı rapor |
| `lib/` | Simülasyon çekirdeği (`sim.js`), robot ve fabrika modelleri, çözücü, three.js |
| `okuyucu/` | Tarayıcıda çalışan kamera okuyucusu |
| `uretici/` | Kod üretici; kodu büyük ve tam ekran gösterir |
| `indir/` | Android uygulaması (APK, Android 8 ve üstü) |
| `ornekler/` | Hazır örnek kodlar |
| `kaynak/` | Kodlayıcı ve çözücü (`udili.js`), arayüz, Android projesi, testler |

## Yöntem ve katkı

U yapısı, yardımcı çizgi, n = 4 ve 8 tabanı Prof. Dr. Ufuk Sakarya'nın yayımlanmış yöntemindendir: WO2024063722A1 ve *Signal, Image and Video Processing* 18(1), 2024, doi:10.1007/s11760-023-02713-w.

Alt alta 2-7 satır U, karakter tablosu, GF(64) Reed-Solomon hata düzeltme ve maske bu çalışmanın eklemesidir. Yazılım bağımsız bir gerçeklemedir; yöntemin geliştiricisinin yazılımıyla uyumlu olduğu iddia edilmez.

## Test

Eğik, bulanık, gürültülü ve gölgeli 2400 yapay görüntünün 2373'ü doğru okundu. Kod içermeyen 200 görüntü dahil yanlış okuma olmadı. Gerçek kamera ile ölçüm henüz yapılmadı.

`kaynak/` içinde: `python3 test/gen.py 200 99 && node test/run.js`

## Simülasyon testi

100 görev (40 normal, 30 loş, 30 parlamalı ışık): 500 etiketin 500'ü okundu, 152 arızanın 152'si bulundu, çarpma olmadı. Konum hatası ortalama 4,0 cm'den 0,8 cm'ye indi. Bunlar benzetim sonucudur, robotlar henüz üretilmedi.

`node kaynak/test/sim_cekirdek.mjs 60` sürüş ve görev mantığını ideal kamerayla, `node kaynak/test/sim_tarayici.js normal 40 5000` tam zinciri Chrome içinde sınar.

Yazılımın hazırlanmasında yapay zekâ destekli araçlardan yararlanılmıştır.
