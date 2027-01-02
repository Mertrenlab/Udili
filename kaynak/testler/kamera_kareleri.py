"""Kamera görüntüsüne benzeyen yapay kareler üretir; kamera_testi.js bunları okutur.

    python3 testler/kamera_kareleri.py 40 7     # koşul başına 40 kare, tohum 7
    node testler/kamera_testi.js

Gerekenler: numpy, opencv-python. Çıktı klasörü: $KARE_KLASORU (yoksa /tmp/udili-kareler).
"""
import json
import os
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

EN, BOY = 1280, 720
KLASOR = Path(os.environ.get('KARE_KLASORU', '/tmp/udili-kareler'))
BURASI = Path(__file__).resolve().parent
METINLER = [
    'https://www.yildiz.edu.tr',
    'https://avesis.yildiz.edu.tr/usakarya',
    'kn3',
    'çığ, şoför ve iğne: 48 değer',
    'tr330006100519786457841326/hasan yıldız/150,50',
]

# ad: (etiketin uzun kenarı px, eğim derece, bulanıklık sigma, hareket px, gürültü sigma, gölge 0..1)
KOSULLAR = {
    'normal': (600, 0, 0.8, 0, 4, 0.3),
    'eğik 30°': (600, 30, 0.8, 0, 4, 0.4),
    'eğik 45°': (600, 45, 0.8, 0, 4, 0.4),
    'küçük 300 px': (300, 15, 0.7, 0, 3, 0.3),
    'küçük 200 px': (200, 10, 0.6, 0, 3, 0.2),
    'küçük 150 px': (150, 10, 0.6, 0, 3, 0.2),
    'bulanık 2,2 px': (600, 15, 2.2, 0, 4, 0.3),
    'bulanık 3,5 px': (600, 15, 3.5, 0, 4, 0.3),
    'hareket 8 px': (600, 15, 0.7, 8, 4, 0.3),
    'hareket 14 px': (600, 15, 0.7, 14, 4, 0.3),
    'gürültü': (600, 15, 0.8, 0, 14, 0.4),
    'gölge': (600, 20, 0.8, 0, 5, 0.75),
}


def etiketleri_ciz(metinler, olcek=40):
    """Kodlayıcının verdiği dikdörtgenlerden etiket resimleri."""
    girdi = json.dumps(metinler)
    cikti = subprocess.run(['node', str(BURASI / 'etiket_ciz.js')], input=girdi, capture_output=True, text=True, check=True).stdout
    resimler = []
    for etiket in json.loads(cikti):
        resim = np.full((round(etiket['yukseklik'] * olcek), round(etiket['genislik'] * olcek)), 255, np.uint8)
        for x, y, en, boy in etiket['kutular']:
            resim[round(y * olcek):round((y + boy) * olcek), round(x * olcek):round((x + en) * olcek)] = 12
        resimler.append(resim)
    return resimler


def arka_plan(rng):
    """Kod olmayan, şekil ve yazı dolu zemin: yanlış okumayı da sınar."""
    zemin = cv2.resize(rng.integers(60, 200, (9, 16), np.uint8), (EN, BOY), interpolation=cv2.INTER_CUBIC)
    for _ in range(25):
        a, b = [(int(rng.integers(0, EN)), int(rng.integers(0, BOY))) for _ in range(2)]
        cv2.rectangle(zemin, a, b, int(rng.integers(20, 235)), int(rng.integers(1, 6)))
    for _ in range(12):
        yer = (int(rng.integers(0, EN)), int(rng.integers(0, BOY)))
        cv2.putText(zemin, 'Lorem ipsum 123', yer, 0, float(rng.uniform(0.4, 1.6)), int(rng.integers(0, 90)), 2)
    return zemin


def hareket_bulanikligi(kare, uzunluk, rng):
    cekirdek = np.zeros((uzunluk * 2 + 1,) * 2, np.float32)
    aci = rng.uniform(0, np.pi)
    d = np.array([np.cos(aci), np.sin(aci)]) * uzunluk / 2
    uclar = [tuple(int(round(v)) for v in uzunluk + s * d) for s in (-1, 1)]
    cv2.line(cekirdek, *uclar, 1.0)
    return cv2.filter2D(kare, -1, cekirdek / cekirdek.sum())


def kare_uret(etiket, kosul, rng, odak=1100.0):
    """Etiketi rastgele yönde döndürür, perspektifle zemine yerleştirir, kamera kusurlarını ekler."""
    uzun_kenar, egim, bulaniklik, hareket, gurultu, golge = kosul
    boy, en = etiket.shape
    olcek = uzun_kenar / max(en, boy)
    kose = np.array([[0, 0], [en, 0], [en, boy], [0, boy]], float)
    duzlem = (kose - [en / 2, boy / 2]) * olcek
    donus, yon = rng.uniform(0, 2 * np.pi, 2)
    c, s = np.cos(donus), np.sin(donus)
    uzay = np.c_[duzlem @ np.array([[c, s], [-s, c]]), np.zeros(4)]
    R, _ = cv2.Rodrigues(np.array([np.cos(yon), np.sin(yon), 0]) * np.deg2rad(egim))
    uzay = uzay @ R.T
    goruntu = uzay[:, :2] * odak / (odak + uzay[:, 2:]) + [EN / 2, BOY / 2] + rng.uniform(-25, 25, 2)

    kucultulen = etiket if olcek > 0.5 else cv2.GaussianBlur(etiket, (0, 0), 0.42 / olcek)
    M = cv2.getPerspectiveTransform(kose.astype(np.float32), goruntu.astype(np.float32))
    kare = cv2.warpPerspective(kucultulen, M, (EN, BOY), dst=arka_plan(rng), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_TRANSPARENT)
    kare = cv2.addWeighted(kare, 0.78, np.zeros_like(kare), 0, 20)
    isik = cv2.resize(rng.uniform(1 - golge, 1, (2, 2)).astype(np.float32), (EN, BOY))
    kare = cv2.multiply(kare, isik, dtype=cv2.CV_8U)
    kare = cv2.GaussianBlur(kare, (0, 0), bulaniklik)
    if hareket:
        kare = hareket_bulanikligi(kare, hareket, rng)
    return cv2.add(kare, rng.normal(0, gurultu, kare.shape), dtype=cv2.CV_8U)


def main():
    adet = int(sys.argv[1]) if len(sys.argv) > 1 else 20
    rng = np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
    etiketler = etiketleri_ciz(METINLER)
    KLASOR.mkdir(parents=True, exist_ok=True)
    liste = []
    with open(KLASOR / 'kareler.gri', 'wb') as dosya:
        for ad, kosul in KOSULLAR.items():
            for i in range(adet):
                k = i % len(METINLER)
                dosya.write(kare_uret(etiketler[k], kosul, rng).tobytes())
                liste.append({'kosul': ad, 'metin': METINLER[k]})
        for _ in range(adet):
            dosya.write(cv2.add(arka_plan(rng), rng.normal(0, 4, (BOY, EN)), dtype=cv2.CV_8U).tobytes())
            liste.append({'kosul': 'kodsuz', 'metin': None})
    (KLASOR / 'liste.json').write_text(json.dumps(liste))


if __name__ == '__main__':
    main()
