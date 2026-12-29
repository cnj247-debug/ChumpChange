"""One plain HTML page per casino bonus, plus an index, in bonus/.

Reads the same data files as the casino list and follows the same rules as
load() in app.js. A casino gets a page only when a real signup or daily bonus
is on file. Pages for casinos that no longer qualify are deleted.
"""
import datetime
import html
import json
import re

FOLDER = 'bonus'
SITE = 'https://chumpchange.win'
UNKNOWN = {'', '-', 'see site', 'daily bonuses, see site'}


def esc(value):
    return html.escape(str(value if value is not None else ''), quote=True)


def known(value):
    text = str(value or '').strip()
    return '' if text.lower().rstrip('.') in UNKNOWN else text


def is_dead(health, url):
    row = ((health or {}).get('links') or {}).get(url) or {}
    return row.get('status') == 'dead'


def signup_bonus(row, daily):
    for source in (daily, row):
        text = str(source.get('w') or '').strip()
        if text and text != '-':
            return known(text)
    sc = daily.get('sc') or row.get('sc')
    return f'{sc:g} SC' if isinstance(sc, (int, float)) and sc else ''


def claim_link(row, health):
    affiliate = str(row.get('affiliate') or '').strip()
    official = str(row.get('url') or '').strip()
    if affiliate and not is_dead(health, affiliate):
        return affiliate, True
    if official and not is_dead(health, official):
        return official, False
    return '', False


def eligible(casinos, daily, excluded):
    """Rows that get a page, sorted by name."""
    out = []
    for row in casinos:
        cid = str((row or {}).get('id') or '')
        if not re.fullmatch(r'[a-z0-9]+', cid) or cid == 'index':
            continue
        if row.get('closedToNew') or excluded(row):
            continue
        extra = daily.get(cid) or {}
        signup, per_day = signup_bonus(row, extra), known(extra.get('dailyAmt'))
        if signup or per_day:
            out.append({'row': row, 'daily': extra, 'id': cid, 'name': str(row.get('n') or cid),
                        'signup': signup, 'per_day': per_day})
    return sorted(out, key=lambda item: item['name'].lower())


def shell(title, description, path, version, body, schema=None):
    url = f'{SITE}/{FOLDER}/{path}'
    data = ''
    if schema:
        data = '<script type="application/ld+json">' + json.dumps(schema).replace('<', '\\u003c') + '</script>\n'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title><meta name="description" content="{esc(description)}"><link rel="canonical" href="{url}"><meta name="theme-color" content="#14062e">
