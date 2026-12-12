"""Refresh Broke Mode daily bonus data from sweepsgrail.com.
Writes data/daily.json. Run by .github/workflows/daily-bonuses.yml every day."""
import json, re, sys, datetime, pathlib, urllib.request
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup

CENTRAL = ZoneInfo('America/Chicago')

def central_today(now=None):
    """Calendar date in America/Chicago. UTC evening is still the previous Central day."""
    if now is None:
        now = datetime.datetime.now(CENTRAL)
    elif now.tzinfo is None:
        now = now.replace(tzinfo=datetime.timezone.utc)
    return now.astimezone(CENTRAL).date()

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'daily.json'
norm = lambda s: re.sub(r'(casino|social|sweeps|\.us|\.com|\.cc|[^a-z0-9])', '', s.lower())

def our_casinos():
    js = (ROOT / 'common.js').read_text()
    m = re.search(r"CLOSED_TO_NEW = new Set\(\[([^\]]*)\]\)", js)
    closed = set(re.findall(r"'([^']+)'", m.group(1))) if m else set()
    found = re.findall(r'\{"id": "([^"]+)"[^\n]*?"n": "([^"]+)"', js) + \
            [(i, n) for n, i in re.findall(r'"n": "([^"]+)"[^\n]*?"id": "([^"]+)"', js)]
    return [(i, n) for i, n in found if i not in closed]

def level(v):
    v = v.strip().upper()
    return {'HIGH': 'High', 'MED': 'Med', 'LOW': 'Low'}.get(v, v.title() if v and v != '-' else '-')

def main():
    UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
    attempts = [('https://sweepsgrail.com', {'User-Agent': UA, 'Accept': 'text/html', 'Accept-Language': 'en-US,en;q=0.9'}),
                ('https://r.jina.ai/https://sweepsgrail.com', {'X-Return-Format': 'html', 'User-Agent': UA})]
    table = None
    for url, headers in attempts:
        try:
            html = urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=90).read().decode('utf-8', 'ignore')
            table = BeautifulSoup(html, 'html.parser').find('table')
        except Exception as e:
            print(f'{url}: {e}')
        if table: print(f'Read data from {url}'); break
        print(f'{url}: no table found (blocked or layout changed)')
    if not table:
        print('::warning::Could not read sweepsgrail today. Keeping existing daily data.'); return
    rows = table.find_all('tr')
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
        print(f'::warning::Only parsed {len(src)} rows, layout may have changed. Keeping old data.'); return

    old = json.loads(OUT.read_text()) if OUT.exists() else {'casinos': {}}
    today = central_today().isoformat()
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
    keep = changes or [c for c in old.get('changes', []) if c.get('day') and c['day'] >= (central_today() - datetime.timedelta(days=3)).isoformat()]
    for c in changes: c['day'] = today
    OUT.write_text(json.dumps({'updated': today, 'source': 'sweepsgrail.com', 'casinos': out, 'changes': keep}, indent=1) + '\n')
    print(f'{len(out)} casinos, {len(changes)} changes')

if __name__ == '__main__':
    main()
