"""Daily site upkeep besides the sweepsgrail bonus scrape.

The workflow runs scripts/update_daily.py first, then this file.
Each step keeps the last good file if it fails. Nothing here invents
bonus offers. Deals are only deleted once their stated expiry has passed.

Link checks treat HTTP 404 and 410, NXDOMAIN, and connection refused as
dead. HTTP 401, 403, and 429 stay up, because those are usually bot walls.
"""
import datetime
import json
import os
import pathlib
import re
import socket
import ssl
import subprocess
import sys
import traceback
import urllib.error
import urllib.request
import xml.sax.saxutils
from concurrent.futures import ThreadPoolExecutor, as_completed
from zoneinfo import ZoneInfo

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bonus_pages  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
CENTRAL = ZoneInfo('America/Chicago')
SITE = 'https://chumpchange.win'
ISSUE_TITLE = 'Broken links on chumpchange.win'
ISSUE_MARKER = '<!-- chumpchange-broken-links -->'
STAMP = pathlib.Path(os.environ.get('CHUMPCHANGE_LINK_STAMP', '/tmp/chumpchange-link-check-ok'))
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
FEED_KEEP = 30
SITEMAP_PAGES = [
    f'{SITE}/',
    f'{SITE}/casinos.html',
    f'{SITE}/drops.html',
    f'{SITE}/bonus-links.html',
    f'{SITE}/school.html',
    f'{SITE}/partner.html',
    f'{SITE}/privacy.html',
    f'{SITE}/guides/missing-daily-free-coins.html',
]
ROBOTS = 'User-agent: *\nAllow: /\n\nSitemap: https://chumpchange.win/sitemap.xml\n'
WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']


def central_now():
    return datetime.datetime.now(CENTRAL)


def central_today():
    return central_now().date()


def atomic_write(path, text):
    path = pathlib.Path(path)
    if path.exists() and path.read_text() == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_text(text)
    tmp.replace(path)
    return True


def write_json(path, obj):
    return atomic_write(path, json.dumps(obj, indent=1, sort_keys=True) + '\n')


def read_json(path, default=None):
    path = pathlib.Path(path)
    try:
        return json.loads(path.read_text())
    except (OSError, json.JSONDecodeError):
        return default


def warn(msg):
    print(f'::warning::{msg}')


def norm_name(value):
    return re.sub(r'(casino|social|sweeps|\.us|\.com|\.cc|[^a-z0-9])', '', str(value or '').lower())


def load_excludes():
    """Casinos Cassie removed. The nightly scrape must not bring them back."""
    data = read_json(ROOT / 'data' / 'excludes.json', {}) or {}
    rows = data.get('casinos') if isinstance(data, dict) else []
    if not isinstance(rows, list):
        rows = []
    ids, names = set(), set()
    for row in rows:
        if not isinstance(row, dict):
            continue
        if row.get('id'):
            ids.add(str(row['id']))
            names.add(norm_name(row['id']))
        if row.get('name'):
            names.add(norm_name(row['name']))
    return ids, names


def is_excluded(row, ids, names):
    cid = str((row or {}).get('id') or '')
    name = str((row or {}).get('n') or (row or {}).get('name') or '')
    return cid in ids or norm_name(cid) in names or (name and norm_name(name) in names)


def daily_map(daily):
    raw = daily.get('casinos') if isinstance(daily, dict) else None
    if isinstance(raw, dict):
        return {key: row for key, row in raw.items() if isinstance(row, dict)}
    if isinstance(raw, list):
        out = {}
        for row in raw:
            if isinstance(row, dict) and row.get('id'):
                out[row['id']] = row
        return out
    return {}