<link rel="icon" href="favicon-32.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/assets/art-banner.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Outfit:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v={version}">
{data}</head><body data-page="bonus">
<header class="topbar" id="top"><div class="wrap"><a class="brand" href="/">Chump Change</a><nav class="topnav" aria-label="Main"><a href="/">Home</a><a href="/school.html">School</a><a href="/casinos.html">Casinos</a><a href="/drops.html">Drops</a><a href="/bonus/">Bonuses A to Z</a><a href="/bonus-links.html">Bonus Links</a><a href="/partner.html">Sponsors &amp; Partners</a><a href="/privacy.html">Privacy Policy</a></nav></div></header><div class="ticker" id="ticker"></div><main class="wrap bonus-page">
{body}
</main><footer id="foot"><div class="wrap"><nav aria-label="Site links"><a href="/">Home</a><a href="/school.html">School</a><a href="/casinos.html">Casinos</a><a href="/drops.html">Drops</a><a href="/bonus/">Bonuses A to Z</a><a href="/bonus-links.html">Bonus Links</a><a href="/partner.html">Sponsors &amp; Partners</a><a href="/privacy.html">Privacy Policy</a></nav></div></footer><nav class="botnav" id="bot" aria-label="App"><a href="/"><span>Home</span></a><a href="/school.html"><span>School</span></a><a class="mid" href="/drops.html"><span>Drops</span></a><a href="/casinos.html"><span>Casinos</span></a><a href="/#profile"><span>Me</span></a></nav><script src="app.js?v={version}"></script><script src="fun.js?v={version}"></script></body></html>
'''


def is_purchase(text):
    """'50 for $10' costs money, so it is not a free signup bonus."""
    return bool(re.search(r'\bfor \$\d', text))


def summary(item):
    parts = []
    if item['signup']:
        label = 'purchase offer' if is_purchase(item['signup']) else 'signup bonus'
        parts.append(f"{label}: {item['signup']}")
    if item['per_day']:
        parts.append(f"daily bonus: {item['per_day']}")
    return ', '.join(parts)


def casino_page(item, everyone, health, states, checked, version):
    row, extra, name = item['row'], item['daily'], item['name']
    link, sponsored = claim_link(row, health)
    if link:
        rel = 'sponsored noopener' if sponsored else 'noopener'
        claim = (f'<a class="pill {"orange" if sponsored else "blue"}" href="{esc(link)}" target="_blank" rel="{rel}" '
                 f'data-claim="{esc(item["id"])}">Claim at {esc(name)}</a>')
        if sponsored:
            claim += '\n<p class="sub"><span class="tag sp">Sponsored</span> We may earn a commission at no cost to you.</p>'
    else:
        claim = '<p class="tag lo">Link down right now</p>'

    facts = []

    def fact(label, value):
        if known(value):
            facts.append(f'<dt>{esc(label)}</dt><dd>{esc(value)}</dd>')

    fact('Purchase offer' if is_purchase(item['signup']) else 'Signup bonus', item['signup'])
    fact('Daily bonus', item['per_day'])
    source = re.match(r'https?://(?:www\.)?([^/]+)', str(extra.get('dailySource') or ''))
    if item['per_day'] and source:
        fact('Daily bonus source', source.group(1))
    fact('Good to know', row.get('note'))
    redeem = row.get('redeem') if isinstance(row.get('redeem'), dict) else {}
    fact('Cash redeem', redeem.get('cash') or (f"from {row['cash']}" if known(row.get('cash')) else ''))
    fact('Gift cards', redeem.get('gift') or (f"from {row['gift']}" if known(row.get('gift')) else ''))
    fact('Crypto', f"from {row['crypto']}" if known(row.get('crypto')) else '')
    fact('Redeem speed', redeem.get('speed') or row.get('speed'))
    fact('Run by', row.get('parent'))
    fact('Located', row.get('loc'))

    same_owner = [o for o in everyone if o is not item and row.get('parent') and o['row'].get('parent') == row['parent']]
    same_tier = [o for o in everyone if o is not item and o not in same_owner and row.get('t') and o['row'].get('t') == row['t']]
    more = ''.join(f'<li><a href="{FOLDER}/{o["id"]}.html">{esc(o["name"])}</a></li>' for o in (same_owner + same_tier)[:6])
    more = f'<section class="card"><h2>More bonuses to compare</h2><ul class="bonus-links">{more}</ul></section>' if more else ''
    date = f'<p class="sub">Bonus amounts last updated {esc(checked)}. Offers change, so check the casino\'s own terms before you sign up.</p>' if checked else ''
    limited = f'<p>Sweepstakes casinos are generally not available in {esc(", ".join(states))}. Each casino sets its own list, so read its rules.</p>' if states else ''

    body = f'''<nav class="crumbs" aria-label="Breadcrumb"><a href="casinos.html">Casinos</a> / <a href="{FOLDER}/">Bonuses</a> / {esc(name)}</nav>
