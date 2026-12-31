#!/usr/bin/env python3
"""Collect public bonus links and codes, and rebuild bonus-links.html.

Runs several times a day from .github/workflows/bonus-links.yml. It reads only
public pages listed in data/bonus-link-sources.json, with no login and no
browser, and respects each site's robots.txt.

What gets kept:
  - promo_pages: promos on a casino's own promotions page, but only when the
    promo's own page states an end date or time. Standing programs (sign-up,
    daily login, VIP, refer-a-friend, winners lists) are skipped.
  - telegram_codes: bonus codes posted on a casino's official public Telegram
    channel (t.me/s/<channel> preview).
  - manual: entries added by hand in data/bonus-links-manual.json.

Rules: bonus text is copied as published. An expiry is stored only when the
source states one. Links must point to the casino's own domains (or the
official Telegram post), never to track.* affiliate addresses, and never carry
someone else's referral code. If a source fails, its previous items stay.
"""
import datetime
import html
import json
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from zoneinfo import ZoneInfo

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import wording  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
SITE = 'https://chumpchange.win'
PAGE = ROOT / 'bonus-links.html'
OUT = DATA / 'bonus-links.json'
CENTRAL = ZoneInfo('America/Chicago')
EASTERN = ZoneInfo('America/New_York')
PACIFIC = ZoneInfo('America/Los_Angeles')
UTC = datetime.timezone.utc

UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
PROMO_KEEP_DAYS = 14      # a promo with no stated expiry leaves after this many days
DEFAULT_CODE_HOURS = 48   # Telegram codes leave after this many hours unless the source says otherwise
MANUAL_KEEP_DAYS = 14
MAX_DETAIL_PAGES = 25

STANDING = re.compile(
    r'sign-?up|daily-?(?:login|bonus)|login-bonus|login|refer|friend|vip|winner|sister|multibrand|jackpot|hall-of-fame|'
    r'loyalty|prestige|reward|achievement|vault|preview|follow-us|social',
    re.I)
WINNERS_TITLE = re.compile(r'\bwinners?\b', re.I)

MONTHS = {m: i for i, m in enumerate(
    ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], 1)}
MONTH_RE = r'(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?'
DAY_RE = r'(\d{1,2})(?:st|nd|rd|th)?'
TIME_RE = r'(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?'
TZ_RE = r'(EST|EDT|ET|CST|CDT|CT|PST|PDT|PT|UTC|GMT)'
ZONES = {'EST': datetime.timezone(datetime.timedelta(hours=-5)), 'EDT': datetime.timezone(datetime.timedelta(hours=-4)),
         'ET': EASTERN, 'CST': datetime.timezone(datetime.timedelta(hours=-6)),
         'CDT': datetime.timezone(datetime.timedelta(hours=-5)), 'CT': CENTRAL,
         'PST': datetime.timezone(datetime.timedelta(hours=-8)), 'PDT': datetime.timezone(datetime.timedelta(hours=-7)),
         'PT': PACIFIC, 'UTC': UTC, 'GMT': UTC}

REFERRAL_KEYS = {'ref', 'refer', 'referral', 'referralcode', 'referral_code', 'raf', 'invite', 'invitecode',
                 'invite_code', 'r', 'c', 'u', 'aff', 'affid', 'aff_id', 'btag', 'clickid', 'subid', 'promo_ref'}
REFERRAL_PATH = re.compile(r'/(refer|referral|invite|signup|sign-up|r)/[^/]+', re.I)


# ---------------------------------------------------------------- files

def read_json(path, default):
    try:
        return json.loads(pathlib.Path(path).read_text(encoding='utf-8'))
    except FileNotFoundError:
        return default
    except Exception as err:  # broken file: say so, caller decides
        print(f'::warning::Could not read {path}: {err}')
        return default


def write_text(path, text):
    path = pathlib.Path(path)
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_text(text, encoding='utf-8')
    tmp.replace(path)


def dump_json(obj):
    return json.dumps(obj, indent=1, ensure_ascii=False) + '\n'


# ---------------------------------------------------------------- fetching

