"""One plain HTML page per site offer, plus an index, in bonus/.

Reads the same data files as the site list and follows the same rules as
load() in app.js. Affiliated sites and sites with a real sign-up or daily
offer on file get a page. Pages for sites that no longer qualify are deleted.
"""
import datetime
import html
import json
import re

FOLDER = 'bonus'
SITE = 'https://chumpchange.win'
UNKNOWN = {'', '-', 'see site', 'daily bonuses, see site', 'daily offers, see site', 'check site'}
AGE_21_IDS = {'mcluck', 'playfame', 'hellomillions', 'spinblitz', 'upup'}


def esc(value):
    return html.escape(str(value if value is not None else ''), quote=True)


def known(value):
    text = str(value or '').strip()
    return '' if text.lower().rstrip('.') in UNKNOWN else text


def is_dead(health, url):
    row = ((health or {}).get('links') or {}).get(url) or {}
    return row.get('status') == 'dead'


def has_affiliate(row):
    if str(row.get('affiliate') or '').strip():
        return True
    extras = row.get('extraInvites')
    return isinstance(extras, list) and any(isinstance(x, dict) and str(x.get('url') or '').strip() for x in extras)


def pin_rank(row):
    try:
        n = int(row.get('pin'))
        return n if n > 0 else 1000
    except (TypeError, ValueError):
        return 1000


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
    """Rows that get a page, affiliated first (by pin), then non-affiliated."""
    out = []
    for row in casinos:
        cid = str((row or {}).get('id') or '')
        if not re.fullmatch(r'[a-z0-9]+', cid) or cid == 'index':
            continue
        if row.get('closedToNew') or excluded(row):
            continue
        extra = daily.get(cid) or {}
        signup, per_day = signup_bonus(row, extra), known(extra.get('dailyAmt'))
        aff = has_affiliate(row)
        if aff or signup or per_day:
            out.append({'row': row, 'daily': extra, 'id': cid, 'name': str(row.get('n') or cid),
                        'signup': signup, 'per_day': per_day, 'affiliated': aff, 'pin': pin_rank(row)})
    return sorted(out, key=lambda item: (0 if item['affiliated'] else 1, item['pin'], item['name'].lower()))


def shell(title, description, path, version, body, schema=None):
    url = f'{SITE}/{FOLDER}/{path}'
    data = ''
    if schema:
        data = '<script type="application/ld+json">' + json.dumps(schema).replace('<', '\u003c') + '</script>\n'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title><meta name="description" content="{esc(description)}"><link rel="canonical" href="{url}"><meta name="theme-color" content="#14062e">