def parse_directory(js=None):
    """Casino ids, names, welcome text, official URLs, and every referral URL.

    js is ignored. Listings live in data/casinos.json. Closed casinos and the
    exclude list are left out of link checks and the feed.
    """
    del js
    raw = read_json(ROOT / 'data' / 'casinos.json', []) or []
    if not isinstance(raw, list):
        raw = []
    ex_ids, ex_names = load_excludes()
    casinos, links = [], {}

    def add(url, label):
        url = (url or '').strip()
        if not url.startswith(('http://', 'https://')):
            return
        links.setdefault(url, [])
        if label not in links[url]:
            links[url].append(label)

    for row in raw:
        if not isinstance(row, dict) or not row.get('id'):
            continue
        if row.get('closedToNew') or is_excluded(row, ex_ids, ex_names):
            continue
        casino = {
            'id': row['id'],
            'name': row.get('n') or row['id'],
            'welcome': row.get('w') or '',
            'official': row.get('url') or '',
        }
        casinos.append(casino)
        affiliate = (row.get('affiliate') or '').strip()
        if affiliate:
            add(affiliate, f"{casino['name']} referral")
        for extra in row.get('extraInvites') or []:
            if isinstance(extra, dict):
                add(extra.get('url') or '', extra.get('label') or casino['name'])
        if casino['official']:
            add(casino['official'], f"{casino['name']} site")
    return casinos, links


def classify_http(code):
    if code in (404, 410):
        return 'dead'
    if code in (401, 403, 429):
        return 'blocked'
    if 200 <= code < 400:
        return 'ok'
    return 'unknown'


def classify_url_error(reason):
    """Return (status, detail, net_failure). net_failure means our path failed, not the site."""
    text = str(reason)
    low = text.lower()
    if isinstance(reason, socket.gaierror) or 'gaierror' in low:
        errno = getattr(reason, 'errno', None)
        # EAI_AGAIN is a resolver hiccup. NXDOMAIN and "no address" are a dead name.
        if errno == -3 or 'temporary failure' in low:
            return 'unknown', 'Temporary DNS failure', True
        return 'dead', 'DNS lookup failed', False
    if isinstance(reason, (TimeoutError, socket.timeout)) or 'timed out' in low:
        return 'unknown', 'Timed out', True
    if 'name or service not known' in low or 'nodename nor servname' in low or 'no address associated' in low:
        return 'dead', 'DNS lookup failed', False
    if 'temporary failure in name resolution' in low or 'network is unreachable' in low:
        return 'unknown', 'Temporary network failure', True
    if 'connection refused' in low:
        return 'dead', 'Connection refused', False
    if isinstance(reason, ssl.SSLError) or 'certificate' in low or 'ssl' in low:
        return 'unknown', 'TLS error', False
    if 'connection reset' in low or 'remote end closed' in low:
        return 'unknown', 'Connection reset', True
    return 'unknown', 'Request failed', True