class Fetcher:
    """Plain HTTP GET with a robots.txt check per host. Tests replace get()."""

    def __init__(self, timeout=20, delay=1.0):
        self.timeout, self.delay = timeout, delay
        self.robots = {}
        self.last = 0.0

    def _open(self, url):
        req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8',
                                                   'Accept-Language': 'en-US,en;q=0.9'})
        return urllib.request.urlopen(req, timeout=self.timeout)

    def allowed(self, url):
        parts = urllib.parse.urlsplit(url)
        host = parts.netloc.lower()
        if host not in self.robots:
            rp = urllib.robotparser.RobotFileParser()
            try:
                with self._open(f'{parts.scheme}://{host}/robots.txt') as resp:
                    rp.parse(resp.read().decode('utf-8', 'replace').splitlines())
            except urllib.error.HTTPError as err:
                if err.code in (401, 403):
                    rp.disallow_all = True
                else:
                    rp.allow_all = True  # no robots.txt means nothing is disallowed
            except Exception:
                rp.allow_all = True
            self.robots[host] = rp
        return self.robots[host].can_fetch(UA, url)

    def get(self, url):
        host = urllib.parse.urlsplit(url).netloc.lower()
        if host.startswith('track.'):
            raise RuntimeError('refusing to request an affiliate tracking link')
        if not self.allowed(url):
            raise RuntimeError(f'robots.txt disallows {url}')
        wait = self.delay - (time.monotonic() - self.last)
        if wait > 0:
            time.sleep(wait)
        try:
            with self._open(url) as resp:
                final = resp.geturl()
                body = resp.read(4_000_000).decode('utf-8', 'replace')
        finally:
            self.last = time.monotonic()
        if re.search(r'[?&]auth=login|/login\b', final):
            raise RuntimeError(f'{url} redirected to a login page')
        return final, body


# ---------------------------------------------------------------- text helpers

def clean_text(fragment):
    fragment = re.sub(r'(?is)<(script|style|noscript|svg)[^>]*>.*?</\1>', ' ', fragment)
    fragment = re.sub(r'(?i)<br\s*/?>', ' ', fragment)
    text = html.unescape(re.sub(r'<[^>]+>', ' ', fragment))
    return re.sub(r'\s+', ' ', text).strip()


def page_text(doc):
    return clean_text(doc)


def norm_url(url):
    parts = urllib.parse.urlsplit(url.strip())
    path = parts.path.rstrip('/') or '/'
    return urllib.parse.urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, parts.query, ''))


def host_allowed(url, allowed):
    host = urllib.parse.urlsplit(url).netloc.lower().split(':')[0]
    if not host or host.startswith('track.'):
        return False
    return any(host == a or host.endswith('.' + a) for a in (h.lower() for h in allowed))


def referral_params(url):
    q = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)
    return {k for k in q if k.lower() in REFERRAL_KEYS}


def own_referral_values(row):
    """Referral values that belong to Cassie, taken from her own links on file."""
    vals = set()
    urls = [row.get('affiliate') or ''] + [e.get('url', '') for e in row.get('extraInvites') or [] if isinstance(e, dict)]
    for u in urls:
        for k, vs in urllib.parse.parse_qs(urllib.parse.urlsplit(u).query).items():
            if k.lower() in REFERRAL_KEYS:
                vals.update(v.lower() for v in vs)
        m = REFERRAL_PATH.search(urllib.parse.urlsplit(u).path)
        if m:
            vals.add(u.rstrip('/').rsplit('/', 1)[-1].lower())
    return vals


def link_problem(url, allowed, row):
    """Why a link can't be published, or '' if it is fine."""
    if not re.match(r'https://', url or ''):
        return 'not an https link'
    if not host_allowed(url, allowed):
        return 'points to an unrelated domain'
    keys = referral_params(url)
    if keys:
        q = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)
        mine = own_referral_values(row)
        for k in keys:
            if any(v.lower() not in mine for v in q[k]):
                return "carries someone else's referral code"
    m = REFERRAL_PATH.search(urllib.parse.urlsplit(url).path)
    if m and url.rstrip('/').rsplit('/', 1)[-1].lower() not in own_referral_values(row):
        return "carries someone else's referral code"
    return ''


# ---------------------------------------------------------------- dates

def _month(name):
    return MONTHS[name[:3].lower()]


def _year_for(month, now):
    """Year for a month written without one: the nearest year to today."""
    today = now.astimezone(CENTRAL).date()
    best = min((datetime.date(y, month, 1) for y in (today.year - 1, today.year, today.year + 1)),
               key=lambda d: abs((d - today).days))
    return best.year