<link rel="icon" href="favicon-32.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/assets/art-banner.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Outfit:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v={version}">
{data}</head><body data-page="bonus">
<header class="topbar" id="top"><div class="wrap"><a class="brand" href="/">Chump Change</a><nav class="topnav" aria-label="Main"><a href="/">Home</a><a href="/school.html">School</a><a href="/casinos.html">Social Games</a><a href="/drops.html">Drops</a><a href="/bonus/">Offers A to Z</a><a href="/bonus-links.html">Offer Links</a><a href="/partner.html">Sponsors &amp; Partners</a><a href="/privacy.html">Privacy Policy</a></nav></div></header><div class="ticker" id="ticker"></div><main class="wrap bonus-page">
{body}
</main><footer id="foot"><div class="wrap"><nav aria-label="Site links"><a href="/">Home</a><a href="/school.html">School</a><a href="/casinos.html">Social Games</a><a href="/drops.html">Drops</a><a href="/bonus/">Offers A to Z</a><a href="/bonus-links.html">Offer Links</a><a href="/partner.html">Sponsors &amp; Partners</a><a href="/privacy.html">Privacy Policy</a></nav></div></footer><nav class="botnav" id="bot" aria-label="App"><a href="/"><span>Home</span></a><a href="/school.html"><span>School</span></a><a class="mid" href="/drops.html"><span>Drops</span></a><a href="/casinos.html"><span>Games</span></a><a href="/#profile"><span>Me</span></a></nav><script src="app.js?v={version}"></script><script src="fun.js?v={version}"></script></body></html>
'''


def is_purchase(text):
    """'50 for $10' or '$20 purchase:' costs money, so it is not a free sign-up offer."""
    return bool(re.search(r'\bfor \$\d|\$\d+\s+purchase\b', text, flags=re.I))


def summary(item):
    parts = []
    if item['signup']:
        label = 'purchase offer' if is_purchase(item['signup']) else 'sign-up offer'
        parts.append(f"{label}: {item['signup']}")
    if item['per_day']:
        parts.append(f"daily offer: {item['per_day']}")
    return ', '.join(parts) if parts else 'check site for current offers'


def casino_page(item, everyone, health, states, checked, version):
    row, extra, name, cid = item['row'], item['daily'], item['name'], item['id']
    link, sponsored = claim_link(row, health)
    disclosure = '<p class="aff-disclosure">This page has affiliate links. We may earn a commission at no cost to you.</p>\n' if sponsored else ''
    if link:
        rel = 'sponsored noopener' if sponsored else 'noopener'
        btn_cls = 'blue' if item['affiliated'] else 'grey'
        claim = (f'{disclosure}<a class="pill {btn_cls}" href="{esc(link)}" target="_blank" rel="{rel}" '
                 f'data-claim="{esc(cid)}">Claim at {esc(name)}</a>')
    else:
        claim = '<p class="tag lo">Link down right now</p>'

    facts = []

    def fact(label, value):
        if known(value):
            facts.append(f'<dt>{esc(label)}</dt><dd>{esc(value)}</dd>')

    if item['signup']:
        fact('Purchase offer' if is_purchase(item['signup']) else 'Sign-up offer', item['signup'])
    fact('Daily offer', item['per_day'])
    age_text = str(row.get('age') or '').strip()
    if cid in AGE_21_IDS and '21+' not in age_text:
        age_text = '21+ only'
    fact('Age requirement', age_text)
    brand_restricted = row.get('restricted') if isinstance(row.get('restricted'), list) else []
    if brand_restricted:
        fact('Not available in', ', '.join(str(s) for s in brand_restricted))
    fact('Good to know', row.get('note'))
    redeem = row.get('redeem') if isinstance(row.get('redeem'), dict) else {}
    def redemption(key):
        verified = known(redeem.get(key)) if key != 'crypto' else ''
        value = verified or known(row.get(key))
        if not value:
            return ''
        if re.search(r'\$|\bUSD\b|\bdollars?\b', value, re.I):
            return 'See official site'
        if verified or value == 'See official site':
            return value
        return f'from {value}'

    fact('Prize redeem', redemption('cash'))
    fact('Gift cards', redemption('gift'))
    fact('Crypto', redemption('crypto'))
    fact('Redeem speed', redeem.get('speed') or row.get('speed'))
    fact('Run by', row.get('parent'))
    fact('Located', row.get('loc'))

    same_owner = [o for o in everyone if o is not item and row.get('parent') and o['row'].get('parent') == row['parent']]
    same_tier = [o for o in everyone if o is not item and o not in same_owner and row.get('t') and o['row'].get('t') == row['t']]
    fallback_more = [o for o in everyone if o is not item and o not in same_owner and o not in same_tier and o['affiliated']]
    more_items = (same_owner + same_tier + fallback_more)[:6]
    more = ''.join(f'<li><a href="{FOLDER}/{o["id"]}.html">{esc(o["name"])}</a></li>' for o in more_items)
    more = f'<section class="card"><h2>More offers to compare</h2><ul class="bonus-links">{more}</ul></section>' if more else ''
    date = f'<p class="sub">Offer details last updated {esc(checked)}. Offers change, so check {esc(name)}\'s own terms before you sign up.</p>' if checked else ''
    if brand_restricted:
        limited = f'<p>{esc(name)} is not available in {esc(", ".join(str(s) for s in brand_restricted))}. Rules change often, so read its own terms.</p>'
    elif states:
        limited = f'<p>Social sweepstakes sites are generally not available in {esc(", ".join(states))}. Each site sets its own list, so read its rules.</p>'
    else:
        limited = ''
    age_line = 'You must be <b>21+</b> to play at ' + esc(name) + '.' if cid in AGE_21_IDS else f'You must be {esc(age_text or "18+ (21+ where required)")}.'
    lead_summary = summary(item)
    lead_html = f'<p class="bonus-lead">{esc(lead_summary[:1].upper() + lead_summary[1:])}.</p>' if (item['signup'] or item['per_day']) else '<p class="bonus-lead">Free-to-play social games site. Visit the site for current welcome offers.</p>'

    body = f'''<nav class="crumbs" aria-label="Breadcrumb"><a href="casinos.html">Social Games</a> / <a href="{FOLDER}/">Offers</a> / {esc(name)}</nav>
