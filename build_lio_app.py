#!/usr/bin/env python3
"""Prepara l'app Lio da pubblicare su un sito statico (GitHub Pages): stessa interfaccia, indipendente dal Raspberry.
Uso: python3 tools/build_lio_app.py CARTELLA_DESTINAZIONE
La sorgente resta homeassistant/www/assistente (serve anche l'app servita da Home Assistant). Nessun dato personale: solo codice."""
import json
import os
import shutil
import sys

QUI = os.path.dirname(os.path.abspath(__file__))
SORG = os.path.join(QUI, '..', 'homeassistant', 'www', 'assistente')
FILE = ('lio_ha.js', 'lio_main.js', 'panel_main.js', 'icon-180.png', 'icon-512.png')


def main(dest):
    os.makedirs(dest, exist_ok=True)
    for f in FILE:
        shutil.copy2(os.path.join(SORG, f), os.path.join(dest, f))
    html = open(os.path.join(SORG, 'lio.html'), encoding='utf-8').read()
    html = html.replace('href="lio-manifest.json"', 'href="manifest.webmanifest"')
    open(os.path.join(dest, 'index.html'), 'w', encoding='utf-8').write(html)
    man = json.load(open(os.path.join(SORG, 'lio-manifest.json'), encoding='utf-8'))
    man.update({'start_url': './', 'scope': './', 'id': './'})
    json.dump(man, open(os.path.join(dest, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    open(os.path.join(dest, '.nojekyll'), 'w').close()
    open(os.path.join(dest, 'README.md'), 'w', encoding='utf-8').write(
        '# Lio (app)\n\nInterfaccia di Lio pubblicata su GitHub Pages. Contiene solo codice: i dati restano sul tuo Home Assistant '
        'e si leggono dopo il login.\n\nLa prima volta chiede l\'indirizzo di Home Assistant (https). Aggiornata automaticamente da `tools/build_lio_app.py`.\n')
    print('ok', len(os.listdir(dest)), 'file in', dest)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(QUI, '..', 'build', 'lio-app'))