def request_url(url, timeout=12):
    req = urllib.request.Request(url, headers={
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            try:
                resp.read(512)
            except Exception:
                pass
            code = getattr(resp, 'status', None) or resp.getcode()
            return {'status': classify_http(code), 'detail': f'HTTP {code}', 'net': False}
    except urllib.error.HTTPError as e:
        return {'status': classify_http(e.code), 'detail': f'HTTP {e.code}', 'net': False}
    except urllib.error.URLError as e:
        status, detail, net = classify_url_error(e.reason)
        return {'status': status, 'detail': detail, 'net': net}
    except Exception as e:
        status, detail, net = classify_url_error(e)
        return {'status': status, 'detail': detail, 'net': net}


def check_url(url, timeout=12):
    last = None
    for attempt in (1, 2):
        last = request_url(url, timeout=timeout)
        if not last.get('net') or attempt == 2:
            return last
    return last


def check_all(urls, checker=None, workers=10):
    checker = checker or check_url
    urls = list(dict.fromkeys(urls))
    results = {}
    if not urls:
        return results
    with ThreadPoolExecutor(max_workers=min(workers, len(urls))) as pool:
        futs = {pool.submit(checker, url): url for url in urls}
        for fut in as_completed(futs):
            url = futs[fut]
            try:
                results[url] = fut.result()
            except Exception as e:
                status, detail, net = classify_url_error(e)
                results[url] = {'status': status, 'detail': detail, 'net': net}
    return results


def merge_health(results, previous, today):
    """Combine a fresh check with the last file. None means keep the file as-is."""
    if not results:
        return None
    net = sum(1 for r in results.values() if r.get('net'))
    if len(results) >= 8 and net / len(results) >= 0.6:
        return None
    old = (previous or {}).get('links') or {}
    links = {}
    for url in sorted(results):
        fresh = results[url]
        if fresh.get('status') == 'unknown' and isinstance(old.get(url), dict) and old[url].get('status') in ('ok', 'blocked', 'dead'):
            links[url] = {'detail': old[url].get('detail') or 'Kept previous result', 'status': old[url]['status']}
        else:
            links[url] = {'detail': fresh.get('detail') or fresh.get('status') or 'unknown', 'status': fresh.get('status') or 'unknown'}
    return {'links': links, 'updated': today.isoformat()}


def step_links(today, checker=None):
    path = ROOT / 'data' / 'link-health.json'
    try:
        _, links = parse_directory()
        print(f'Checking {len(links)} links')
        results = check_all(links, checker=checker)
        merged = merge_health(results, read_json(path, {}), today)
        if merged is None:
            warn('Link check looked like a network outage. Keeping the last link-health file.')
            _stamp('kept')
            return
        write_json(path, merged)
        dead = [u for u, row in merged['links'].items() if row.get('status') == 'dead']
        blocked = sum(1 for row in merged['links'].values() if row.get('status') == 'blocked')
        ok = sum(1 for row in merged['links'].values() if row.get('status') == 'ok')
        print(f'Links: {ok} ok, {blocked} bot-blocked, {len(dead)} dead, {len(merged["links"])} checked')
        for url in dead:
            print(f'  dead {url} ({merged["links"][url].get("detail")})')
        _stamp('ok')
    except Exception:
        traceback.print_exc()
        warn('Link check failed. Keeping the last link-health file.')
        _stamp('kept')


def _stamp(value):
    try:
        STAMP.write_text(value + '\n')
    except OSError as e:
        print(f'Could not write link-check stamp: {e}')


def deal_is_expired(deal, today, now):
    if not isinstance(deal, dict):
        return False
    expires = deal.get('expires')
    if expires is None or expires == '':
        return False
    if isinstance(expires, str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}', expires):
        return expires < today.isoformat()
    text = str(expires).strip()
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', text):
        return text < today.isoformat()
    try:
        parsed = datetime.datetime.fromisoformat(text.replace('Z', '+00:00'))
    except ValueError:
        return False
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=CENTRAL)
    return parsed < now


def expire_deals(deals, today, now):
    return [d for d in deals if not deal_is_expired(d, today, now)]


def step_deals(today, now):
    path = ROOT / 'data' / 'deals.json'
    try:
        raw = path.read_text() if path.exists() else '[]'
        deals = json.loads(raw)
        if not isinstance(deals, list):
            warn('data/deals.json is not a list. Leaving it untouched.')
            return
        kept = expire_deals(deals, today, now)
        if len(kept) == len(deals):
            print(f'Deals: {len(kept)} live, none expired')
            return
        write_json(path, kept)
        print(f'Deals: removed {len(deals) - len(kept)} expired, {len(kept)} left')
    except Exception:
        traceback.print_exc()
        warn('Could not refresh deals. Keeping data/deals.json as it is.')


def ids_in_blob(path, blob):
    text = blob.decode('utf-8', 'replace')
    if str(path).endswith('.json'):
        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            return []
        if isinstance(data, list):
            return [row.get('id') for row in data if isinstance(row, dict) and row.get('id')]
        return []
    return re.findall(r'"id": "([^"]+)"', text)


def first_seen_dates():
    """Earliest day each id appears. Old ids live in common.js history. New ones live in data/casinos.json."""
    first = {}
    for path in ('common.js', 'data/casinos.json'):
        try:
            log = subprocess.check_output(
                ['git', 'log', '--reverse', '--format=%H%x09%cs', '--', path],
                cwd=ROOT, text=True)
        except subprocess.CalledProcessError:
            continue
        for line in log.splitlines():
            if not line.strip() or '\t' not in line:
                continue
            sha, day = line.split('\t', 1)
            try:
                blob = subprocess.check_output(['git', 'show', f'{sha}:{path}'], cwd=ROOT)
            except subprocess.CalledProcessError:
                continue
            for cid in ids_in_blob(path, blob):
                if cid:
                    first.setdefault(cid, day)
    return first


def build_casino_meta(today, dates, ids):
    known = {cid: dates[cid] for cid in ids if cid in dates}
    if not known:
        raise RuntimeError('git history did not contain any current casino id')
    counts = {}
    for day in known.values():
        counts[day] = counts.get(day, 0) + 1
    original = min(counts, key=lambda day: (-counts[day], day))
    added = {cid: day for cid, day in sorted(known.items()) if day != original}
    return {'added': added, 'generated': today.isoformat(), 'original': original}


def step_meta(today):
    path = ROOT / 'data' / 'casinos-meta.json'
    try:
        casinos, _ = parse_directory()
        meta = build_casino_meta(today, first_seen_dates(), [c['id'] for c in casinos])
        write_json(path, meta)
        print(f'Casino dates: original {meta["original"]}, {len(meta["added"])} added later')
    except Exception:
        traceback.print_exc()
        warn('Could not rebuild casino dates. Keeping data/casinos-meta.json.')


def pretty_date(day):
    return f'{MONTHS[day.month - 1]} {day.day}, {day.year}'


def esc(text):
    return xml.sax.saxutils.escape(str(text if text is not None else ''))


def load_inputs():
    daily = read_json(ROOT / 'data' / 'daily.json', {}) or {}
    deals = read_json(ROOT / 'data' / 'deals.json', []) or []
    meta = read_json(ROOT / 'data' / 'casinos-meta.json', {}) or {}
    if not isinstance(deals, list):
        deals = []
    casinos, _ = parse_directory()
    return daily, deals, meta, casinos


def new_casinos(casinos, meta, today):
    added = meta.get('added') if isinstance(meta.get('added'), dict) else {}
    original = meta.get('original') if isinstance(meta.get('original'), str) else ''
    rows = []
    for c in casinos:
        day = added.get(c['id'], original)
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', day or ''):
            continue
        if original and day == original:
            continue
        age = (today - datetime.date.fromisoformat(day)).days
        if 0 <= age < 7:
            rows.append({**c, 'added': day, 'age': age})
    rows.sort(key=lambda r: (r['added'], r['name']), reverse=True)
    return rows


def live_deals(deals, today, now):
    return [d for d in deals if isinstance(d, dict) and d.get('title') and not deal_is_expired(d, today, now)]


def feed_html(today, daily, deals, meta, casinos, now):
    parts = [
        f'<p>Free Sweeps Coin check for {esc(pretty_date(today))}. '
        f'<a href="{SITE}/">Open Chump Change</a>.</p>'
    ]
    changes = [c for c in (daily.get('changes') or []) if isinstance(c, dict) and c.get('day') == today.isoformat()]
    ratings = daily_map(daily)
    high = sum(1 for row in ratings.values() if isinstance(row, dict) and row.get('daily') == 'High')
    parts.append('<h2>Daily offers</h2>')
    if changes:
        items = []
        for c in changes:
            items.append(
                f'<li>{esc(c.get("n") or c.get("id") or "Site")} {esc(c.get("field") or "offer")}: '
                f'{esc(c.get("from") or "-")} → {esc(c.get("to") or "-")}</li>'
            )
        parts.append('<ul>' + ''.join(items) + '</ul>')
    else:
        parts.append('<p>No sign-up or daily offer changes recorded today.</p>')
    if ratings:
        parts.append(f'<p>{high} sites are rated High for a daily freebie.</p>')
    parts.append(f'<p><a href="{SITE}/drops.html">Today\'s drops and daily checklist</a>.</p>')

    parts.append('<h2>Deals</h2>')
    current = live_deals(deals, today, now)
    if current:
        items = []
        for d in current:
            end = d.get('expires') or ''
            end_bit = f' Ends {esc(end)}.' if end else ''
            items.append(f'<li>{esc(d.get("title"))} — {esc(d.get("casino") or "Site")}.{end_bit}</li>')
        parts.append('<ul>' + ''.join(items) + '</ul>')
    else:
        parts.append('<p>No dated deals are live. Expired rows are removed automatically, and nothing is invented.</p>')
    parts.append(f'<p><a href="{SITE}/#deals">Deals on the site</a>.</p>')

    parts.append('<h2>New sites</h2>')
    fresh = new_casinos(casinos, meta, today)
    added_today = [c for c in fresh if c['age'] == 0]
    if added_today:
        items = [
            f'<li>{esc(c["name"])} — added {esc(pretty_date(datetime.date.fromisoformat(c["added"])))}'
            f'{(" — " + esc(c["welcome"])) if c.get("welcome") else ""}</li>'
            for c in added_today
        ]
        parts.append('<ul>' + ''.join(items) + '</ul>')
    else:
        parts.append('<p>No new site was added today.</p>')
    rest = [c for c in fresh if c['age'] != 0]
    if rest:
        names = ', '.join(esc(c['name']) for c in rest)
        parts.append(f'<p>Still new this week: {names}.</p>')
    parts.append(f'<p><a href="{SITE}/casinos.html">Full site list</a>.</p>')
    return ''.join(parts)


def rfc822_1am_central(day):
    local = datetime.datetime(day.year, day.month, day.day, 1, 0, tzinfo=CENTRAL)
    gmt = local.astimezone(datetime.timezone.utc)
    return f'{WEEKDAYS[gmt.weekday()]}, {gmt.day:02d} {MONTHS[gmt.month - 1]} {gmt.year} {gmt:%H:%M:%S} GMT'


def cdata(text):
    return '<![CDATA[' + text.replace(']]>', ']]]]><![CDATA[>') + ']]>'


def render_feed(items):
    rows = []
    for item in items:
        day = datetime.date.fromisoformat(item['date'])
        rows.append(
            '    <item>\n'
            f'      <title>{esc(item["title"])}</title>\n'
            f'      <link>{SITE}/</link>\n'
            f'      <guid isPermaLink="false">{esc(item["guid"])}</guid>\n'
            f'      <pubDate>{rfc822_1am_central(day)}</pubDate>\n'
            f'      <description>{cdata(item["html"])}</description>\n'
            '    </item>'
        )
    last = items[0]['date'] if items else central_today().isoformat()
    build = rfc822_1am_central(datetime.date.fromisoformat(last))
    body = '\n'.join(rows)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        '  <channel>\n'
        '    <title>Chump Change daily drop</title>\n'
        f'    <link>{SITE}/</link>\n'
        f'    <atom:link href="{SITE}/feed.xml" rel="self" type="application/rss+xml"/>\n'
        '    <description>Daily free Sweeps Coin offers, deals, and new social games sites from Chump Change. No purchase necessary.</description>\n'
        '    <language>en-us</language>\n'
        f'    <lastBuildDate>{build}</lastBuildDate>\n'
        f'{body}\n'
        '  </channel>\n'
        '</rss>\n'
    )


