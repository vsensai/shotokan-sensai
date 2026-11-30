"""Zieht je Kata und Bewegung die Anmerkungen des Buches (Note, Point, Meaning/Reference Point) aus dem OCR-Text.

Grundlage für die Hinweise `buch` in data/kata-*.js. Aufruf aus dem Hauptordner:
  python3 tools/kata-pdf/anmerkungen.py tools/out/pdf_ocr.txt            (Band 1, nach ocr_pdf.py)
  python3 tools/kata-pdf/anmerkungen.py tools/out/v2_ocr.txt hangetsu    (Band 2)
Achtung: YOI- und NAORE-Anmerkungen am Kata-Ende können zur folgenden Kata gehören (z. B. Yoi von Bassai Dai steht nach
Tekki Shodan) – im Scan nachsehen. Fließtext nach nummerierten Schritten („2. …“) kann an eine Anmerkung angehängt sein.
"""
import re, sys, json
ONES = ['', 'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH', 'NINTH']
TEENS = ['TENTH', 'ELEVENTH', 'TWELFTH', 'THIRTEENTH', 'FOURTEENTH', 'FIFTEENTH', 'SIXTEENTH', 'SEVENTEENTH', 'EIGHTEENTH', 'NINETEENTH']
TENS = {20: 'TWENT', 30: 'THIRT', 40: 'FORT', 50: 'FIFT', 60: 'SIXT'}
ORD = {}
for n in range(1, 70):
    if n < 10: w = ONES[n]
    elif n < 20: w = TEENS[n - 10]
    else:
        t, o = n // 10 * 10, n % 10
        w = TENS[t] + ('IETH' if o == 0 else 'Y' + ONES[o])
    ORD[re.sub('[^A-Z]', '', w)] = n
ORDER = ['heian-shodan', 'heian-nidan', 'heian-sandan', 'heian-yondan', 'heian-godan', 'tekki-shodan', 'bassai-dai', 'kanku-dai', 'jion', 'enpi']
KEY = re.compile(r'^(Notes?|Points?|Meaning Points?|Reference Points?|Note\(s\))\s*[:;]', re.I)
STOP = re.compile(r'^(REI|YOI|NAORE|[A-Z][A-Z\- ]{6,})$')

def parse(path, order):
    txt = open(path, encoding='utf-8').read()
    out = {}; k = -1; n = None; cur = None; page = None
    for raw in txt.split('\n'):
        line = raw.strip()
        m = re.match(r'===== (?:V2 )?SEITE (\d+)', line)
        if m: page = int(m.group(1)); continue
        h = re.sub('[^A-Z]', '', line.upper())
        mm = re.match(r'^([A-Z]+?)MOVEMENT$', h)
        w = mm and next((mm.group(1)[i:] for i in range(3) if mm.group(1)[i:] in ORD), None)
        if w and len(line) < 40:
            num = ORD[w]
            if num == 1 or (n is not None and num < n): k += 1
            n = num; cur = None
            out.setdefault(order[k], {}).setdefault(n, {'scan': page, 'notes': []})
            continue
        if re.match(r'^(NAORE|YOI)\b', line) and k >= 0:
            n = line.split()[0]; cur = None
            out[order[k]].setdefault(n, {'scan': page, 'notes': []}); continue
        if k < 0 or n is None: continue
        if KEY.match(line):
            cur = [line]; out[order[k]][n]['notes'].append(cur); continue
        if cur is not None:
            if STOP.match(line) or re.match(r'^(HEIAN|TEKKI|BASSAI|KANKU|JION|ENPI|HANGETSU)\s*[A-Z]*$', line) or re.match(r'^\d+$', line):
                continue  # Seitenkopf/-zahl überspringen, Absatz läuft weiter
            cur.append(line)
    return out

if __name__ == '__main__':
    path, order = sys.argv[1], sys.argv[2].split(',') if len(sys.argv) > 2 else ORDER
    res = parse(path, order)
    for kid, mv in res.items():
        print(f'\n######## {kid}')
        for n, v in mv.items():
            for note in v['notes']:
                print(f"[{n}] (Scan {v['scan']}) " + re.sub(r'\s+', ' ', ' '.join(note)))
