#!/usr/bin/env python3
"""Post drops to the live feed (data/drops.json) with no one touching it.

Runs at 1 AM Central (after the nightly bonus check) and again during the day.
Each run adds a few posts, built only from data already on file:
  - new casinos added to the list
  - signup or daily bonus changes found by the nightly check
  - the weekly spotlight offer (once a day)
  - a rotating handful of daily login bonuses, different every run
Posts older than 7 days are dropped. Manual posts in drops.json are kept.
"""
import datetime, hashlib, json, pathlib, sys
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
TZ = ZoneInfo('America/Chicago')
PER_RUN = 3
KEEP_DAYS = 7


def read(name, default):
    try:
        return json.loads((DATA / name).read_text())
    except Exception:
        return default


def main():
    now = datetime.datetime.now(TZ)
    if len(sys.argv) > 1 and sys.argv[1] == '--at':  # testing: --at 2026-12-13T09:00
        now = datetime.datetime.fromisoformat(sys.argv[2]).replace(tzinfo=TZ)
    today, hm = now.date().isoformat(), now.strftime('%H:%M')

    excluded = set()
    for row in read('excludes.json', {}).get('casinos', []):
        if isinstance(row, dict) and row.get('id'):
            excluded.add(row['id'])
    casinos = {c['id']: c for c in read('casinos.json', []) if not c.get('closedToNew') and c.get('id') not in excluded}
    daily = {c['id']: c for c in read('daily.json', {}).get('casinos', [])}
    added = read('casinos-meta.json', {}).get('added', {})
    changes = read('daily.json', {}).get('changes', [])
    spot = read('spotlight.json', {})
    feed = read('drops.json', {'items': []})
    items = feed.get('items', [])

    cutoff = (now.date() - datetime.timedelta(days=KEEP_DAYS)).isoformat()
    items = [i for i in items if i.get('date', '') >= cutoff]
    posted = {(i['date'], i.get('casino'), i.get('type')) for i in items}
    posted_today = {i.get('casino') for i in items if i['date'] == today}
    new = []

    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    import wording
    names = wording.brand_names(casinos.values())

    def clean_drop(cid, typ, text):
        context = 'signup' if typ == 'nodeposit' else 'daily' if typ == 'daily' else 'general'
        return wording.clean(text, names, str(cid), context)

    def post(cid, typ, text):
        if cid not in casinos or (today, cid, typ) in posted:
            return
        text = clean_drop(cid, typ, text)
        new.append({'date': today, 'time': hm, 'type': typ, 'casino': cid, 'text': text, 'auto': True})
        posted.add((today, cid, typ)); posted_today.add(cid)

    # 1. New casinos (added in the last 2 days, posted once)
    recent = (now.date() - datetime.timedelta(days=1)).isoformat()
    for cid, day in sorted(added.items(), key=lambda kv: kv[1], reverse=True):
        if sum(1 for n in new if n['type'] == 'new') >= 1:
            break  # one new-casino post per run keeps the feed readable
        if day >= recent and not any(i.get('casino') == cid and i.get('type') == 'new' for i in items + new):
            c = casinos.get(cid)
            if c:
                w = c.get('w') or daily.get(cid, {}).get('w')
                post(cid, 'new', f"Fresh on the list. Sign-up offer: {w}." if w and w not in ('See site', '-') else 'Fresh on the list. Tap to see what they give new players.')

    # 2. Bonus changes found by the nightly check
    for ch in changes:
        if ch.get('day') == today and ch.get('to'):
            typ = 'nodeposit' if ch.get('field') == 'signup' else 'daily'
            label = 'New sign-up offer' if typ == 'nodeposit' else 'Daily offer update'
            post(ch['id'], typ, f"{label}: {ch['to']}.")

    # 3. Spotlight, once a day
    if spot.get('id') and spot.get('headline'):
        post(spot['id'], 'spins' if 'spin' in spot['headline'].lower() else 'promo', spot['headline'] + '.')

    # 4. Rotating daily login bonuses until this run has PER_RUN posts
    rank = {'High': 0, 'Med': 1, 'Low': 2}
    pool = [cid for cid, d in daily.items() if cid in casinos and d.get('dailyAmt') and d.get('daily') in rank and cid not in posted_today]
    pool.sort(key=lambda cid: (rank[daily[cid]['daily']], hashlib.md5(f'{today}{hm}{cid}'.encode()).hexdigest()))
    for cid in pool:
        if len(new) >= PER_RUN:
            break
        post(cid, 'daily', f"Daily login is live: {daily[cid]['dailyAmt']}.")
    # signup reminders if daily pool ran dry
    for cid in sorted(casinos, key=lambda c: -(casinos[c].get('sc') or 0)):
        if len(new) >= PER_RUN:
            break
        if (casinos[cid].get('sc') or 0) >= 2 and cid not in posted_today:
            post(cid, 'nodeposit', f"{casinos[cid]['w']} free just for signing up. No purchase needed.")

    items = [{**i, 'text': clean_drop(i.get('casino'), i.get('type'), i.get('text'))} if isinstance(i.get('text'), str) else i for i in items]
    feed['items'] = new + items
    feed.setdefault('note', 'Auto-posted by scripts/post_drops.py. You can add your own items too.')
    (DATA / 'drops.json').write_text(json.dumps(feed, indent=1, ensure_ascii=False) + '\n')
    print(f'Posted {len(new)} drops at {today} {hm} Central')


if __name__ == '__main__':
    main()
