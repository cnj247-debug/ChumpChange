import datetime
import json
import pathlib
import sys
import tempfile
import unittest
from zoneinfo import ZoneInfo

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bonus_pages  # noqa: E402
import collect_bonus_links as cbl  # noqa: E402
import maintain  # noqa: E402

CT = ZoneInfo('America/Chicago')
NOW = datetime.datetime(2026, 12, 29, 5, 0, tzinfo=CT)
REPO = pathlib.Path(__file__).resolve().parent.parent

LISTING = '''<div class="promotion-page-items">
<a class="promotion-card__link" href="/promotions/promo/lucky-number-challenge"><h3>Lucky Number Challenge</h3></a>
<a class="promotion-page-item-title" href="/promotions/promo/sign-up-bonus">Sign Up Bonus</a>
<a class="promotion-page-item-title" href="/promotions/daily-login-bonus">Daily Login Bonus</a>
<a class="promotion-page-item-title" href="/promotions/biggest-win-daily-event">Biggest Win Challenge</a>
<a href="https://other-site.example/promotions/promo/fake-deal">Fake</a>
<a href="/promotions/promo/lucky-number-challenge">dup</a>
</div><p>Promotions</p>'''

LUCKY = '''<html><head><title>Lucky Number Challenge - Fortune Wins Casino</title></head><body>
<h1>Lucky Number Challenge</h1><p>The total prize pool for this challenge is an exciting GC 60,000,000 + FC 300,000!</p>
<p>The challenge ends on Dec 29 at 10:59 AM EST.</p></body></html>'''

BIGGEST = '''<html><body><h1>Biggest Win Challenge</h1><p>Once the event ends, 10 winners will be selected.</p>
<p>The deadline is December 29 at 11:59 AM EST.</p></body></html>'''


def telegram(posts):
    out = ''
    for post, text, when in posts:
        out += (f'<div class="tgme_widget_message" data-post="{post}"><div class="tgme_widget_message_text js-message_text" dir="auto">{text}</div>'
                f'<a class="tgme_widget_message_date"><time datetime="{when}" class="time">00:00</time></a></div>')
    return out


class FakeFetcher:
    def __init__(self, pages, fail=()):
        self.pages, self.fail, self.calls = pages, set(fail), []

    def get(self, url):
        self.calls.append(url)
        if url in self.fail:
            raise RuntimeError('boom')
        if url not in self.pages:
            raise RuntimeError(f'404 {url}')
        return url, self.pages[url]


class DateTests(unittest.TestCase):
    def test_stated_end_times(self):
        cases = {
            'The challenge ends on Dec 29 at 10:59 AM EST.': '2026-12-29T10:59:00-05:00',
            'CHRISTMAS PRIZE DROPS END Dec 29th at 11:59 AM EST': '2026-12-29T11:59:00-05:00',
            'The deadline is December 29 at 11:59 AM EST.': '2026-12-29T11:59:00-05:00',
            'The tournament runs from December 28, 2026, at 12:00 PM EST to December 29, 2026, at 11:59 AM EST .': '2026-12-29T11:59:00-05:00',
        }
        for text, want in cases.items():
            self.assertEqual(cbl.find_expiry(text, NOW)[0], {'at': want}, text)

    def test_date_only_range(self):
        exp, phrase = cbl.find_expiry('Event runs from November 30th, 2026 through January 4th, 2027.', NOW)
        self.assertEqual(exp, {'date': '2027-01-04'})
        self.assertIn('January 4th, 2027', phrase)

    def test_no_expiry_is_invented(self):
        for text in ['Once the event ends, 10 winners will be selected.', 'Weekly Schedule Wednesday 11:00 AM',
                     'Ending Soon!', 'December 28, 2026 Join Now']:
            self.assertEqual(cbl.find_expiry(text, NOW), (None, ''), text)


class LinkRuleTests(unittest.TestCase):
    row = {'id': 'zula', 'url': 'https://www.zulacasino.com', 'affiliate': 'https://track.zulacasino.fun/click?o=3&a=102659'}

    def test_unrelated_domain_and_tracking_rejected(self):
        self.assertTrue(cbl.link_problem('https://spam.example/promo', ['zulacasino.com'], self.row))
        self.assertTrue(cbl.link_problem('https://track.zulacasino.fun/click?o=3&a=102659', ['zulacasino.com', 'zulacasino.fun'], self.row))
        self.assertEqual(cbl.link_problem('https://www.zulacasino.com/promotions/promo/x', ['zulacasino.com'], self.row), '')

    def test_other_peoples_referral_codes_rejected(self):
        self.assertIn('referral', cbl.link_problem('https://www.zulacasino.com/?ref=someoneelse', ['zulacasino.com'], self.row))
        modo = {'id': 'modo', 'affiliate': 'https://modo.us?referralCode=FDRR9G'}
        self.assertEqual(cbl.link_problem('https://modo.us/?referralCode=FDRR9G', ['modo.us'], modo), '')
        self.assertTrue(cbl.link_problem('https://modo.us/?referralCode=OTHER1', ['modo.us'], modo))

    def test_promo_links_skip_standing_and_foreign(self):
        links = cbl.promo_links(LISTING, 'https://fortunewins.com/promotions', ['fortunewins.com'])
        self.assertEqual(links, ['https://fortunewins.com/promotions/promo/lucky-number-challenge',
                                 'https://fortunewins.com/promotions/biggest-win-daily-event'])


class CollectTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = pathlib.Path(self.tmp.name)
        (self.root / 'data').mkdir()
        (self.root / 'casinos.html').write_text('<link href="style.css?v=77">')
        self.casinos = [
            {'id': 'fortunewins', 'n': 'Fortune Wins', 'url': 'https://fortunewins.com',
             'affiliate': 'https://track.fortunecoins.fun/click?o=1&a=102659&c=16'},
            {'id': 'shuffle', 'n': 'Shuffle', 'url': 'https://shuffle.us'},
            {'id': 'luckyhands', 'n': 'LuckyHands', 'url': 'https://luckyhands.com'},
            {'id': 'stake', 'n': 'Stake.us', 'url': 'https://stake.us', 'closedToNew': True},
        ]
        self.put('casinos.json', self.casinos)
        self.put('excludes.json', {'casinos': [{'id': 'luckyhands'}]})
        self.put('states.json', {'restricted': ['CA', 'NY']})
        self.put('bonus-links-manual.json', {'items': []})
        self.sources = {'sources': [
            {'id': 'fw', 'casino': 'fortunewins', 'type': 'promo_pages', 'url': 'https://fortunewins.com/promotions', 'allowedHosts': ['fortunewins.com']},
            {'id': 'sh', 'casino': 'shuffle', 'type': 'telegram_codes', 'url': 'https://t.me/s/shuffleus', 'channel': 'shuffleus',
             'allowedHosts': ['t.me', 'shuffle.us'], 'keepHours': 48},
        ]}
        self.put('bonus-link-sources.json', self.sources)
        self.pages = {
            'https://fortunewins.com/promotions': LISTING,
            'https://fortunewins.com/promotions/promo/lucky-number-challenge': LUCKY,
            'https://fortunewins.com/promotions/biggest-win-daily-event': BIGGEST,
            'https://t.me/s/shuffleus': telegram([
                ('shuffleus/10', 'VIP CODE DROP! 💎 ZXGAKXR6 * Prize: 10 SC + 100,000 GC * Requirements: 50,000 SC played', '2026-12-29T04:20:32+00:00'),
                ('shuffleus/9', 'Code Drop Alert! 📣 OLDCODE1 * Prize: 1.5 SC + 15,000 GC', '2026-12-26T10:00:00+00:00'),
                ('shuffleus/8', 'New slot is out today!', '2026-12-29T03:00:00+00:00'),
            ]),
        }

    def put(self, name, value):
        (self.root / 'data' / name).write_text(json.dumps(value))

    def run_collect(self, fetcher=None, now=NOW):
        return cbl.run(self.root, fetcher or FakeFetcher(self.pages), now)[0]

    def saved(self):
        return json.loads((self.root / 'data' / 'bonus-links.json').read_text())

    def test_collects_dated_promos_and_recent_codes(self):
        result = self.run_collect()
        got = [(i['casino'], i['text'] if i['kind'] == 'promo' else i['code']) for i in result['items']]
        self.assertEqual(got, [('shuffle', 'ZXGAKXR6'), ('fortunewins', 'Lucky Number Challenge'), ('fortunewins', 'Biggest Win Challenge')])
        lucky = result['items'][1]
        self.assertEqual(lucky['expires'], {'at': '2026-12-29T10:59:00-05:00'})
        self.assertEqual(lucky['prize'], 'total prize pool for this challenge is an exciting GC 60,000,000 + FC 300,000')
        self.assertEqual(lucky['source'], 'https://fortunewins.com/promotions')
        self.assertEqual(result['items'][0]['link'], 'https://t.me/shuffleus/10')
        self.assertEqual(self.saved()['items'], result['items'])

    def test_never_requests_affiliate_tracking_links(self):
        f = FakeFetcher(self.pages)
        self.run_collect(f)
        self.assertFalse([u for u in f.calls if 'track.' in u])

    def test_failed_source_keeps_previous_items(self):
        self.run_collect()
        before = [i for i in self.saved()['items'] if i['sourceId'] == 'sh']
        result = self.run_collect(FakeFetcher(self.pages, fail={'https://t.me/s/shuffleus'}))
        self.assertEqual([i for i in result['items'] if i['sourceId'] == 'sh'], before)
        self.assertIn('kept previous', result['sources']['sh'])
        self.assertEqual(len([i for i in result['items'] if i['sourceId'] == 'fw']), 2)

    def test_expired_items_drop_on_later_run(self):
        self.run_collect()
        later = datetime.datetime(2026, 12, 29, 12, 0, tzinfo=CT)  # after 11:59 AM EST
        result = self.run_collect(now=later)
        self.assertEqual([i['casino'] for i in result['items']], ['shuffle'])

    def test_found_date_is_kept_between_runs(self):
        first = self.run_collect()
        again = self.run_collect(now=NOW + datetime.timedelta(hours=3))
        self.assertEqual([i['found'] for i in first['items']], [i['found'] for i in again['items']])

    def test_manual_entries(self):
        self.put('bonus-links-manual.json', {'items': [
            {'casino': 'shuffle', 'text': 'Weekend code from the email', 'link': 'https://shuffle.us/promotions', 'code': 'MAIL123', 'expires': '2026-12-31'},
            {'casino': 'shuffle', 'text': 'Bad link', 'link': 'https://random-blog.example/shuffle-code'},
            {'casino': 'shuffle', 'text': 'Someone elses referral', 'link': 'https://shuffle.us/?ref=notcassie'},
            {'casino': 'luckyhands', 'text': 'Removed casino', 'link': 'https://luckyhands.com/promo'},
            {'casino': 'stake', 'text': 'Closed casino', 'link': 'https://stake.us/promo'},
            {'casino': 'shuffle', 'text': 'Already over', 'link': 'https://shuffle.us/old', 'expires': '2026-12-20'},
        ]})
        result = self.run_collect()
        manual = [i for i in result['items'] if i.get('manual')]
        self.assertEqual([i['text'] for i in manual], ['Weekend code from the email'])
        self.assertEqual(manual[0]['expires'], {'date': '2026-12-31'})
        self.assertIn('2 rejected', result['sources']['manual'])

    def test_page_contents(self):
        self.run_collect()
        page = (self.root / 'bonus-links.html').read_text()
        self.assertIn('<link rel="canonical" href="https://chumpchange.win/bonus-links.html">', page)
        self.assertIn('application/ld+json', page)
        self.assertIn('ZXGAKXR6', page)
        self.assertIn('href="https://track.fortunecoins.fun/click?o=1&amp;a=102659&amp;c=16" target="_blank" rel="sponsored noopener"', page)
        self.assertIn('href="https://fortunewins.com/promotions/promo/lucky-number-challenge" target="_blank" rel="noopener"', page)
        self.assertIn('1-800-522-4700', page)
        self.assertIn('No purchase necessary', page)
        self.assertIn('21+ where required', page)
        self.assertIn('Affiliate disclosure', page)
        self.assertIn('CA, NY', page)
        self.assertLess(page.index('ZXGAKXR6'), page.index('Lucky Number Challenge'))

    def test_empty_state(self):
        self.pages['https://fortunewins.com/promotions'] = '<p>Promotions</p>'
        self.pages['https://t.me/s/shuffleus'] = telegram([('shuffleus/8', 'New slot is out today!', '2026-12-29T03:00:00+00:00')])
        self.run_collect()
        self.assertIn('No live offer links right now.', (self.root / 'bonus-links.html').read_text())

    def test_text_is_escaped(self):
        self.put('bonus-links-manual.json', {'items': [
            {'casino': 'shuffle', 'text': '<script>alert(1)</script>', 'link': 'https://shuffle.us/promotions'}]})
        self.run_collect()
        page = (self.root / 'bonus-links.html').read_text()
        self.assertNotIn('<script>alert(1)</script>', page)
        self.assertIn('&lt;script&gt;alert(1)&lt;/script&gt;', page)