def _make(year, month, day, hour, minute, tzname, default_zone):
    zone = ZONES.get((tzname or '').upper(), default_zone)
    try:
        return datetime.datetime(year, month, day, hour, minute, tzinfo=zone)
    except ValueError:
        return None


def _hour(h, ampm):
    h = int(h) % 12
    return h + 12 if ampm.lower() == 'p' else h


END_PATTERNS = [
    # "The tournament runs from December 28, 2026, at 12:00 PM EST to December 29, 2026, at 11:59 AM EST"
    ('range_to', re.compile(r'\b(?:runs?\s+from|from)\s+' + MONTH_RE + r'\s+' + DAY_RE + r'(?:,?\s*(\d{4}))?.{0,40}?\b(?:to|through|until|-|–)\s+'
                            + MONTH_RE + r'\s+' + DAY_RE + r'(?:,?\s*(\d{4}))?(?:,?\s*(?:at\s+)?' + TIME_RE + r')?\s*' + TZ_RE + r'?', re.I)),
    # "Event runs from November 30th, 2026 through January 4th, 2027"
    # (same pattern as above)
    # "The challenge ends on Dec 29 at 10:59 AM EST", "Event ends December 29th at 12:59 PM EST",
    # "CHRISTMAS PRIZE DROPS END Dec 29th at 11:59 AM EST", "The deadline is December 29 at 11:59 AM EST"
    ('ends', re.compile(r'\b(?:ends?|deadline(?:\s+is)?|expires?|valid\s+(?:until|through|till)|available\s+(?:until|through)|until)\s*(?:on\s+)?:?\s*'
                        r'(?:[A-Z][a-z]+day,?\s+)?' + MONTH_RE + r'\s+' + DAY_RE + r'(?:,?\s*(\d{4}))?(?:,?\s*(?:at\s+)?' + TIME_RE + r')?\s*' + TZ_RE + r'?', re.I)),
]


def find_expiry(text, now):
    """Return (expiry dict, phrase) from stated end dates, or (None, '').

    expiry = {'at': iso datetime} when a time is stated, else {'date': 'YYYY-MM-DD'}.
    Only phrases that say when something ends are used.
    """
    found = []
    for kind, pat in END_PATTERNS:
        for m in pat.finditer(text):
            g = m.groups()
            if kind == 'range_to':
                _, _, _, mon, day, year, hh, mm, ap, tz = g
            else:
                mon, day, year, hh, mm, ap, tz = g
            month = _month(mon)
            year = int(year) if year else _year_for(month, now)
            if hh:
                dt = _make(year, month, int(day), _hour(hh, ap), int(mm or 0), tz, EASTERN)
                if dt:
                    found.append((dt, {'at': dt.isoformat()}, m.group(0).strip()))
            else:
                try:
                    d = datetime.date(year, month, int(day))
                except ValueError:
                    continue
                # date only: stays up through that day, Eastern time
                dt = datetime.datetime(d.year, d.month, d.day, 23, 59, tzinfo=EASTERN)
                found.append((dt, {'date': d.isoformat()}, m.group(0).strip()))
    if not found:
        return None, ''
    found.sort(key=lambda x: x[0])
    return found[0][1], found[0][2]


def parse_manual_expiry(value, tzname):
    value = str(value or '').strip()
    if not value:
        return None
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', value):
        datetime.date.fromisoformat(value)
        return {'date': value}
    dt = datetime.datetime.fromisoformat(value)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=ZONES.get(str(tzname or 'CT').upper(), CENTRAL))
    return {'at': dt.isoformat()}


def expiry_end(item):
    exp = item.get('expires')
    if not exp:
        return None
    if exp.get('at'):
        return datetime.datetime.fromisoformat(exp['at'])
    if exp.get('date'):
        d = datetime.date.fromisoformat(exp['date'])
        return datetime.datetime(d.year, d.month, d.day, 23, 59, 59, tzinfo=EASTERN)
    return None


def parse_iso(value):
    try:
        dt = datetime.datetime.fromisoformat(str(value))
        return dt if dt.tzinfo else dt.replace(tzinfo=CENTRAL)
    except Exception:
        return None


def is_expired(item, now):
    end = expiry_end(item)
    return bool(end and end < now)


