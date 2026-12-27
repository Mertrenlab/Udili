# Robotik U Dili: okuyucu ve kod üretici

Web adresini ya da kısa metni U biçimli çizgi koduna çevirir, telefon kamerasıyla okur.

| Klasör | İçerik |
|---|---|
| `okuyucu/` | Tarayıcıda çalışan kamera okuyucusu |
| `uretici/` | Kod üretici |
| `ekran/` | Yalnızca kodu tam sayfa gösteren ekran (`ekran/#adres`) |
| `indir/` | Android uygulaması (APK, Android 8 ve üstü) |
| `ornekler/` | Hazır örnek kodlar |
| `kaynak/` | Kodlayıcı ve çözücü (`udili.js`), arayüz, Android projesi, testler |

## Yöntem ve katkı

U yapısı, yardımcı çizgi, n = 4 ve 8 tabanı Prof. Dr. Ufuk Sakarya'nın yayımlanmış yöntemindendir: WO2024063722A1 ve *Signal, Image and Video Processing* 18(1), 2024, doi:10.1007/s11760-023-02713-w.

Alt alta 2-7 satır U, karakter tablosu, GF(64) Reed-Solomon hata düzeltme ve maske bu çalışmanın eklemesidir. Yazılım bağımsız bir gerçeklemedir; yöntemin geliştiricisinin yazılımıyla uyumlu olduğu iddia edilmez.

## Test

Eğik, bulanık, gürültülü ve gölgeli 2400 yapay görüntünün 2373'ü doğru okundu. Kod içermeyen 200 görüntü dahil yanlış okuma olmadı. Gerçek kamera ile ölçüm henüz yapılmadı.

`kaynak/` içinde: `python3 test/gen.py 200 99 && node test/run.js`

Yazılımın hazırlanmasında yapay zekâ destekli araçlardan yararlanılmıştır.
