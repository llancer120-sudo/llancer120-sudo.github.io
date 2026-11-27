# Prepara index.html per GitHub Pages: aggiunge l'intestazione completa (doctype, viewport)
# e l'anteprima per i link (WhatsApp, Facebook, LinkedIn, email). Si lancia dopo aver copiato la pagina della v6.
# Uso: python prepara.py   (dalla cartella sito-mila-studio-github)
import pathlib
P = pathlib.Path(__file__).with_name('index.html')
h = P.read_text(encoding='utf-8')
if h.lstrip().lower().startswith('<!doctype'):
    print('gia pronta'); raise SystemExit
URL = 'https://llancer120-sudo.github.io/'
DESC = "Siti che si usano, video dalle tue foto e visibilità nelle risposte dell'AI, per piccole attività italiane."
head = f'''<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="canonical" href="{URL}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Mila Studio">
<meta property="og:title" content="Mila Studio">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}thumb.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f0d0a">
'''
h = h.replace('<meta charset="utf-8">\n', '', 1)
h = h.replace('<link rel="artifact-thumbnail" href="thumb.jpg">\n', '')
h = h.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
P.write_text(head + h, encoding='utf-8')
print('ok')