<section class="card glow"><h1 class="display grad-gold">{esc(name)} bonus</h1>
<p class="bonus-lead">{esc(summary(item)[:1].upper() + summary(item)[1:])}.</p>
<div data-claim-box>{claim}</div>
{date}</section>
<section class="card"><h2>{esc(name)} at a glance</h2><dl class="bonus-facts">{''.join(facts)}</dl><p class="sub">SC means Sweeps Coins. GC means Gold Coins, which are for play only.</p></section>
<section class="card"><h2>Before you sign up</h2><p>No purchase necessary. You must be 18+ (21+ where required). Void where prohibited.</p>{limited}<p>Play for fun, not for rent money. Need help? Call or text <b>1-800-GAMBLER</b>.</p></section>
{more}'''
    schema = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Casinos', 'item': f'{SITE}/casinos.html'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Bonuses', 'item': f'{SITE}/{FOLDER}/'},
        {'@type': 'ListItem', 'position': 3, 'name': name, 'item': f"{SITE}/{FOLDER}/{item['id']}.html"}]}
    title = f"{name} Bonus: {'Signup & Daily' if item['signup'] and item['per_day'] else 'Signup' if item['signup'] else 'Daily'} Offer | Chump Change"
    text = f"{name} {summary(item)}. See redeem minimums, who runs it, and what to check first. 18+."
    return shell(title, text, f"{item['id']}.html", version, body, schema)


def index_page(items, checked, version):
    rows = ''.join(f'<li><a href="{FOLDER}/{i["id"]}.html"><b>{esc(i["name"])}</b></a> <span>{esc(summary(i)[:1].upper() + summary(i)[1:])}</span></li>' for i in items)
    date = f' Amounts last updated {esc(checked)}.' if checked else ''
    body = f'''<nav class="crumbs" aria-label="Breadcrumb"><a href="casinos.html">Casinos</a> / Bonuses</nav>
<section class="card glow"><h1 class="display grad-gold">Casino bonuses A to Z</h1><p class="sub">Signup and daily bonuses for {len(items)} sweepstakes casinos.{date}</p></section>
<section class="card"><ul class="bonus-index">{rows}</ul></section>'''
    title = 'Sweepstakes Casino Bonuses A to Z | Chump Change'
    text = f'Signup and daily bonuses for {len(items)} sweepstakes casinos, one page each. 18+.'
    schema = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', 'name': title, 'description': text, 'url': f'{SITE}/{FOLDER}/',
         'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(items), 'itemListElement': [
             {'@type': 'ListItem', 'position': n, 'name': i['name'], 'url': f"{SITE}/{FOLDER}/{i['id']}.html"}
             for n, i in enumerate(items, 1)]}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Casinos', 'item': f'{SITE}/casinos.html'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Bonuses', 'item': f'{SITE}/{FOLDER}/'}]}]}
    return shell(title, text, '', version, body, schema)


def build(root, daily, excluded, write):
    """Write every page and return the public URLs."""
    def load(name, default):
        path = root / 'data' / name
        return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default

    raw = load('daily.json', {})
    casinos = load('casinos.json', [])
    health, states = load('link-health.json', {}), load('states.json', {}).get('restricted') or []
    items = eligible(casinos, daily, excluded)
    if not items:
        raise ValueError('No casino has a bonus on file. Keeping the last pages.')
    try:
        day = datetime.date.fromisoformat(str(raw.get('updated') or '')[:10])
        checked = f'{day:%B} {day.day}, {day.year}'
    except ValueError:
        checked = ''
    found = re.search(r'style\.css\?v=([\w.-]+)', (root / 'casinos.html').read_text(encoding='utf-8'))
    version = found.group(1) if found else '1'
    folder = root / FOLDER
    folder.mkdir(exist_ok=True)
    pages = {f"{i['id']}.html": casino_page(i, items, health, states, checked, version) for i in items}
    pages['index.html'] = index_page(items, checked, version)
    for name, text in pages.items():
        write(folder / name, text)
    for old in folder.glob('*.html'):
        if old.name not in pages:
            old.unlink()
    return [f'{SITE}/{FOLDER}/'] + [f"{SITE}/{FOLDER}/{i['id']}.html" for i in items]


def urls(root):
    """Public URLs for the pages on disk, for the sitemap."""
    names = sorted(p.name for p in (root / FOLDER).glob('*.html') if p.name != 'index.html')
    return ([f'{SITE}/{FOLDER}/'] + [f'{SITE}/{FOLDER}/{n}' for n in names]) if names else []
