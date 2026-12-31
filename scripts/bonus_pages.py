"""One plain HTML page per site offer, plus an index, in bonus/.

Reads the same data files as the site list and follows the same rules as
load() in app.js. Affiliated sites and sites with a real sign-up or daily
offer on file get a page. Pages for sites that no longer qualify are deleted.
"""
import datetime
import html
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import wording  # noqa: E402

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


APP_VERSION = '20261230'


def shell(title, description, path, version, body, schema=None, app_version=None):
    app_version = app_version or APP_VERSION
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
</main><footer id="foot"><div class="wrap"><nav aria-label="Site links"><a href="/">Home</a><a href="/school.html">School</a><a href="/casinos.html">Social Games</a><a href="/drops.html">Drops</a><a href="/bonus/">Offers A to Z</a><a href="/bonus-links.html">Offer Links</a><a href="/partner.html">Sponsors &amp; Partners</a><a href="/privacy.html">Privacy Policy</a></nav></div></footer><nav class="botnav" id="bot" aria-label="App"><a href="/"><span>Home</span></a><a href="/school.html"><span>School</span></a><a class="mid" href="/drops.html"><span>Drops</span></a><a href="/casinos.html"><span>Games</span></a><a href="/#profile"><span>Me</span></a></nav><script src="app.js?v={app_version}"></script><script src="fun.js?v={version}"></script></body></html>
'''



# ---------------------------------------------------------------- guide sections
# Extra, data-driven sections that answer the questions people ask about one
# site's offer. Every sentence uses only what is on file in data/*.json. When a
# fact is not on file, the text says to check the official site.

import hashlib

GUIDE_LINKS = {
    'zula': ('guides/missing-daily-free-coins.html', 'Why are my daily free coins missing? Zula Casino, Sportzino and Fortune Wins'),
    'sportzino': ('guides/missing-daily-free-coins.html', 'Why are my daily free coins missing? Zula Casino, Sportzino and Fortune Wins'),
    'fortunewins': ('guides/missing-daily-free-coins.html', 'Why are my daily free coins missing? Zula Casino, Sportzino and Fortune Wins'),
}
COIN_NAMES = {'SC': 'Sweeps Coins', 'GC': 'Gold Coins', 'FC': 'Fortune Coins (FC)', 'RC': 'RC', 'MC': 'MC'}


def pick(cid, salt, options):
    n = int(hashlib.md5(f'{cid}:{salt}'.encode()).hexdigest(), 16)
    return options[n % len(options)]


def mid(text):
    """Lowercase a leading 'Up to' when the offer text is placed mid-sentence."""
    return text[:1].lower() + text[1:] if text.startswith('Up to ') else text


def possessive(name):
    return f"{name}'" if name.endswith('s') else f"{name}'s"


def prize_coin(item):
    blob = ' '.join(str(x or '') for x in (item['signup'], item['per_day'], item['row'].get('cash'), item['row'].get('note')))
    if re.search(r'\bFC\b', blob):
        return 'FC'
    return 'SC'


def redeem_value(row, key):
    redeem = row.get('redeem') if isinstance(row.get('redeem'), dict) else {}
    verified = known(redeem.get(key)) if key != 'crypto' else ''
    value = verified or known(row.get(key))
    if not value:
        return ''
    if re.search(r'\$|\bUSD\b|\bdollars?\b', value, re.I):
        return 'See official site'
    if verified or value == 'See official site':
        return value
    return f'from {value}'


def clean_redeem(value):
    """'75 SC cash' -> '75 SC'; keep coin amounts only."""
    return re.sub(r'\s+cash\b', '', value or '').strip()


def guide_sections(item, everyone, states, checked):
    row, name, cid = item['row'], item['name'], item['id']
    pos = possessive(name)
    signup, per_day = item['signup'], item['per_day']
    paid = bool(signup) and is_purchase(signup)
    coin = prize_coin(item)
    coin_word = 'FC' if coin == 'FC' else 'Sweeps Coins (SC)'
    daily_rating = str(row.get('daily') or item['daily'].get('daily') or '').strip()
    out = []

    # 1. Current offers
    h = pick(cid, 'offer-h', [f'{name} sign-up offer and daily free coins', f'Sign-up offer and daily free coins on {name}',
                              f'Current {name} sign-up and daily offers', f'{name} welcome offer and daily free coins'])
    paras = []
    if signup and paid:
        paras.append(pick(cid, 'paid', [
            f"The welcome offer we have on file for {name} is tied to a purchase: <b>{esc(mid(signup))}</b>. It is not a free sign-up offer, and you never have to buy anything to play.",
            f"{name} lists a purchase offer: <b>{esc(mid(signup))}</b>. Buying is always optional. No purchase is necessary to play.",
        ]))
    elif signup:
        paras.append(pick(cid, 'free', [
            f"New players at {name} are listed with this sign-up offer: <b>{esc(mid(signup))}</b>.",
            f"The sign-up offer on file for {name} is <b>{esc(mid(signup))}</b>.",
            f"Right now, {name} is listed with a sign-up offer of <b>{esc(mid(signup))}</b>.",
            f"According to our list, {pos} welcome offer for new accounts is <b>{esc(mid(signup))}</b>.",
        ]))
    else:
        paras.append(pick(cid, 'nosignup', [
            f"We don't have a sign-up offer on file for {name} right now. That doesn't mean there isn't one, so check the official site after you create an account.",
            f"No welcome offer for {name} is listed here yet. Check the official site for whatever new players get today.",
        ]))
    if per_day:
        paras.append(pick(cid, 'daily', [
            f"For daily free coins, {name} is listed at <b>{esc(mid(per_day))}</b>.",
            f"The daily offer on file is <b>{esc(mid(per_day))}</b>.",
            f"Returning players can look for the daily offer, listed as <b>{esc(mid(per_day))}</b>.",
            f"{name} also has a daily offer on file: <b>{esc(mid(per_day))}</b>.",
        ]))
    elif daily_rating == 'None':
        paras.append(f"Our list shows no daily offer for {name}. Sites add and drop daily rewards, so check the official site if you want to be sure.")
    else:
        paras.append(pick(cid, 'nodaily', [
            f"We don't have a daily coin amount on file for {name}. Check the official site for its current daily reward.",
            f"No daily amount is listed for {name} here. The official site will show what, if anything, it gives each day.",
        ]))
    if daily_rating in ('High', 'Med', 'Low') and per_day:
        word = {'High': 'one of the stronger daily offers', 'Med': 'a middle-of-the-road daily offer', 'Low': 'a smaller daily offer'}[daily_rating]
        paras.append(f"On our list, {pos} daily offer is rated {daily_rating}, which means {word} compared with other sites.")
    if coin == 'FC':
        paras.append(f"{name} uses FC as its prize coins instead of Sweeps Coins. FC and SC are counted differently, so don't compare the numbers directly.")
    out.append(f'<section class="card guide-sec"><h2>{esc(h)}</h2>' + ''.join(f'<p>{p}</p>' for p in paras) + '</section>')

    # 2. How to claim
    h = pick(cid, 'claim-h', [f'How to claim the {name} sign-up offer', f'How to sign up at {name} and claim free coins',
                              f'How to sign up at {name}, step by step', f'Claiming the {name} sign-up offer, step by step'])
    steps = []
    steps.append(pick(cid, 's1', [
        f"Check that you meet the age and state rules below before you start.",
        f"First, make sure {name} accepts players in your state and that you meet the age rule.",
        f"Look at the age and state rules shown on this page first.",
    ]))
    if item['affiliated'] or row.get('url'):
        steps.append(pick(cid, 's2', [
            f"Use the claim button at the top of this page to open {name}.",
            f"Tap the claim button above to go to {name}.",
            f"Open {name} with the button at the top of this page.",
        ]))
    else:
        steps.append(f"Open {name} from the link at the top of this page, or find it yourself if the link is down.")
    steps.append(pick(cid, 's3', [
        "Create one account with your real name, address and date of birth. Duplicate accounts can get you banned.",
        "Sign up once, using your real details. Sites usually allow only one account per person.",
        "Make a single account with accurate personal details. A second account can lead to a ban.",
    ]))
    steps.append(pick(cid, 's4', [
        "Confirm your email, and your phone number if asked. Some sites hold the welcome coins until you do.",
        "Finish any email or phone check the site asks for, since welcome coins sometimes arrive only after that.",
        "Verify your email or phone if the site asks. This is a common step before coins show up.",
    ]))
    if signup and not paid:
        steps.append(f"Look for the sign-up coins ({esc(mid(signup))}) in your balance or in the site's coin store.")
    elif signup and paid:
        steps.append("If you choose the purchase offer, read its terms first. You can also play without buying anything.")
    else:
        steps.append("Check your balance and the coin store to see whether a welcome reward was added.")
    if per_day:
        steps.append(f"Come back for the daily offer ({esc(mid(per_day))}). Daily rewards are usually collected from the coin store or a daily reward button.")
    else:
        steps.append("Check back later for daily rewards or promotions, which can change from week to week.")
    link_html = ''
    if cid in GUIDE_LINKS:
        href, label = GUIDE_LINKS[cid]
        link_html = f'<p>Daily coins not showing up? Read <a href="{href}">{esc(label)}</a>.</p>'
    out.append(f'<section class="card guide-sec"><h2>{esc(h)}</h2><ol class="guide-steps">' + ''.join(f'<li>{s}</li>' for s in steps) + f'</ol>{link_html}</section>')

    # 3. Who can play
    h = pick(cid, 'who-h', [f'Who can play {name}?', f'{name} age and state rules', f'Who can play at {name}?'])
    age_text = str(row.get('age') or '').strip()
    if cid in AGE_21_IDS:
        age_p = f"{name} is <b>21+</b> only."
    elif age_text:
        age_p = f"{pos} listed age requirement is <b>{esc(age_text)}</b>."
    else:
        age_p = f"We don't have a specific age rule on file for {name}. Most social sweepstakes sites require 18+, and some require 21+, so check the official site."
    brand_restricted = row.get('restricted') if isinstance(row.get('restricted'), list) else []
    if brand_restricted:
        state_p = pick(cid, 'st1', [
            f"The states where {name} is not available are listed under “Before you sign up at {esc(name)}” above.",
            f"{name} does not accept players from every state. Its excluded states are listed under “Before you sign up at {esc(name)}” above.",
            f"Check the excluded-states list under “Before you sign up at {esc(name)}” above to see whether {name} accepts players where you live.",
        ])
    elif states:
        state_p = (f"We don't have {pos} own state list on file. The states where social sweepstakes sites are generally not available "
                   f"are listed under “Before you sign up at {esc(name)}” above, but each site sets its own list.")
    else:
        state_p = f"Check the official site for the states where {name} is available."
    out.append(f'<section class="card guide-sec"><h2>{esc(h)}</h2><p>{age_p}</p><p>{state_p} State rules change, so read the terms on the official site before you sign up.</p>'
               f'</section>')

    # 4. Redeeming prizes
    h = pick(cid, 'red-h', [f'How redeeming prizes works at {name}', f'How prize redemption works at {name}', f'Redeeming prizes at {name}'])
    prize_min = clean_redeem(redeem_value(row, 'cash'))
    gift_min = clean_redeem(redeem_value(row, 'gift'))
    redeem = row.get('redeem') if isinstance(row.get('redeem'), dict) else {}
    speed = known(redeem.get('speed') or row.get('speed'))
    rp = [pick(cid, 'red1', [
        f"Prize coins at {name} usually need to be played through before they can be redeemed. The playthrough rule is set by the site, so read its sweepstakes rules.",
        f"Before {coin_word if coin == 'FC' else 'Sweeps Coins'} can be redeemed for a prize, {name} normally requires them to be played through. Check the official rules for the exact requirement.",
        f"Most sites, including {name}, ask you to play prize coins through before redeeming. The official rules explain how that works there.",
    ])]
    def known_min(v):
        return v and v != 'See official site'
    if known_min(prize_min):
        rp.append(f"The prize redemption minimum on file for {name} is <b>{esc(re.sub(r'^from ', '', prize_min))}</b>.")
    else:
        rp.append(f"We don't have a verified prize redemption minimum for {name}. Check the official site for the current minimum.")
    if known_min(gift_min):
        rp.append(f"For gift cards, the minimum on file is <b>{esc(gift_min)}</b>.")
    if speed and speed.lower() != 'none':
        rp.append(f"Redemption speed on file: {esc(speed)}.")
    rp.append("Sites usually check your identity before a first redemption, and minimums can change, so the official site has the final word.")
    out.append(f'<section class="card guide-sec"><h2>{esc(h)}</h2>' + ''.join(f'<p>{p}</p>' for p in rp) + '</section>')

    # 5. FAQ
    h = pick(cid, 'faq-h', [f'{name} FAQ', f'Questions people ask about {name}', f'{name}: common questions'])
    faqs = []
    if signup and not paid:
        faqs.append((pick(cid, 'q1', [f"Is the {name} sign-up offer free?", f"Do I get free coins for joining {name}?"]),
                     f"The sign-up offer on file is {esc(mid(signup))}. No purchase is necessary to play at social sweepstakes sites, but check the official terms to see what the offer includes."))
    elif signup and paid:
        faqs.append((f"Do I have to buy something to get the {name} welcome offer?",
                     f"The welcome offer on file ({esc(mid(signup))}) is a purchase offer. Buying is optional, and no purchase is necessary to play."))
    else:
        faqs.append((f"Does {name} have a sign-up offer?",
                     f"We don't have one on file right now. Check the official site after signing up to see what new players get."))
    if per_day:
        faqs.append((pick(cid, 'q2', [f"Does {name} give free coins every day?", f"What is the {name} daily offer?"]),
                     f"The daily offer on file is {esc(mid(per_day))}. Daily rewards can change, and some depend on your balance or a streak, so check your account."))
    else:
        faqs.append((f"Does {name} give free coins every day?",
                     f"We don't have a daily amount on file for {name}. Check the official site for its current daily reward."))
    if brand_restricted:
        faqs.append((f"Which states is {name} not available in?",
                     f"See the excluded-states list under “Before you sign up at {esc(name)}” on this page. Check the official site too, because state lists change."))
    else:
        faqs.append((f"Is {name} available in my state?",
                     "Check the official site's terms. Each site keeps its own list of states where it is not available."))
    if known_min(prize_min):
        faqs.append((f"How many coins do I need to redeem a prize at {name}?",
                     f"The minimum on file is {esc(re.sub(r'^from ', '', prize_min))}. Prize coins usually have to be played through first."))
    else:
        faqs.append((f"What is the minimum to redeem a prize at {name}?",
                     "Check the official site. We don't have a verified minimum on file for this site."))
    faqs.append((pick(cid, 'q5', [f"Can I have two {name} accounts?", f"Can my partner and I both use {name}?"]),
                 "Sites usually allow one account per person, and some limit one account per household. A second account can get both accounts closed, so read the terms first."))
    faq_html = ''.join(f'<h3>{q}</h3><p>{a}</p>' for q, a in faqs)
    out.append(f'<section class="card guide-sec faq"><h2>{esc(h)}</h2>{faq_html}</section>')

    out[-1] = out[-1].replace('</section>', '<p class="sub">New to these games? <a href="school.html">Rookie School</a> explains the basics in 8 short lessons. See also <a href="drops.html">today\'s drops</a>.</p></section>')
    return '\n'.join(out)


def meta_description(name, lead_summary, age_meta, limit=160):
    """Meta description of at most `limit` characters, keeping the offer details first."""
    lead = lead_summary
    if lead.lower().startswith(name.lower() + ' '):
        lead = lead[len(name):].strip()
    tails = ['See redeem minimums, excluded states, and what to check first.',
             'See redeem minimums, excluded states, and what to check.',
             'See redeem minimums and excluded states.',
             'See redeem minimums and state rules.']
    candidates = [lead]
    # If still too long, drop the daily part, then keep only the first part of the offer.
    if ', daily offer:' in lead:
        candidates.append(lead.split(', daily offer:')[0])
    for sep in ('; ', ' + ', ', '):
        if sep in candidates[-1]:
            candidates.append(candidates[-1].split(sep)[0])
    for cand in candidates:
        for tail in tails:
            text = f"{name} {cand.rstrip(' .,;:')}. {tail} {age_meta}"
            if len(text) <= limit:
                return text
    room = limit - len(f"{name} ... {tails[-1]} {age_meta}")
    short = candidates[-1][:max(room, 0)].rsplit(' ', 1)[0].rstrip(',;:.')
    return f"{name} {short}... {tails[-1]} {age_meta}"


def is_purchase(text):
    """'50 for $10' or '$20 purchase:' costs money, so it is not a free sign-up offer."""
    return bool(re.search(r'\bfor \$\d|\$\d+\s+purchase\b|^Discounted first coin pack\b|^Paid offer\b|^Optional paid offer\b', text, flags=re.I))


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
    fact('Run by', wording.clean_parent(row, [name]))
    fact('Located', row.get('loc'))

    same_owner = [o for o in everyone if o is not item and row.get('parent') and o['row'].get('parent') == row['parent']]
    same_tier = [o for o in everyone if o is not item and o not in same_owner and row.get('t') and o['row'].get('t') == row['t']]
    fallback_more = [o for o in everyone if o is not item and o not in same_owner and o not in same_tier and o['affiliated']]
    more_items = (same_owner + same_tier + fallback_more)[:6]
    more = ''.join(f'<li><a href="{FOLDER}/{o["id"]}.html">{esc(o["name"])}</a></li>' for o in more_items)
    more = f'<section class="card"><h2>More offers to compare</h2><ul class="bonus-links">{more}</ul></section>' if more else ''
    guide = guide_sections(item, everyone, states, checked)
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
<section class="card"><h2>Before you sign up at {esc(name)}</h2><p>No purchase necessary. {age_line} Void where prohibited.</p>{limited}<p>Play for fun, not for rent money. Need help? Call or text <b>1-800-522-4700</b>.</p></section>
{guide}
{more}'''
    schema = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Social Games', 'item': f'{SITE}/casinos.html'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Offers', 'item': f'{SITE}/{FOLDER}/'},
        {'@type': 'ListItem', 'position': 3, 'name': name, 'item': f"{SITE}/{FOLDER}/{cid}.html"}]}
    title = f"{name} Offer: {'Sign-Up & Daily' if item['signup'] and item['per_day'] else 'Sign-Up' if item['signup'] else 'Daily' if item['per_day'] else 'Welcome'} Info | Chump Change"
    age_meta = '21+.' if cid in AGE_21_IDS else '18+.'
    text = meta_description(name, lead_summary, age_meta)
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
<section class="card"><h2>Sign-up and daily offers for every social games site</h2><ul class="bonus-index">{rows}</ul></section>'''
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
    names = wording.brand_names(casinos)
    casinos = [wording.clean_row(row, names) if isinstance(row, dict) else row for row in casinos]
    daily = {cid: wording.clean_row({**row, 'id': cid}, names) if isinstance(row, dict) else row
             for cid, row in daily.items()}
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
    found_app = re.search(r'app\.js\?v=([\w.-]+)', (root / 'casinos.html').read_text(encoding='utf-8'))
    global APP_VERSION
    APP_VERSION = found_app.group(1) if found_app else version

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