<section class="card glow"><h1 class="display grad-gold">{esc(name)} welcome offer</h1>
{lead_html}
<div data-claim-box>{claim}</div>
{date}</section>
<section class="card"><h2>{esc(name)} at a glance</h2><dl class="bonus-facts">{''.join(facts)}</dl><p class="sub">SC means Sweeps Coins. GC means Gold Coins, which are for play only.</p></section>
<section class="card"><h2>Before you sign up</h2><p>No purchase necessary. {age_line} Void where prohibited.</p>{limited}<p>Play for fun, not for rent money. Need help? Call or text <b>1-800-522-4700</b>.</p></section>
{more}'''
    schema = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Social Games', 'item': f'{SITE}/casinos.html'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Offers', 'item': f'{SITE}/{FOLDER}/'},
        {'@type': 'ListItem', 'position': 3, 'name': name, 'item': f"{SITE}/{FOLDER}/{cid}.html"}]}
    title = f"{name} Offer: {'Sign-Up & Daily' if item['signup'] and item['per_day'] else 'Sign-Up' if item['signup'] else 'Daily' if item['per_day'] else 'Welcome'} Info | Chump Change"
    age_meta = '21+.' if cid in AGE_21_IDS else '18+.'
    text = f"{name} {lead_summary}. See redeem minimums, excluded states, and what to check first. {age_meta}"
    return shell(title, text, f"{cid}.html", version, body, schema)


def index_page(items, checked, version):
    rows = ''.join(
        f'<li class="{"feat" if i["affiliated"] else "no-aff"}"><a href="{FOLDER}/{i["id"]}.html"><b>{esc(i["name"])}</b></a> '
        f'<span>{esc(summary(i)[:1].upper() + summary(i)[1:])}</span></li>'
        for i in items
    )
    date = f' Offers last updated {esc(checked)}.' if checked else ''
    body = f'''<nav class="crumbs" aria-label="Breadcrumb"><a href="casinos.html">Social Games</a> / Offers</nav>
<section class="card glow"><h1 class="display grad-gold">Social games offers A to Z</h1><p class="sub">Sign-up and daily offers for {len(items)} free-to-play social games sites.{date}</p></section>
<p class="aff-disclosure">This page has affiliate links. We may earn a commission at no cost to you.</p>
<section class="card"><ul class="bonus-index">{rows}</ul></section>'''
    title = 'Social Games Offers A to Z | Chump Change'
    text = f'Sign-up and daily offers for {len(items)} free-to-play social games sites, one page each. 18+.'
    schema = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', 'name': title, 'description': text, 'url': f'{SITE}/{FOLDER}/',
         'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(items), 'itemListElement': [
             {'@type': 'ListItem', 'position': n, 'name': i['name'], 'url': f"{SITE}/{FOLDER}/{i['id']}.html"}
             for n, i in enumerate(items, 1)]}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Social Games', 'item': f'{SITE}/casinos.html'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Offers', 'item': f'{SITE}/{FOLDER}/'}]}]}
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
        raise ValueError('No site has an offer on file. Keeping the last pages.')
    try:
        day = datetime.date.fromisoformat(str(raw.get('updated') or '')[:10])
        checked = f'{day:%B} {day.day}, {day.year}'
    except ValueError:
        checked = ''
    found = re.search(r'style\.css\?v=([\w.-]+)', (root / 'casinos.html').read_text(encoding='utf-8'))
    version = found.group(1) if found else '20261230'

    folder = root / FOLDER
    folder.mkdir(exist_ok=True)
    keep = {'index.html'}
    write(folder / 'index.html', index_page(items, checked, version))
    for item in items:
        name = f"{item['id']}.html"
        keep.add(name)
        write(folder / name, casino_page(item, items, health, states, checked, version))
    for stale in folder.glob('*.html'):
        if stale.name not in keep:
            stale.unlink()
    return [f'{SITE}/{FOLDER}/'] + [f"{SITE}/{FOLDER}/{i['id']}.html" for i in items]


def urls(root):
    """Public URLs of whatever offer pages are already on disk."""
    folder = root / FOLDER
    if not (folder / 'index.html').exists():
        return []
    pages = sorted(p.name for p in folder.glob('*.html') if p.name != 'index.html')
    return [f'{SITE}/{FOLDER}/'] + [f'{SITE}/{FOLDER}/{name}' for name in pages]