def upsert_feed_item(archive, item):
    items = [i for i in archive if i.get('date') != item['date']]
    items.append(item)
    items.sort(key=lambda i: i.get('date') or '', reverse=True)
    return items[:FEED_KEEP]


def step_feed(today, now):
    path = ROOT / 'feed.xml'
    archive_path = ROOT / 'data' / 'feed-archive.json'
    try:
        daily, deals, meta, casinos = load_inputs()
        item = {
            'date': today.isoformat(),
            'guid': f'{SITE}/#drop-{today.isoformat()}',
            'html': feed_html(today, daily, deals, meta, casinos, now),
            'title': f'Chump Change daily drop for {pretty_date(today)}',
        }
        previous = read_json(archive_path, {}) or {}
        old_items = previous.get('items') if isinstance(previous.get('items'), list) else []
        old_items = [i for i in old_items if isinstance(i, dict) and i.get('date')]
        items = upsert_feed_item(old_items, item)
        rows = read_json(ROOT / 'data' / 'casinos.json', []) or []
        items = [{**i, **{k: (bonus_pages.wording.clean_html(i[k], rows) if k == 'html'
                              else bonus_pages.wording.clean(i[k], bonus_pages.wording.brand_names(rows)))
                          for k in ('html', 'title') if isinstance(i.get(k), str)}} for i in items]
        feed = render_feed(items)
        atomic_write(path, feed)
        write_json(archive_path, {'items': items})
        print(f'Feed: {len(items)} day(s), latest {item["date"]}')
    except Exception:
        traceback.print_exc()
        warn('Could not rebuild feed.xml. Keeping the last feed.')