def too_old(item, now, sources_by_id):
    if item.get('expires'):
        return False
    if item.get('kind') == 'code':
        posted = parse_iso(item.get('posted')) or parse_iso(item.get('found'))
        hours = (sources_by_id.get(item.get('sourceId')) or {}).get('keepHours', DEFAULT_CODE_HOURS)
        return bool(posted and now - posted > datetime.timedelta(hours=hours))
    found = parse_iso(item.get('found'))
    days = MANUAL_KEEP_DAYS if item.get('manual') else PROMO_KEEP_DAYS
    return bool(found and now - found > datetime.timedelta(days=days))


# ---------------------------------------------------------------- parsers

PROMO_HREF = re.compile(r'href="([^"#]*?/promotions?/[^"#?]+)"', re.I)


def promo_links(listing_html, base_url, allowed):
    """Promo detail links on a promotions listing page, in page order."""
    out, seen = [], set()
    for href in PROMO_HREF.findall(listing_html):
        url = urllib.parse.urljoin(base_url, html.unescape(href))
        key = norm_url(url)
        if key in seen or not host_allowed(url, allowed):
            continue
        slug = urllib.parse.urlsplit(url).path.rstrip('/').rsplit('/', 1)[-1]
        if not slug or slug in ('promo', 'promotions') or STANDING.search(slug):
            continue
        seen.add(key)
        out.append(url)
    return out[:MAX_DETAIL_PAGES]


def promo_title(detail_html, url):
    for pat in (r'(?is)<h1[^>]*>(.*?)</h1>', r'(?is)<meta\s+property="og:title"\s+content="([^"]*)"', r'(?is)<title[^>]*>(.*?)</title>'):
        for m in re.findall(pat, detail_html):
            t = clean_text(m)
            # "The Zula Express Monthly - Zula Casino Promotion | December 2026" -> the promo name only
            t = re.split(r'\s+[|⬬]\s+|\s+-\s+(?=[^-]*\b(?:casino|promotion)\b)', t, flags=re.I)[0].strip()
            if t and not re.fullmatch(r'(?i).*\bpromotions?\b', t):
                return t
    slug = urllib.parse.urlsplit(url).path.rstrip('/').rsplit('/', 1)[-1]
    return slug.replace('-', ' ').strip().title()


def prize_pool(text):
    """The prize pool sentence as published, only when it names coin amounts."""
    amount = r'(?:(?:GC|SC|FC)\s*)?[\d,.]+\s*[KM]?\s*(?:GC|SC|FC)?'
    pats = [
        # "The total prize pool for this challenge is an exciting GC 60,000,000 + FC 300,000!"
        r'(?i)(?:total\s+)?prize pool(?:\s+for\s+this\s+\w+)?(?:\s+is(?:\s+an\s+exciting)?)?\s*:?\s*('
        + amount + r'(?:\s*\+\s*' + amount + r')*)',
        # "6,000 SC Total Prize Pool"
        r'(?i)(' + amount + r'\s+total prize pool)',
    ]
    for pat in pats:
        m = re.search(pat, text)
        if m and re.search(r'\d', m.group(1)) and re.search(r'(?i)GC|SC|FC', m.group(1)):
            return m.group(0).strip()
    return ''


def collect_promo_pages(source, fetcher, now, previous):
    final, listing = fetcher.get(source['url'])
    allowed = source.get('allowedHosts') or [urllib.parse.urlsplit(source['url']).netloc]
    links = promo_links(listing, final, allowed)
    if not links and 'promotion' not in listing.lower():
        raise RuntimeError('promotions page did not look like a promotions page')
    prev_by_link = {norm_url(i['link']): i for i in previous}
    items, problems = [], []
    for url in links:
        try:
            detail_url, doc = fetcher.get(url)
        except Exception as err:
            problems.append(f'{url}: {err}')
            old = prev_by_link.get(norm_url(url))
            if old:
                items.append(old)
            continue
        text = page_text(doc)
        title = promo_title(doc, url)
        if WINNERS_TITLE.search(title):
            continue
        expires, phrase = find_expiry(text, now)
        if not expires:
            continue  # no stated end: a standing promo, not a time-limited bonus
        old = prev_by_link.get(norm_url(url)) or prev_by_link.get(norm_url(detail_url))
        item = {
            'casino': source['casino'],
            'kind': 'promo',
            'text': title,
            'link': detail_url.split('#')[0],
            'source': source['url'],
            'sourceId': source['id'],
            'found': old['found'] if old else now.isoformat(timespec='minutes'),
            'expires': expires,
            'expiresText': phrase,
        }
        prize = prize_pool(text)
        if prize:
            item['prize'] = prize
        items.append(item)
    return items, problems


