"""Open one pull request per day for verified bonus changes.

Nothing here is published to the live site. Cassie merges the pull request
to publish it, or closes it to skip. Amounts that are blank, "-", or
unreadable are left out. Curated welcome text that is not a plain Sweeps
Coin figure is not overwritten.

The only source that currently returns a public, scrapeable table is
sweepsgrail.com. A second read through the text mirror is used as a
cross-check. If the two reads disagree, that field is dropped.
"""
import datetime
import json
import os
import pathlib
import re
import subprocess
import sys

import maintain
import update_daily
import wording

ROOT = pathlib.Path(__file__).resolve().parent.parent
MARKER = '<!-- chumpchange-bonus-proposal'
RATINGS = {'High', 'Med', 'Low', 'None'}
SOURCE_URL = 'https://sweepsgrail.com'


def norm_space(value):
    return re.sub(r'\s+', ' ', str(value or '').replace('\xa0', ' ')).strip()


def verified_welcome(text):
    text = norm_space(text)
    if not text or text.lower() in {'-', '—', '–', 'n/a', 'na', 'none', 'see site'}:
        return None
    return text


def plain_card(text):
    """Short welcome lines can be replaced. Longer curated offers stay put."""
    text = norm_space(text)
    lowered = text.lower()
    if lowered in {'', 'see site', '-', '—'}:
        return True
    if len(text) > 40 or 'up to' in lowered or '+' in text:
        return False
    return True


def spins_phrase(text):
    match = re.search(r'([\d,]+)\s*(?:free\s+)?spins\b', text or '', re.I)
    if not match:
        return None
    return f'{match.group(1)} free spins'


def extra_phrase(text):
    bits = [norm_space(match.group(0)) for match in re.finditer(
        r'([\d,.]+)\s*([KM])?\s*(GC|Gold Coins|FC|Fortune Coins)\b', text or '', re.I)]
    return ' + '.join(bits) if bits else None


def already_shown(casino, phrase):
    blob = ' '.join(str(casino.get(key) or '') for key in ('w', 'note', 'spins', 'extra')).lower()
    return phrase.lower() in blob


def dump(obj):
    return json.dumps(obj, indent=1, ensure_ascii=False) + '\n'


