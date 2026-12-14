"""Unit tests for the daily site upkeep. No live casino sites required."""
import datetime
import json
import socket
import threading
import unittest
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from zoneinfo import ZoneInfo

import maintain

CENTRAL = ZoneInfo('America/Chicago')


class ClassifyTests(unittest.TestCase):
    def test_http_codes(self):
        self.assertEqual(maintain.classify_http(200), 'ok')
        self.assertEqual(maintain.classify_http(301), 'ok')
        self.assertEqual(maintain.classify_http(404), 'dead')
        self.assertEqual(maintain.classify_http(410), 'dead')
        self.assertEqual(maintain.classify_http(403), 'blocked')
        self.assertEqual(maintain.classify_http(401), 'blocked')
        self.assertEqual(maintain.classify_http(429), 'blocked')
        self.assertEqual(maintain.classify_http(500), 'unknown')
        self.assertEqual(maintain.classify_http(503), 'unknown')

    def test_dns_and_timeout(self):
        dead, detail, net = maintain.classify_url_error(socket.gaierror(-2, 'Name or service not known'))
        self.assertEqual(dead, 'dead')
        self.assertFalse(net)
        self.assertIn('DNS', detail)
        unknown, _, net = maintain.classify_url_error(socket.gaierror(-3, 'Temporary failure in name resolution'))
        self.assertEqual(unknown, 'unknown')
        self.assertTrue(net)
        status, _, net = maintain.classify_url_error(TimeoutError('timed out'))
        self.assertEqual(status, 'unknown')
        self.assertTrue(net)
        status, detail, net = maintain.classify_url_error(ConnectionRefusedError('Connection refused'))
        self.assertEqual((status, net), ('dead', False))
        self.assertEqual(detail, 'Connection refused')


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        code = {'/missing': 404, '/gone': 410, '/wall': 403, '/nope': 429}.get(self.path, 200)
        self.send_response(code)
        self.end_headers()
        self.wfile.write(b'ok')

    def log_message(self, fmt, *args):
        return


class LiveCheckTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def url(self, path):
        return f'http://127.0.0.1:{self.port}{path}'

    def test_status_mapping(self):
        self.assertEqual(maintain.check_url(self.url('/ok'))['status'], 'ok')
        self.assertEqual(maintain.check_url(self.url('/missing'))['status'], 'dead')
        self.assertEqual(maintain.check_url(self.url('/gone'))['status'], 'dead')
        self.assertEqual(maintain.check_url(self.url('/wall'))['status'], 'blocked')
        self.assertEqual(maintain.check_url(self.url('/nope'))['status'], 'blocked')


class MergeTests(unittest.TestCase):
    def test_unknown_keeps_previous_dead(self):
        today = datetime.date(2026, 12, 6)
        previous = {'links': {'https://a.example': {'status': 'dead', 'detail': 'HTTP 404'}}}
        results = {'https://a.example': {'status': 'unknown', 'detail': 'Timed out', 'net': True},
                   'https://b.example': {'status': 'ok', 'detail': 'HTTP 200', 'net': False}}
        merged = maintain.merge_health(results, previous, today)
        self.assertEqual(merged['links']['https://a.example']['status'], 'dead')
        self.assertEqual(merged['links']['https://a.example']['detail'], 'HTTP 404')
        self.assertEqual(merged['links']['https://b.example']['status'], 'ok')

    def test_outage_keeps_file(self):
        results = {f'https://h{i}.example': {'status': 'unknown', 'detail': 'Timed out', 'net': True} for i in range(8)}
        self.assertIsNone(maintain.merge_health(results, {'links': {}}, datetime.date(2026, 12, 6)))

    def test_real_404_is_not_an_outage(self):
        results = {f'https://h{i}.example': {'status': 'dead', 'detail': 'HTTP 404', 'net': False} for i in range(8)}
        merged = maintain.merge_health(results, {}, datetime.date(2026, 12, 6))
        self.assertEqual(set(row['status'] for row in merged['links'].values()), {'dead'})


