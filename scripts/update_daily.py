"""Read the public bonus table on sweepsgrail.com.

The nightly workflow does not publish this file. scripts/propose_bonuses.py
opens a pull request instead. Running this file directly still refreshes
data/daily.json on disk for a local check. It never adds a casino that is
on the exclude list, and it does not invent amounts.
"""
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
    import maintain
    casinos, _links = maintain.parse_directory()
    return [(c['id'], c['name']) for c in casinos]


RATING_WORDS = {'HIGH', 'MED', 'MEDIUM', 'LOW', 'NONE', '-', '—', '–', 'N/A', 'NA'}


def daily_amount_text(*parts):
    """A daily login amount, only when the cell actually states one.

    SweepsGrail's Daily Freebie column is usually just High, Med, or Low.
    That rating is not an amount and is not returned here.
    """
    for part in parts:
        text = re.sub(r'\s+', ' ', part or '').replace('\xa0', ' ').strip()
        if not text:
            continue
        cleaned = re.sub(r'^(high|medium|med|low|none)\b[:\s\-]*', '', text, flags=re.I).strip()
        if not cleaned or cleaned.upper() in RATING_WORDS:
            continue
        if not re.search(r'\d', cleaned):
            continue
        return cleaned
    return ''


def parse_sweepsgrail_html(html):
    """Return {normalized name: {name, daily, w, dailyAmt}} or None if the table is unusable."""
    table = BeautifulSoup(html or '', 'html.parser').find('table')
    if not table:
        return None
    rows = table.find_all('tr')
    if not rows:
        return None
    hdr = [c.get_text(' ', strip=True) for c in rows[0].find_all(['th', 'td'])]
    col = {h: i for i, h in enumerate(hdr)}
    if 'Welcome Bonus' not in col or 'Daily Freebie' not in col:
        return None
    src = {}
    for r in rows[1:]:
        cells = r.find_all(['td', 'th'])
        if len(cells) < len(hdr) or not cells[0].get_text(' ', strip=True):
            continue
        name = cells[0].get_text(' ', strip=True)
        welcome = cells[col['Welcome Bonus']]
        freebie = cells[col['Daily Freebie']]
        src[norm(name)] = {
            'name': name,
            'daily': level(freebie.get_text(' ', strip=True)),
            'w': welcome.get_text(' ', strip=True) or '',
            'dailyAmt': daily_amount_text(freebie.get_text(' ', strip=True), freebie.get('title') or ''),
        }
    if len(src) < 30:
        return None
    return src


def fetch_sweepsgrail():
    """Read sweepsgrail, then cross-check the text mirror when both answer.

    A field the two reads disagree on is dropped. Nothing is guessed.
    Returns (rows, source_url) or (None, None).
    """
    ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
    attempts = [
        ('https://sweepsgrail.com', {'User-Agent': ua, 'Accept': 'text/html', 'Accept-Language': 'en-US,en;q=0.9'}),
        ('https://r.jina.ai/https://sweepsgrail.com', {'X-Return-Format': 'html', 'User-Agent': ua}),
    ]
    found = []
    for url, headers in attempts:
        try:
            html = urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=90).read().decode('utf-8', 'ignore')
        except Exception as e:
            print(f'{url}: {e}')
            continue
        parsed = parse_sweepsgrail_html(html)
        if not parsed:
            print(f'{url}: no usable table')
            continue
        print(f'Read data from {url} ({len(parsed)} rows)')
        found.append(parsed)
    if not found:
        return None, None
    if len(found) == 1:
        return found[0], 'https://sweepsgrail.com'
    agreed = {}
    for key in set(found[0]) | set(found[1]):
        a, b = found[0].get(key), found[1].get(key)
        if not a or not b:
            row = a or b
        else:
            row = {'name': a.get('name') or b.get('name'), 'daily': None, 'w': '', 'dailyAmt': ''}
            if a.get('daily') == b.get('daily'):
                row['daily'] = a.get('daily')
            if (a.get('w') or '').strip() == (b.get('w') or '').strip():
                row['w'] = a.get('w') or ''
            amt_a = (a.get('dailyAmt') or '').strip()
            amt_b = (b.get('dailyAmt') or '').strip()
            if amt_a and amt_a == amt_b:
                row['dailyAmt'] = amt_a
        if row and (row.get('daily') or (row.get('w') or '').strip() or (row.get('dailyAmt') or '').strip()):
            agreed[key] = row
    if len(agreed) < 30:
        print('::warning::The two sweepsgrail reads disagreed too much. No bonus proposal.')
        return None, None
    return agreed, 'https://sweepsgrail.com'