def build_proposal(records, daily, source_rows, today):
    """Return (plain-English items, updated casino records, updated daily object).

    records and daily are not mutated. source_rows maps a normalized casino
    name to {daily, w}. An empty item list means nothing verified changed.
    """
    records = json.loads(json.dumps(records))
    daily = json.loads(json.dumps(daily or {}))
    by_id = {row.get('id'): row for row in records if isinstance(row, dict)}
    old_daily = maintain.daily_map(daily)
    ex_ids, ex_names = maintain.load_excludes()
    items = []
    changes = []
    day = today.isoformat()

    for row in records:
        if not isinstance(row, dict) or not row.get('id'):
            continue
        if row.get('closedToNew') or maintain.is_excluded(row, ex_ids, ex_names):
            continue
        found = source_rows.get(update_daily.norm(row.get('n') or ''))
        if not found:
            continue
        lines = []
        rating = found.get('daily') if found.get('daily') in RATINGS else None
        welcome = verified_welcome(found.get('w'))
        if welcome:
            welcome = wording.clean(welcome, wording.brand_names(records), str(row['id']), 'signup')
        previous = old_daily.get(row['id']) or {}
        shown_rating = previous.get('daily') or row.get('daily')
        if rating and rating != shown_rating:
            lines.append(f'Daily rating: {shown_rating or "-"} → {rating}.')
            previous_row = old_daily.setdefault(row['id'], {})
            previous_row['daily'] = rating
            row['daily'] = rating
            changes.append({'id': row['id'], 'n': row.get('n'), 'field': 'daily', 'from': shown_rating, 'to': rating, 'day': day})
        amt = norm_space(found.get('dailyAmt'))
        if amt:
            amt = wording.clean(amt, wording.brand_names(records), str(row['id']), 'daily')
        if update_daily.rating_only(amt):
            amt = ''
        old_amt = norm_space(previous.get('dailyAmt'))
        protected = bool(old_amt) and (previous.get('dailyManual') or previous.get('dailySource') or not amt)
        if amt and amt != old_amt and not protected:
            stored_amt = old_daily.setdefault(row['id'], {})
            stored_amt['dailyAmt'] = amt
            lines.append(f'Daily free play: {old_amt or "-"} → {amt}.')
            changes.append({'id': row['id'], 'n': row.get('n'), 'field': 'daily free play', 'from': old_amt or '-', 'to': amt, 'day': day})
        old_welcome = norm_space(previous.get('w'))
        if welcome and welcome != old_welcome:
            stored = old_daily.setdefault(row['id'], {})
            stored['w'] = welcome
            amount = update_daily.sc_amount(welcome)
            if amount is not None:
                stored['sc'] = amount
            if plain_card(row.get('w')):
                row['w'] = welcome
                if amount is not None:
                    row['sc'] = amount
                    lines.append(f'Signup bonus: {old_welcome or "-"} → {welcome}. The card will show {update_daily.sc_amount(welcome):g} SC after you merge.')
                else:
                    row['sc'] = 0
                    lines.append(f'Signup bonus: {old_welcome or "-"} → {welcome}. No Sweeps Coin number was listed, so the free-SC total for this casino is cleared.')
            else:
                lines.append(
                    f'The public table now lists "{welcome}". The site still says "{norm_space(row.get("w"))}", '
                    'and that card text was left as-is so a shorter listing does not wipe it. '
                    'Change it in the dashboard if the new listing is the right one.'
                )
            changes.append({'id': row['id'], 'n': row.get('n'), 'field': 'signup', 'from': old_welcome or '-', 'to': welcome, 'day': day})
            spins = spins_phrase(welcome)
            if spins and not already_shown(row, spins):
                row['spins'] = spins
                lines.append(f'Free spins: {spins}. This shows when the row is opened.')
            extra = extra_phrase(welcome)
            if extra and not already_shown(row, extra):
                row['extra'] = extra
                lines.append(f'Extra coins listed: {extra}. This shows when the row is opened.')
        if lines:
            items.append({'name': row.get('n') or row['id'], 'lines': lines, 'source_url': SOURCE_URL})

    removed = []
    for cid, stored in list(old_daily.items()):
        row = by_id.get(cid) or {'id': cid, 'n': (stored or {}).get('n') or cid}
        if maintain.is_excluded(row, ex_ids, ex_names) or cid in ex_ids:
            removed.append(row.get('n') or cid)
            old_daily.pop(cid, None)
    for name in removed:
        items.append({
            'name': name,
            'lines': ['Taken off the daily bonus file. This casino is on your removed list, so the nightly check will not add it back.'],
            'source_url': SOURCE_URL,
        })

    if not items:
        return [], records, daily

    ordered = []
    seen = set()
    for row in records:
        cid = row.get('id')
        if cid in old_daily and cid not in seen and not maintain.is_excluded(row, ex_ids, ex_names) and not row.get('closedToNew'):
            stored = {k: v for k, v in old_daily[cid].items() if k != 'id'}
            ordered.append({'id': cid, **stored})
            seen.add(cid)
    for cid, stored in old_daily.items():
        if cid in seen:
            continue
        row = by_id.get(cid) or {'id': cid}
        if maintain.is_excluded(row, ex_ids, ex_names) or row.get('closedToNew'):
            continue
        ordered.append({'id': cid, **{k: v for k, v in stored.items() if k != 'id'}})
    recent_cutoff = (today - datetime.timedelta(days=3)).isoformat()
    old_changes = [c for c in (daily.get('changes') or []) if isinstance(c, dict) and c.get('day') and c['day'] >= recent_cutoff and c.get('day') != day]
    new_daily = {
        'updated': day,
        'source': daily.get('source') or 'sweepsgrail.com',
        'casinos': ordered,
        'changes': changes + old_changes,
    }
    return items, records, new_daily


def render_body(today, items):
    when = today.strftime('%A, %B ') + str(today.day) + today.strftime(', %Y')
    lines = [
        f'{MARKER} {today.isoformat()} -->',
        '',
        f'Hey Cassie. This is the bonus check for {when}.',
        '',
        'Nothing here is on the live site yet. In the GitHub app, open this pull request and tap **Merge** to publish these bonuses, or **Close** to skip them.',
        '',
        'Every line was copied from a public page. If a number could not be checked, it is not here.',
        '',
    ]
    for item in items:
        lines.append(f"## {item['name']}")
        for bullet in item['lines']:
            lines.append(f'- {bullet}')
        lines.append(f"- Source: {item['source_url']}")
        lines.append('')
    lines.append('If an older bonus check is still open, merge this one and close the older one. This list is everything that differs from the live site today.')
    lines.append('')
    lines.append('Broken links, expired deals, the sitemap, and the email feed still update on their own. This pull request is only bonuses.')
    lines.append('')
    return '\n'.join(lines)