def step_bonus_pages():
    try:
        ids, names = load_excludes()
        daily = daily_map(read_json(ROOT / 'data' / 'daily.json', {}) or {})
        pages = bonus_pages.build(ROOT, daily, lambda row: is_excluded(row, ids, names), atomic_write)
        print(f'Bonus pages: {len(pages)}')
    except Exception:
        traceback.print_exc()
        warn('Could not rebuild the bonus pages. Keeping the last pages.')


def render_sitemap(today):
    urls = '\n'.join(
        f'  <url><loc>{page}</loc><lastmod>{today.isoformat()}</lastmod></url>'
        for page in SITEMAP_PAGES + bonus_pages.urls(ROOT)
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f'{urls}\n'
        '</urlset>\n'
    )


def step_sitemap(today):
    try:
        atomic_write(ROOT / 'sitemap.xml', render_sitemap(today))
        robots = ROOT / 'robots.txt'
        if not robots.exists():
            atomic_write(robots, ROBOTS)
            print('Added robots.txt')
        elif robots.read_text() != ROBOTS and 'Sitemap:' not in robots.read_text():
            warn('robots.txt has no Sitemap line. Leaving the existing file in place.')
        print('Sitemap refreshed')
    except Exception:
        traceback.print_exc()
        warn('Could not refresh sitemap.xml. Keeping the last sitemap.')