def level(v):
    v = v.strip().upper()
    return {'HIGH': 'High', 'MED': 'Med', 'LOW': 'Low'}.get(v, v.title() if v and v != '-' else '-')

def rating_only(text):
    """True when the text is empty or just a High / Med / Low rating."""
    text = re.sub(r'\s+', ' ', str(text or '')).replace('\xa0', ' ').strip().lower()
    return text in {'', 'high', 'med', 'medium', 'low', 'none', '-', '—', '–', 'n/a', 'na'}


def keep_hand_daily(prev, row, scraped_amt=''):
    """Keep a hand-set daily amount. A blank or a rating cannot replace it.

    Day-1 SC, gold coins, and the source link are copied through so a refresh
    of the signup columns does not drop them.
    """
    prev = prev or {}
    for key in ('dailySc', 'dailyGc', 'dailySource', 'dailyManual'):
        if prev.get(key) not in (None, ''):
            row[key] = prev[key]
    saved = str(prev.get('dailyAmt') or '').strip()
    incoming = '' if rating_only(scraped_amt) else str(scraped_amt or '').strip()
    protected = bool(saved) and (not incoming or prev.get('dailyManual') or prev.get('dailySource'))
    if protected:
        row['dailyAmt'] = saved
    elif incoming:
        row['dailyAmt'] = incoming
    elif saved:
        row['dailyAmt'] = saved
    return row


def sc_amount(text):
    match = re.search(r'([\d,]+(?:\.\d+)?)\s*SC\b', text or '', re.I)
    if not match:
        return None
    try:
        return float(match.group(1).replace(',', ''))
    except ValueError:
        return None


def main():
    import maintain
    src, _url = fetch_sweepsgrail()
    if not src:
        print('::warning::Could not read sweepsgrail today. Keeping existing daily data.')
        return
    old = json.loads(OUT.read_text()) if OUT.exists() else {'casinos': []}
    old_map = maintain.daily_map(old)
    today = central_today().isoformat()
    out, changes = {}, []
    for cid, name in {i: n for i, n in our_casinos()}.items():
        d = src.get(norm(name))
        if not d:
            if cid in old_map:
                out[cid] = {k: v for k, v in old_map[cid].items() if k != 'id'}
            continue
        import wording
        names = [n for _cid, n in our_casinos()]
        welcome = wording.clean((d.get('w') or '').strip(), names, cid, 'signup')
        d = dict(d)
        if d.get('dailyAmt'):
            d['dailyAmt'] = wording.clean(d['dailyAmt'], names, cid, 'daily')
        rating = d.get('daily') if d.get('daily') in ('High', 'Med', 'Low', 'None') else None
        prev = old_map.get(cid) or {}
        row = {'daily': rating or prev.get('daily') or '-', 'w': welcome or 'See site', 'sc': sc_amount(welcome) or 0}
        keep_hand_daily(prev, row, d.get('dailyAmt'))
        if row.get('dailyAmt'):
            row['dailyAmt'] = wording.clean(row['dailyAmt'], names, cid, 'daily')
        if prev:
            for key, label in (('daily', 'daily'), ('w', 'signup'), ('dailyAmt', 'daily free play')):
                if prev.get(key) != row.get(key) and (prev.get(key) or row.get(key)):
                    changes.append({'id': cid, 'n': name, 'field': label, 'from': prev.get(key), 'to': row.get(key)})
        out[cid] = row
    import wording
    names = [n for _cid, n in our_casinos()]
    out = {cid: {k: v for k, v in wording.clean_row({**row, 'id': cid}, names).items()
                 if k != 'id' or 'id' in row} for cid, row in out.items()}
    keep = changes or [c for c in old.get('changes', []) if isinstance(c, dict) and c.get('day') and c['day'] >= (central_today() - datetime.timedelta(days=3)).isoformat()]
    for c in changes:
        c['day'] = today
    payload = {
        'updated': today,
        'source': 'sweepsgrail.com',
        'casinos': [{'id': cid, **row} for cid, row in out.items()],
        'changes': keep,
    }
    OUT.write_text(json.dumps(payload, indent=1, ensure_ascii=False) + '\n')
    print(f'{len(out)} casinos, {len(changes)} changes')

if __name__ == '__main__':
    main()