def publish(title, body, files, branch, base, token, repo):
    work = pathlib.Path('/tmp') / f'bonus-pr-{branch.replace("/", "-")}'
    subprocess.run(['git', 'worktree', 'remove', '--force', str(work)], cwd=ROOT, check=False, capture_output=True)
    subprocess.check_call(['git', 'worktree', 'add', '--detach', str(work), 'HEAD'], cwd=ROOT)
    try:
        subprocess.check_call(['git', '-C', str(work), 'checkout', '-B', branch])
        for rel, text in files.items():
            path = work / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)
        subprocess.check_call(['git', '-C', str(work), 'add', '--', *files])
        diff = subprocess.call(['git', '-C', str(work), 'diff', '--cached', '--quiet'])
        if diff == 0:
            print('No file changes to propose')
            return 0
        subprocess.check_call(['git', '-C', str(work), 'config', 'user.name', 'github-actions[bot]'])
        subprocess.check_call(['git', '-C', str(work), 'config', 'user.email', '41898699+github-actions[bot]@users.noreply.github.com'])
        subprocess.check_call(['git', '-C', str(work), 'commit', '-m', title])
        remote = subprocess.check_output(['git', 'ls-remote', '--heads', 'origin', branch], cwd=ROOT, text=True)
        if remote.strip():
            subprocess.check_call(['git', '-C', str(work), 'push', '--force-with-lease', 'origin', f'HEAD:refs/heads/{branch}'])
        else:
            subprocess.check_call(['git', '-C', str(work), 'push', 'origin', f'HEAD:refs/heads/{branch}'])
    finally:
        subprocess.run(['git', 'worktree', 'remove', '--force', str(work)], cwd=ROOT, check=False)

    existing = None
    pulls = maintain.github_api('GET', f'/repos/{repo}/pulls?state=all&per_page=50', token)
    marker = f'{MARKER} {branch.split("/")[-1]}'
    if isinstance(pulls, list):
        for pr in pulls:
            if marker in (pr.get('body') or ''):
                existing = pr
                break
    if existing and existing.get('state') == 'closed':
        print('Today’s bonus pull request was already closed. Leaving it closed.')
        return 0
    if existing:
        maintain.github_api('PATCH', f'/repos/{repo}/pulls/{existing["number"]}', token, {'title': title, 'body': body})
        print(f'Updated pull request #{existing["number"]}')
        return 0
    created = maintain.github_api('POST', f'/repos/{repo}/pulls', token, {
        'title': title, 'head': branch, 'base': base, 'body': body,
    })
    print(f'Opened pull request #{created.get("number")}')
    return 0


def main(argv):
    dry = '--dry-run' in argv
    today = update_daily.central_today()
    records = json.loads((ROOT / 'data' / 'casinos.json').read_text())
    daily = json.loads((ROOT / 'data' / 'daily.json').read_text()) if (ROOT / 'data' / 'daily.json').exists() else {}
    source_rows, _url = update_daily.fetch_sweepsgrail()
    if not source_rows:
        print('No verified bonus table today. Not opening a pull request.')
        return 0
    items, new_records, new_daily = build_proposal(records, daily, source_rows, today)
    title = f'Bonus check for {today.strftime("%B")} {today.day}, {today.year}'
    body = render_body(today, items) if items else ''
    if not items:
        print('No verified bonus changes.')
        return 0
    files = {}
    casino_text = dump(new_records)
    daily_text = dump(new_daily)
    if casino_text != (ROOT / 'data' / 'casinos.json').read_text():
        files['data/casinos.json'] = casino_text
    if daily_text != (ROOT / 'data' / 'daily.json').read_text():
        files['data/daily.json'] = daily_text
    print(body)
    print(f'{len(items)} bonus change(s), {len(files)} file(s)')
    if dry or not files:
        return 0
    token = os.environ.get('GITHUB_TOKEN') or os.environ.get('GH_TOKEN')
    repo = os.environ.get('GITHUB_REPOSITORY')
    if not token or not repo:
        print('No GitHub token. Printed the proposal only.')
        return 0
    branch = f'bonuses/{today.isoformat()}'
    base = os.environ.get('BONUS_BASE_BRANCH') or 'main'
    return publish(title, body, files, branch, base, token, repo)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