TG_MSG = re.compile(r'(?s)data-post="([^"]+)".*?(?:<div class="tgme_widget_message_text[^>]*>(.*?)</div>)?.*?<time datetime="([^"]+)"')
CODE_HEAD = re.compile(r'(?i)code\s*drop')
CODE_RE = re.compile(r'\b([A-Z0-9]{6,12})\b')


def collect_telegram(source, fetcher, now, previous):
    _, doc = fetcher.get(source['url'])
    channel = source.get('channel') or urllib.parse.urlsplit(source['url']).path.rstrip('/').rsplit('/', 1)[-1]
    chunks = doc.split('data-post="')[1:]
    if not chunks:
        raise RuntimeError('no public posts found on the Telegram preview')
    prev_by_link = {norm_url(i['link']): i for i in previous}
    items = []
    for chunk in chunks:
        post = chunk.split('"', 1)[0]
        if not post.lower().startswith(channel.lower() + '/'):
            continue
        m = re.search(r'(?s)<div class="tgme_widget_message_text[^>]*>(.*?)</div>', chunk)
        t = re.search(r'<time datetime="([^"]+)"', chunk)
        if not m or not t:
            continue
        raw = m.group(1)
        text = clean_text(raw)
        if not CODE_HEAD.search(text):
            continue
        posted = datetime.datetime.fromisoformat(t.group(1))
        head_end = CODE_HEAD.search(text).end()
        code = ''
        for c in CODE_RE.findall(text[head_end:head_end + 40]):
            if re.search(r'\d', c) or c.isupper():
                code = c
                break
        prize = ''
        pm = re.search(r'(?i)prize:\s*(.+?)(?:\s*\*\s*requirements|\s*requirements|$)', text)
        if pm:
            prize = pm.group(1).strip()
        link = f'https://t.me/{post}'
        old = prev_by_link.get(norm_url(link))
        item = {
            'casino': source['casino'],
            'kind': 'code',
            'text': text,
            'link': link,
            'source': source['url'],
            'sourceId': source['id'],
            'found': old['found'] if old else now.isoformat(timespec='minutes'),
            'posted': posted.isoformat(),
        }
        if code:
            item['code'] = code
        if prize:
            item['prize'] = prize
        items.append(item)
    return items, []


COLLECTORS = {'promo_pages': collect_promo_pages, 'telegram_codes': collect_telegram}


# ---------------------------------------------------------------- manual

def manual_items(manual, casinos, now, previous):
    rows = manual.get('items', []) if isinstance(manual, dict) else []
    prev_by_key = {(i['casino'], norm_url(i['link'])): i for i in previous}
    out, problems = [], []
    for n, row in enumerate(rows, 1):
        if not isinstance(row, dict):
            problems.append(f'manual entry {n}: not an object')
            continue
        cid = str(row.get('casino') or '').strip()
        link = str(row.get('link') or '').strip()
        text = str(row.get('text') or '').strip()
        if cid not in casinos or not link or not text:
            problems.append(f'manual entry {n}: needs a known casino id, text and link')
            continue
        c = casinos[cid]
        allowed = {urllib.parse.urlsplit(c.get('url') or '').netloc.lower().removeprefix('www.')} - {''}
        allowed |= {h for h in row.get('allowedHosts', []) if isinstance(h, str)}
        allowed.add('t.me')
        why = link_problem(link, allowed, c)
        if why:
            problems.append(f'manual entry {n} ({cid}): {why}')
            continue
        try:
            expires = parse_manual_expiry(row.get('expires'), row.get('expiresTz'))
        except Exception:
            problems.append(f'manual entry {n} ({cid}): expires must be YYYY-MM-DD or YYYY-MM-DDTHH:MM')
            continue
        old = prev_by_key.get((cid, norm_url(link)))
        item = {'casino': cid, 'kind': 'code' if row.get('code') else 'promo', 'text': text, 'link': link,
                'source': str(row.get('source') or 'Added by hand'), 'sourceId': 'manual', 'manual': True,
                'found': str(row.get('found') or (old or {}).get('found') or now.isoformat(timespec='minutes'))}
        if row.get('code'):
            item['code'] = str(row['code']).strip()
        if expires:
            item['expires'] = expires
        out.append(item)
    return out, problems