def site_payload(today, previous=None):
    """Refresh the date and keep the GoatCounter code. A bad code falls back to chumpchange."""
    prev = previous if isinstance(previous, dict) else {}
    code = str(prev.get('goatcounter') or 'chumpchange').strip().lower()
    if not re.fullmatch(r'[a-z0-9-]+', code):
        code = 'chumpchange'
    return {
        'goatcounter': code,
        'timezone': 'America/Chicago',
        'updated': today.isoformat(),
    }


def step_site(today):
    try:
        path = ROOT / 'data' / 'site.json'
        write_json(path, site_payload(today, read_json(path, {}) or {}))
        print(f'Site timestamp: {today.isoformat()} America/Chicago')
    except Exception:
        traceback.print_exc()
        warn('Could not write data/site.json. Keeping the last timestamp.')


def dead_urls_from_health(health, labels):
    rows = []
    links = (health or {}).get('links') or {}
    for url in sorted(links):
        row = links[url]
        if not isinstance(row, dict) or row.get('status') != 'dead':
            continue
        rows.append({
            'detail': row.get('detail') or 'Dead',
            'labels': labels.get(url) or ['Link'],
            'url': url,
        })
    return rows


def issue_body(today, rows):
    urls = '\n'.join(r['url'] for r in rows)
    lines = [
        ISSUE_MARKER,
        '<!-- dead-urls',
        urls,
        '-->',
        '',
        f'Checked {today.isoformat()} by the daily site job (1:00 AM US Central).',
        '',
        'A link is listed only when the check got HTTP 404 or 410, a DNS name that does not exist, or a connection refusal. HTTP 403 and other bot-blocks stay on the site. Timeouts keep the previous result.',
        '',
        'The site mutes a dead link. If a referral URL is dead and the casino\'s own URL still answers, the button goes to the casino site instead. Nothing else on the card is removed, so the claimed-today tracker and the SC total stay put.',
        '',
        'No secret is required. Replace a bad referral link in the admin dashboard (or in `data/casinos.json`). The next daily run clears it from this issue once the URL answers again.',
        '',
        '## Dead links',
        '',
    ]
    if not rows:
        lines.append('None.')
    for r in rows:
        who = '; '.join(r['labels'])
        lines.append(f'- **{who}** — {r["url"]} — {r["detail"]}')
    lines.append('')
    return '\n'.join(lines)


