#!/usr/bin/env python3
"""Kaynaktan yayın dosyalarını üretir:  python3 kaynak/derle.py   (esbuild gerekir: npm i -g esbuild)

kaynak/udili/*.js      -> lib/udili.js  (tek dosya, tarayıcıda "UDili" adıyla)
kaynak/app.src.html    -> okuyucu/index.html, uretici/index.html ve Android uygulamasının sayfası
"""
import os
import re
import subprocess
from pathlib import Path

KAYNAK = Path(__file__).resolve().parent
DEPO = KAYNAK.parent

SAYFALAR = {
    'okuyucu': ('scan', 'U Dili Okuyucu'),
    'uretici': ('make', 'U Dili Kod Üretici'),
}


def udili_paketle():
    esbuild = os.environ.get('ESBUILD', 'esbuild')
    secenek = ['--bundle', '--format=iife', '--global-name=UDili', '--charset=utf8', '--target=es2020', '--log-level=error']
    kod = subprocess.run([esbuild, str(KAYNAK / 'udili/index.js'), *secenek], capture_output=True, text=True, check=True).stdout
    kod = '// kaynak/derle.py üretti. Okunacak kaynak: kaynak/udili/ (başlangıç: kaynak/KOD_REHBERI.md)\n' + kod
    kod += 'if (typeof module !== "undefined") module.exports = UDili;\n'
    (DEPO / 'lib/udili.js').write_text(kod)
    return kod


def sayfa(sablon, kod, baslik, kip, site):
    html = re.sub('<title>.*?</title>', f'<title>{baslik}</title>', sablon)
    return html.replace('/*CORE*/', kod).replace('/*MODE*/', kip).replace('/*SITE*/', site)


def main():
    kod = udili_paketle()
    sablon = (KAYNAK / 'app.src.html').read_text()
    for klasor, (kip, baslik) in SAYFALAR.items():
        (DEPO / klasor / 'index.html').write_text(sayfa(sablon, kod, baslik, kip, '1'))
    (KAYNAK / 'android/sayfa.html').write_text(sayfa(sablon, kod, 'U Dili Okuyucu', 'both', '0'))


if __name__ == '__main__':
    main()