# ---------------------------------------------------------------- main

def sort_key(item):
    """Newest first. Promos are dated by when we first found them; codes carry
    their own post time, so use whichever is later."""
    found, posted = parse_iso(item.get('found')), parse_iso(item.get('posted'))
    stamps = [s.timestamp() for s in (found, posted) if s]
    # Tie-break items found in the same run by their own post time.
    return (max(stamps) if stamps else 0, posted.timestamp() if posted else 0)


def run(root=ROOT, fetcher=None, now=None, write=True):
    root = pathlib.Path(root)
    data = root / 'data'
    now = now or datetime.datetime.now(CENTRAL)
    fetcher = fetcher or Fetcher()
    config = read_json(data / 'bonus-link-sources.json', {'sources': []})
    sources = [s for s in config.get('sources', []) if isinstance(s, dict) and s.get('enabled', True)]
    sources_by_id = {s.get('id'): s for s in config.get('sources', []) if isinstance(s, dict)}
    casino_rows = read_json(data / 'casinos.json', []) or []
    casinos = {c['id']: c for c in casino_rows if isinstance(c, dict) and c.get('id')}
    excluded = {r.get('id') for r in (read_json(data / 'excludes.json', {}) or {}).get('casinos', []) if isinstance(r, dict)}
    previous = read_json(data / 'bonus-links.json', {}) or {}
    prev_items = previous.get('items', []) if isinstance(previous, dict) else []

    def skip(cid):
        row = casinos.get(cid)
        return row is None or cid in excluded or bool(row.get('closedToNew'))

    collected, status = [], {}
    for source in sources:
        sid, cid = source.get('id'), source.get('casino')
        prev = [i for i in prev_items if i.get('sourceId') == sid]
        if skip(cid):
            status[sid] = 'skipped: casino is removed, closed or unknown'
            continue
        fn = COLLECTORS.get(source.get('type'))
        if not fn:
            status[sid] = f"skipped: unknown type {source.get('type')}"
            collected.extend(prev)
            continue
        try:
            items, problems = fn(source, fetcher, now, prev)
            collected.extend(items)
            status[sid] = f'ok: {len(items)} item(s)' + (f', {len(problems)} page(s) failed and kept' if problems else '')
            for p in problems:
                print(f'::warning::{sid}: {p}')
        except Exception as err:
            status[sid] = f'failed, kept previous {len(prev)} item(s): {err}'
            print(f'::warning::{sid} failed: {err}. Keeping its previous items.')
            collected.extend(prev)

    manual_prev = [i for i in prev_items if i.get('sourceId') == 'manual']
    manual, mproblems = manual_items(read_json(data / 'bonus-links-manual.json', {'items': []}) or {}, casinos, now, manual_prev)
    for p in mproblems:
        print(f'::warning::{p}')
    status['manual'] = f'{len(manual)} item(s)' + (f', {len(mproblems)} rejected' if mproblems else '')

    # Validate links, drop excluded casinos, expired and old items, dedupe.
    allowed_by_source = {s.get('id'): s.get('allowedHosts') or [] for s in config.get('sources', []) if isinstance(s, dict)}
    kept, seen = [], set()
    for item in collected + manual:
        cid = item.get('casino')
        if skip(cid):
            continue
        if not item.get('manual'):
            why = link_problem(item.get('link', ''), allowed_by_source.get(item.get('sourceId'), []), casinos[cid])
            if why:
                print(f"::warning::Dropped {item.get('link')}: {why}")
                continue
        if is_expired(item, now) or too_old(item, now, sources_by_id):
            continue
        key = (cid, item.get('code') or norm_url(item['link']))
        if key in seen:
            continue
        seen.add(key)
        kept.append(clean_item(item, casinos))
    kept.sort(key=sort_key, reverse=True)

    result = {'updated': now.isoformat(timespec='minutes'), 'sources': status, 'items': kept}
    page = render_page(kept, casinos, read_json(data / 'states.json', {}) or {}, now, css_version(root))
    if write:
        old_data = (data / 'bonus-links.json').read_text(encoding='utf-8') if (data / 'bonus-links.json').exists() else ''
        new_data = dump_json(result)
        if strip_updated(old_data) != strip_updated(new_data):
            write_text(data / 'bonus-links.json', new_data)
        page_path = root / 'bonus-links.html'
        if not page_path.exists() or page_path.read_text(encoding='utf-8') != page:
            write_text(page_path, page)
    for sid, st in status.items():
        print(f'{sid}: {st}')
    print(f'Bonus links kept: {len(kept)}')
    return result, page