class DealTests(unittest.TestCase):
    def test_date_expiry_matches_the_site(self):
        today = datetime.date(2026, 12, 6)
        now = datetime.datetime(2026, 12, 6, 1, 0, tzinfo=CENTRAL)
        deals = [
            {'title': 'Still on', 'expires': '2026-12-06'},
            {'title': 'Gone', 'expires': '2026-12-05'},
            {'title': 'No date', 'expires': ''},
            {'title': 'Open ended'},
            'not-a-deal',
        ]
        kept = maintain.expire_deals(deals, today, now)
        titles = [d.get('title') if isinstance(d, dict) else d for d in kept]
        self.assertEqual(titles, ['Still on', 'No date', 'Open ended', 'not-a-deal'])

    def test_timestamp_expiry(self):
        today = datetime.date(2026, 12, 6)
        now = datetime.datetime(2026, 12, 6, 8, 0, tzinfo=CENTRAL)
        self.assertTrue(maintain.deal_is_expired({'expires': '2026-12-06T01:00:00-06:00'}, today, now))
        self.assertFalse(maintain.deal_is_expired({'expires': '2026-12-07T01:00:00-06:00'}, today, now))
        self.assertFalse(maintain.deal_is_expired({'expires': 'not-a-date'}, today, now))


class DirectoryTests(unittest.TestCase):
    def test_parses_referrals_official_and_extra(self):
        casinos, links = maintain.parse_directory()
        ids = {c['id'] for c in casinos}
        self.assertNotIn('stake', ids)  # closed to new signups
        self.assertNotIn('luckyhands', ids)
        self.assertNotIn('dogghouse', ids)
        self.assertIn('farmspins', ids)
        self.assertIn('acebet', ids)
        self.assertNotIn('https://stake.us/?c=Chump', links)
        self.assertNotIn('https://luckyhands.com', links)
        self.assertNotIn('https://snoopdogg.onelink.me/Iztv/U-CAS-5RS-YP', links)
        self.assertNotIn('https://dogghousecasino.com', links)
        self.assertIn('https://acebet.cc/welcome/r/chumpchange', links)
        self.assertIn('https://farmspins.com', links)
        self.assertIn('https://www.cardcrush.com/lp/raf?r=c48a0daa%2F114744153', links)
        self.assertTrue(any('referral' in label for label in links['https://acebet.cc/welcome/r/chumpchange']))

    def test_git_dates_match_the_old_manual_list(self):
        casinos, _ = maintain.parse_directory()
        meta = maintain.build_casino_meta(
            datetime.date(2026, 12, 6),
            maintain.first_seen_dates(),
            [c['id'] for c in casinos],
        )
        self.assertEqual(meta['original'], '2026-11-29')
        self.assertEqual(meta['added']['acebet'], '2026-12-02')
        self.assertEqual(meta['added']['yaycasino'], '2026-12-04')
        self.assertEqual(meta['added']['newluck'], '2026-12-04')
        self.assertEqual(meta['added']['farmspins'], '2026-12-05')
        self.assertNotIn('stake', meta['added'])
        self.assertNotIn('zula', meta['added'])


class FeedTests(unittest.TestCase):
    def test_one_item_per_day_and_valid_rss(self):
        today = datetime.date(2026, 12, 6)
        now = datetime.datetime(2026, 12, 6, 1, 0, tzinfo=CENTRAL)
        daily = {'changes': [
            {'day': '2026-12-06', 'n': 'Stake.us', 'field': 'daily', 'from': 'Med', 'to': 'High'},
            {'day': '2026-12-05', 'n': 'Old', 'field': 'signup', 'from': '1 SC', 'to': '2 SC'},
        ], 'casinos': {'a': {'daily': 'High'}, 'b': {'daily': 'Low'}}}
        deals = [{'title': 'Free spin', 'casino': 'Modo', 'expires': '2026-12-08', 'link': 'https://modo.us'}]
        meta = {'original': '2026-11-29', 'added': {'farmspins': '2026-12-05', 'acebet': '2026-12-02'}}
        casinos = [
            {'id': 'farmspins', 'name': 'FarmSpins', 'welcome': '1 SC'},
            {'id': 'acebet', 'name': 'AceBet', 'welcome': '10 SC'},
            {'id': 'stake', 'name': 'Stake.us', 'welcome': '25 SC'},
        ]
        html = maintain.feed_html(today, daily, deals, meta, casinos, now)
        self.assertIn('Stake.us', html)
        self.assertNotIn('Old', html)
        self.assertIn('Free spin', html)
        self.assertIn('AceBet', html)
        self.assertNotIn('https://modo.us', html)
        self.assertIn('https://chumpchange.win/', html)
        item = {'date': '2026-12-06', 'guid': 'https://chumpchange.win/#drop-2026-12-06', 'html': html, 'title': 'Daily'}
        again = {'date': '2026-12-06', 'guid': item['guid'], 'html': html, 'title': 'Daily'}
        older = {'date': '2026-12-05', 'guid': 'https://chumpchange.win/#drop-2026-12-05', 'html': '<p>old</p>', 'title': 'Old'}
        items = maintain.upsert_feed_item([older, item], again)
        self.assertEqual([i['date'] for i in items], ['2026-12-06', '2026-12-05'])
        root = ET.fromstring(maintain.render_feed(items))
        self.assertEqual(root.tag, 'rss')
        guids = [g.text for g in root.findall('./channel/item/guid')]
        self.assertEqual(guids, ['https://chumpchange.win/#drop-2026-12-06', 'https://chumpchange.win/#drop-2026-12-05'])
        links = [g.text for g in root.findall('./channel/item/link')]
        self.assertEqual(set(links), {'https://chumpchange.win/'})
        self.assertIn('06 Dec 2026', maintain.rfc822_1am_central(today))

    def test_original_directory_is_not_mailed_as_new(self):
        today = datetime.date(2026, 12, 5)
        now = datetime.datetime(2026, 12, 5, 12, 0, tzinfo=CENTRAL)
        meta = {'original': '2026-11-29', 'added': {'farmspins': '2026-12-05'}}
        casinos = [
            {'id': 'stake', 'name': 'Stake.us', 'welcome': '25 SC'},
            {'id': 'farmspins', 'name': 'FarmSpins', 'welcome': '1 SC'},
        ]
        fresh = maintain.new_casinos(casinos, meta, today)
        self.assertEqual([c['id'] for c in fresh], ['farmspins'])


