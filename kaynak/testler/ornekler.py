"""ornekler/ klasöründeki örnek kodları üretir:  python3 kaynak/testler/ornekler.py  (Pillow gerekir)"""
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from kamera_kareleri import etiketleri_ciz

KLASOR = Path(__file__).resolve().parents[2] / 'ornekler'
ORNEKLER = {
    'ytu': ('https://www.yildiz.edu.tr', 'www.yildiz.edu.tr'),
    'avesis': ('https://avesis.yildiz.edu.tr/usakarya', 'avesis.yildiz.edu.tr/usakarya'),
    'turkce': ('ğüşiöç çalışıyor', 'ğüşiöç çalışıyor'),
    'odeme': ('tr330006100519786457841326/hasan yıldız/150,50', 'Örnek ödeme: IBAN / ad soyad / tutar'),
    'kn3': ('kn3', 'KN-3 kontrol noktası'),
}


def main():
    yazi_dosyasi = subprocess.run(['fc-match', '-f', '%{file}', 'sans:bold'], capture_output=True, text=True).stdout
    yazi = ImageFont.truetype(yazi_dosyasi, 40)
    resimler = etiketleri_ciz([metin for metin, _ in ORNEKLER.values()], olcek=50)
    for (ad, (_, aciklama)), etiket in zip(ORNEKLER.items(), resimler):
        boy, en = etiket.shape
        sayfa = Image.new('L', (max(en, 1000), boy + 90), 255)
        sayfa.paste(Image.fromarray(np.where(etiket < 128, 0, 255).astype(np.uint8)), ((sayfa.width - en) // 2, 0))
        ImageDraw.Draw(sayfa).text((sayfa.width / 2, boy + 30), aciklama, font=yazi, fill=70, anchor='mm')
        sayfa.save(KLASOR / f'{ad}.png', optimize=True)


if __name__ == '__main__':
    main()