def clean_item(item, casinos):
    """Apply wording rules to new, manual and previously saved offer links."""
    out = dict(item)
    cid = str(item.get('casino') or '')
    names = wording.brand_names(casinos.values())
    code = str(item.get('code') or '')
    if code:
        names.append(code)
    for key in ('text', 'prize', 'expiresText'):
        value = out.get(key)
        if isinstance(value, str):
            # Promo codes must stay exactly as published so visitors can use them.
            if code and code in value and wording.has_banned(code):
                marker = 'UNCHANGEDPROMOCODE'
                value = wording.clean(value.replace(code, marker), names, cid).replace(marker, code)
                out[key] = value
            else:
                out[key] = wording.clean(value, names, cid)
    return out


def strip_updated(text):
    return re.sub(r'"updated": "[^"]*"', '', text)


def css_version(root):
    try:
        m = re.search(r'style\.css\?v=([\w.-]+)', (root / 'casinos.html').read_text(encoding='utf-8'))
        return m.group(1) if m else '1'
    except Exception:
        return '1'


# ---------------------------------------------------------------- page

def esc(value):
    return html.escape(str(value if value is not None else ''), quote=True)


NAV = ('<a href="/">Home</a><a href="/school.html">School</a><a href="/casinos.html">Social Games</a><a href="/drops.html">Drops</a>'
       '<a href="/bonus/">Offers A to Z</a><a href="/bonus-links.html">Offer Links</a>'
       '<a href="/partner.html">Sponsors &amp; Partners</a><a href="/privacy.html">Privacy Policy</a>')


def fmt_when(value):
    dt = parse_iso(value)
    if not dt:
        return ''
    dt = dt.astimezone(CENTRAL)
    return f'{dt:%b} {dt.day}, {dt.hour % 12 or 12}:{dt:%M} {"AM" if dt.hour < 12 else "PM"} CT'


def fmt_expiry(item):
    exp = item.get('expires') or {}
    if exp.get('at'):
        return fmt_when(exp['at'])
    if exp.get('date'):
        d = datetime.date.fromisoformat(exp['date'])
        return f'{d:%b} {d.day}, {d.year}'
    return ''


def render_item(item, casinos):
    item = clean_item(item, casinos)
    c = casinos.get(item['casino'], {})
    name = c.get('n') or item['casino']
    kind = 'Promo code' if item.get('kind') == 'code' else 'Limited-time promo'
    parts = [f'<article class="card bl-item" data-casino="{esc(item["casino"])}">',
             f'<div class="bl-head"><h2>{esc(name)}</h2><span class="tag {"new" if item.get("kind") == "code" else "sp"}">{kind}</span></div>',
             f'<p class="bl-text">{esc(item["text"])}</p>']
    if item.get('code'):
        parts.append(f'<p class="bl-code">Code: <b>{esc(item["code"])}</b></p>')
    if item.get('prize') and item.get('kind') != 'code':
        parts.append(f'<p class="sub">As published: {esc(item["prize"])}</p>')
    meta = []
    when = item.get('posted') or item.get('found')
    if when:
        meta.append(f'<span>{"Posted" if item.get("posted") else "Found"} {esc(fmt_when(when))}</span>')
    exp = fmt_expiry(item)
    if exp:
        meta.append(f'<span>Ends {esc(exp)}</span>')
    src = item.get('source') or ''
    if src.startswith('http'):
        meta.append(f'<span>Source: <a href="{esc(src)}" target="_blank" rel="noopener nofollow">{esc(urllib.parse.urlsplit(src).netloc)}</a></span>')
    elif item.get('manual'):
        meta.append('<span>Added by hand</span>')
    parts.append(f'<p class="bl-meta">{" ".join(meta)}</p>')
    label = 'See the post' if item.get('kind') == 'code' else 'Claim'
    buttons = [f'<a class="pill blue sm" href="{esc(item["link"])}" target="_blank" rel="noopener" data-claim="{esc(item["casino"])}">{label}</a>']
    affiliate = str(c.get('affiliate') or '').strip()
    if affiliate:
        buttons.append(f'<a class="pill blue sm" href="{esc(affiliate)}" target="_blank" rel="sponsored noopener" data-claim="{esc(item["casino"])}">Sign up at {esc(name)}</a>')
    parts.append(f'<div class="bl-actions" data-claim-box>{"".join(buttons)}</div>')
    if affiliate:
        parts.append('<p class="sub bl-sp"><span class="tag sp">Sponsored</span> The sign-up link is sponsored. We may earn a commission at no cost to you.</p>')
    parts.append('</article>')
    return '\n'.join(parts)


