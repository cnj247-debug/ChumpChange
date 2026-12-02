"""Refresh Broke Mode daily bonus data from sweepsgrail.com.
Writes data/daily.json. Run by .github/workflows/daily-bonuses.yml every day."""
import json, re, sys, datetime, pathlib, urllib.request
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'daily.json'
norm = lambda s: re.sub(r'(casino|social|sweeps|\.us|\.com|\.cc|[^a-z0-9])', '', s.lower())

def our_casinos():
    js = (ROOT / 'common.js').read_text()
    return re.findall(r'\{"id": "([^"]+)"[^\n]*?"n": "([^"]+)"', js) + \
           [(i, n) for n, i in re.findall(r'"n": "([^"]+)"[^\n]*?"id": "([^"]+)"', js)]

def level(v):
    v = v.strip().upper()
    return {'HIGH': 'High', 'MED': 'Med', 'LOW': 'Low'}.get(v, v.title() if v and v != '-' else '-')

def main():
    req = urllib.request.Request('https://sweepsgrail.com', headers={'User-Agent': 'Mozilla/5.0 (ChumpChange daily update)'})
    html = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'ignore')
    rows = BeautifulSoup(html, 'html.parser').find('table').find_all('tr')
    hdr = [c.get_text(' ', strip=True) for c in rows[0].find_all(['th', 'td'])]
    col = {h: i for i, h in enumerate(hdr)}
    src = {}
    for r in rows[1:]:
        cells = [c.get_text(' ', strip=True) for c in r.find_all(['td', 'th'])]
        if len(cells) < len(hdr) or not cells[0]:
            continue
        w = cells[col['Welcome Bonus']]
        m = re.search(r'([\d.]+)\s*SC', w)
        src[norm(cells[0])] = {'daily': level(cells[col['Daily Freebie']]), 'w': w or 'See site', 'sc': float(m.group(1)) if m else 0}
    if len(src) < 30:
        sys.exit(f'Only parsed {len(src)} rows, source layout may have changed. Keeping old data.')

    old = json.loads(OUT.read_text()) if OUT.exists() else {'casinos': {}}
    today = datetime.date.today().isoformat()
    out, changes = {}, []
    for cid, name in {i: n for i, n in our_casinos()}.items():
        d = src.get(norm(name))
        if not d:
            if cid in old['casinos']: out[cid] = old['casinos'][cid]
            continue
        prev = old['casinos'].get(cid)
        if prev:
            for k, label in (('daily', 'daily'), ('w', 'signup')):
                if prev.get(k) != d[k]:
                    changes.append({'id': cid, 'n': name, 'field': label, 'from': prev.get(k), 'to': d[k]})
        out[cid] = d
    keep = changes or [c for c in old.get('changes', []) if c.get('day') and c['day'] >= (datetime.date.today() - datetime.timedelta(days=3)).isoformat()]
    for c in changes: c['day'] = today
    OUT.write_text(json.dumps({'updated': today, 'source': 'sweepsgrail.com', 'casinos': out, 'changes': keep}, indent=1) + '\n')
    print(f'{len(out)} casinos, {len(changes)} changes')

if __name__ == '__main__':
    main()