def urls_in_issue(body):
    m = re.search(r'<!-- dead-urls\n([\s\S]*?)\n-->', body or '')
    if not m:
        return None
    return [line.strip() for line in m.group(1).splitlines() if line.strip()]


def issue_action(existing, dead_urls):
    """What to do with the single broken-link issue. existing is a GitHub issue dict or None."""
    if not dead_urls:
        if existing and existing.get('state') == 'open':
            return 'close'
        return 'skip'
    current = urls_in_issue((existing or {}).get('body'))
    same = current is not None and current == list(dead_urls)
    if not existing:
        return 'create'
    if existing.get('state') != 'open':
        return 'reopen'
    if same:
        return 'skip'
    return 'update'


def github_api(method, path, token, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        'https://api.github.com' + path,
        data=data,
        method=method,
        headers={
            'Accept': 'application/vnd.github+json',
            'Authorization': f'Bearer {token}',
            'User-Agent': 'chumpchange-maintain',
            'X-GitHub-Api-Version': '2022-11-28',
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        detail = e.read().decode('utf-8', 'replace')[:500]
        raise RuntimeError(f'GitHub API {method} {path} failed: HTTP {e.code} {detail}') from None


def find_issue(token, repo):
    page = 1
    found = []
    while page <= 5:
        batch = github_api('GET', f'/repos/{repo}/issues?state=all&per_page=100&page={page}', token)
        if not isinstance(batch, list) or not batch:
            break
        for item in batch:
            if 'pull_request' in item:
                continue
            if item.get('title') == ISSUE_TITLE or ISSUE_MARKER in (item.get('body') or ''):
                found.append(item)
        if len(batch) < 100:
            break
        page += 1
    opens = [i for i in found if i.get('state') == 'open']
    pool = opens or found
    if not pool:
        return None
    pool.sort(key=lambda i: i.get('updated_at') or '', reverse=True)
    return pool[0]


def sync_issues():
    token = os.environ.get('GITHUB_TOKEN') or os.environ.get('GH_TOKEN')
    repo = os.environ.get('GITHUB_REPOSITORY')
    if not token or not repo:
        print('Skipping broken-link issue: GITHUB_TOKEN or GITHUB_REPOSITORY is not set. No owner secret is required in Actions; the workflow passes the built-in token.')
        return 0
    try:
        stamp = STAMP.read_text().strip() if STAMP.exists() else ''
    except OSError:
        stamp = ''
    if stamp != 'ok':
        print('Link check did not refresh this run. Leaving the GitHub issue unchanged.')
        return 0
    try:
        _, labels = parse_directory()
        health = read_json(ROOT / 'data' / 'link-health.json', {})
        rows = dead_urls_from_health(health, labels)
        today = central_today()
        existing = find_issue(token, repo)
        action = issue_action(existing, [r['url'] for r in rows])
        print(f'Broken-link issue action: {action} ({len(rows)} dead)')
        if action == 'skip':
            return 0
        body = issue_body(today, rows)
        if action == 'create':
            github_api('POST', f'/repos/{repo}/issues', token, {'title': ISSUE_TITLE, 'body': body})
            return 0
        number = existing['number']
        if action == 'close':
            github_api('POST', f'/repos/{repo}/issues/{number}/comments', token, {
                'body': f'All checked links responded on {today.isoformat()}. Closing this issue. A later dead link will reopen it.',
            })
            github_api('PATCH', f'/repos/{repo}/issues/{number}', token, {'state': 'closed', 'body': body})
            return 0
        state = 'open'
        github_api('PATCH', f'/repos/{repo}/issues/{number}', token, {'title': ISSUE_TITLE, 'body': body, 'state': state})
        return 0
    except Exception:
        traceback.print_exc()
        warn('Could not update the broken-link issue.')
        return 1


def maintain():
    today = central_today()
    now = central_now()
    print(f'Maintain {today.isoformat()} America/Chicago')
    step_deals(today, now)
    step_meta(today)
    step_links(today)
    step_feed(today, now)
    step_bonus_pages()
    step_sitemap(today)
    step_site(today)
    return 0


def main(argv):
    if '--sync-issues' in argv:
        return sync_issues()
    return maintain()


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