def render_page(items, casinos, states, now, version):
    url = f'{SITE}/bonus-links.html'
    title = 'Daily Offer Links & Promos | Chump Change'
    desc = 'Limited-time social games offer links and promos, checked through the day and listed newest first. 18+.'
    restricted = states.get('restricted') or []
    if items:
        body_items = '\n'.join(render_item(i, casinos) for i in items)
    else:
        body_items = ('<div class="card empty bl-empty"><p><b>No live offer links right now.</b></p>'
                      '<p>We check the sites\' own promotions pages and official channels through the day. '
                      'New limited-time offers and promo codes show up here as soon as they are posted.</p>'
                      '<p><a class="pill blue sm" href="drops.html">See today\'s drops</a> <a class="pill blue sm" href="bonus/">Offers A to Z</a></p></div>')
    checked = fmt_when(now.isoformat())
    schema = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'CollectionPage', 'name': title, 'description': desc, 'url': url,
         'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(items), 'itemListElement': [
             {'@type': 'ListItem', 'position': n, 'name': f"{casinos.get(i['casino'], {}).get('n', i['casino'])}: {i['text']}", 'url': i['link']}
             for n, i in enumerate(items, 1)]}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': f'{SITE}/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Offer Links', 'item': url}]}]}
    limited = f'<p>Social sweepstakes sites are generally not available in {esc(", ".join(restricted))}. Each site sets its own list, so read its rules.</p>' if restricted else ''
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{url}"><meta name="theme-color" content="#14062e">
<link rel="icon" href="favicon-32.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/assets/art-banner.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Outfit:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v={version}">
<script type="application/ld+json">{json.dumps(schema).replace('<', '\\u003c')}</script>
</head><body data-page="bonuslinks">
<header class="topbar" id="top"><div class="wrap"><a class="brand" href="/">Chump Change</a><nav class="topnav" aria-label="Main">{NAV}</nav></div></header><div class="ticker" id="ticker"></div><main class="wrap bonus-page bonus-links-page">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / Offer Links</nav>
<section class="card glow"><h1 class="display grad-gold">Offer links &amp; promos</h1>
<p class="bonus-lead">Limited-time offers and promos the sites post themselves, newest first.</p>
<p class="sub">Checked through the day. Last check {esc(checked)}. Offer text is copied as the site published it. Many are contests or need play to qualify, so read the rules on each promo.</p></section>
<p class="aff-disclosure">This page has affiliate links. We may earn a commission at no cost to you.</p>
<section class="bl-list" aria-label="Offer links">
{body_items}
</section>
<section class="card"><h2>Before you claim</h2><p>No purchase necessary. You must be 18+ (21+ where required). Void where prohibited.</p>{limited}<p><b>Affiliate disclosure:</b> some sign-up links are affiliate links marked Sponsored. We may earn a commission at no cost to you. <a href="partner.html#disclosure">Read the full disclosure</a>.</p><p>Play for fun, not for rent money. Need help? Call or text <b>1-800-522-4700</b>.</p></section>
</main><footer id="foot"><div class="wrap"><nav aria-label="Site links">{NAV}</nav></div></footer><nav class="botnav" id="bot" aria-label="App"><a href="/"><span>Home</span></a><a href="/school.html"><span>School</span></a><a class="mid" href="/drops.html"><span>Drops</span></a><a href="/casinos.html"><span>Games</span></a><a href="/#profile"><span>Me</span></a></nav><script src="app.js?v={version}"></script><script src="fun.js?v={version}"></script></body></html>
'''


def main(argv):
    root = ROOT
    if '--root' in argv:
        root = pathlib.Path(argv[argv.index('--root') + 1])
    run(root)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