class IssueTests(unittest.TestCase):
    def test_actions(self):
        body = maintain.issue_body(datetime.date(2026, 12, 6), [{
            'url': 'https://gone.example', 'detail': 'HTTP 404', 'labels': ['Example referral'],
        }])
        self.assertIn(maintain.ISSUE_MARKER, body)
        self.assertEqual(maintain.urls_in_issue(body), ['https://gone.example'])
        existing = {'state': 'open', 'body': body}
        self.assertEqual(maintain.issue_action(existing, ['https://gone.example']), 'skip')
        self.assertEqual(maintain.issue_action(existing, ['https://other.example']), 'update')
        self.assertEqual(maintain.issue_action(existing, []), 'close')
        self.assertEqual(maintain.issue_action(None, ['https://gone.example']), 'create')
        self.assertEqual(maintain.issue_action({'state': 'closed', 'body': body}, ['https://gone.example']), 'reopen')
        self.assertEqual(maintain.issue_action(None, []), 'skip')
        self.assertEqual(maintain.issue_action({'state': 'closed', 'body': ''}, []), 'skip')


class SiteStampTests(unittest.TestCase):
    def test_goatcounter_code_survives_the_daily_stamp(self):
        payload = maintain.site_payload(datetime.date(2026, 12, 12), {
            'goatcounter': 'chumpchange',
            'updated': '2020-01-01',
        })
        self.assertEqual(payload['goatcounter'], 'chumpchange')
        self.assertEqual(payload['updated'], '2026-12-12')
        self.assertEqual(payload['timezone'], 'America/Chicago')
        bad = maintain.site_payload(datetime.date(2026, 12, 12), {'goatcounter': 'Not A Code!'})
        self.assertEqual(bad['goatcounter'], 'chumpchange')


class SitemapTests(unittest.TestCase):
    def test_pages_and_robots(self):
        xml = maintain.render_sitemap(datetime.date(2026, 12, 6))
        root = ET.fromstring(xml)
        ns = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
        locs = [el.text for el in root.findall('sm:url/sm:loc', ns)]
        self.assertIn('https://chumpchange.win/', locs)
        self.assertIn('https://chumpchange.win/school.html', locs)
        self.assertIn('https://chumpchange.win/privacy.html', locs)
        self.assertTrue(all('2026-12-06' in (el.text or '') for el in root.findall('sm:url/sm:lastmod', ns)))
        self.assertIn('Sitemap: https://chumpchange.win/sitemap.xml', maintain.ROBOTS)


class CentralDateTests(unittest.TestCase):
    def test_daily_stamp_uses_chicago(self):
        import update_daily
        utc = datetime.timezone.utc
        # 3:00 UTC is still the previous evening in Central (UTC-6 in December).
        evening = datetime.datetime(2026, 12, 12, 3, 0, tzinfo=utc)
        self.assertEqual(update_daily.central_today(evening), datetime.date(2026, 12, 11))
        morning = datetime.datetime(2026, 12, 12, 7, 30, tzinfo=utc)
        self.assertEqual(update_daily.central_today(morning), datetime.date(2026, 12, 12))


if __name__ == '__main__':
    unittest.main()