class SiteIntegrationTests(unittest.TestCase):
    def test_bonus_page_template_and_sitemap_link_to_bonus_links(self):
        self.assertIn('href="/bonus-links.html">Offer Links</a>', bonus_pages.shell('t', 'd', '', '1', ''))
        self.assertIn(f'{maintain.SITE}/bonus-links.html', maintain.SITEMAP_PAGES)

    def test_nav_script_links_to_bonus_links(self):
        self.assertIn("['bonus-links.html', 'bonuslinks', 'Offer Links']", (REPO / 'app.js').read_text())

    def test_workflow_uses_shared_concurrency_and_rebases(self):
        wf = (REPO / '.github/workflows/bonus-links.yml').read_text()
        self.assertIn('daily-bonuses-', wf)
        self.assertIn('cancel-in-progress: false', wf)
        self.assertIn('git pull --rebase', wf)
        self.assertGreaterEqual(wf.count('cron:'), 3)

    def test_sources_config_points_to_known_casinos(self):
        ids = {c['id'] for c in json.loads((REPO / 'data/casinos.json').read_text())}
        for s in json.loads((REPO / 'data/bonus-link-sources.json').read_text())['sources']:
            self.assertIn(s['casino'], ids)
            self.assertIn(s['type'], cbl.COLLECTORS)
            self.assertFalse(any(h.startswith('track.') for h in s['allowedHosts']))


if __name__ == '__main__':
    unittest.main()
