
import contextlib
import datetime
import io
import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bonus_pages
import collect_bonus_links
import propose_bonuses
import update_daily
import wording

ROOT = pathlib.Path(__file__).resolve().parent.parent
TODAY = datetime.date(2026, 12, 30)


class WordingTests(unittest.TestCase):
    def test_scraped_old_offers_do_not_reintroduce_wording(self):
        cases = [
            ('onyxodds', 'OnyxOdds', '50 for $10', wording.PAID_OFFER),
            ('novig', 'Novig', '50 for $10', wording.PAID_OFFER),
            ('bracco', 'Bracco', 'Free $5', wording.FREE_SIGNUP),
            ('betr', 'Betr', '$10 Welcome Offer', wording.WELCOME),
        ]
        for cid, name, raw, cleaned in cases:
            with self.subTest(cid=cid):
                rows = [{'id': cid, 'n': name, 'w': cleaned, 'daily': 'None'}]
                daily = {'casinos': [{'id': cid, 'w': cleaned, 'daily': 'None'}], 'changes': []}
                src = {update_daily.norm(name): {'name': name, 'w': raw, 'daily': 'None'}}
                items, _, _ = propose_bonuses.build_proposal(rows, daily, src, TODAY)
                self.assertEqual(items, [])

                rows[0]['w'] = '2 SC'
                daily['casinos'][0]['w'] = '2 SC'
                src[update_daily.norm(name)]['dailyAmt'] = 'Free $3 daily bonus'
                items, new_rows, new_daily = propose_bonuses.build_proposal(rows, daily, src, TODAY)
                self.assertTrue(items)
                self.assertEqual(new_rows[0]['w'], cleaned)
                self.assertEqual(new_daily['casinos'][0]['w'], cleaned)
                self.assertEqual(new_daily['casinos'][0]['dailyAmt'], 'Free daily coins')

    def test_brands_links_and_package_prices_are_preserved(self):
        brands = ['Zula Casino', 'ReBet']
        text = 'Zula Casino daily bonus: https://zulacasino.com/bonus/ $10'
        self.assertEqual(
            wording.clean('Zula Casino daily bonus at https://zulacasino.com/bonus/', brands),
            'Zula Casino daily offer at https://zulacasino.com/bonus/')
        for paid in (
            '$20 purchase: 60,000 GC + 40 SC + 2-15 SC Welcome Wheel + 25 SC Power Boost',
            '75,000 GC + 0.20 SC on sign-up; $9.99 package 500,000 GC + 25 SC',
            '250 BS + 25 SC for $9.99',
            'Welcome pack is a $9.99 purchase. Daily offer up to 2 SC. 100 SC minimum to redeem.',
        ):
            self.assertEqual(wording.clean(paid, brands, context='signup'), paid)
        self.assertNotIn('$', wording.clean(text, brands))

    def test_betzy_exception(self):
        note = 'Social sweepstakes casino. 18+.'
        self.assertEqual(wording.clean_row({'id': 'betzy', 'note': note})['note'], note)
        self.assertEqual(wording.clean(note, cid='betzy'), 'Social sweepstakes site. 18+.')

    def test_manual_and_saved_offer_links_are_cleaned(self):
        casinos = {'zula': {'id': 'zula', 'n': 'Zula Casino', 'url': 'https://zulacasino.com'}}
        item = {'casino': 'zula', 'kind': 'code', 'text': 'Zula Casino bonus: Free $5. Use code BONUS123.',
                'code': 'BONUS123', 'link': 'https://zulacasino.com/bonus/'}
        cleaned = collect_bonus_links.clean_item(item, casinos)
        self.assertEqual(cleaned['text'], 'Zula Casino offer: Free Sweeps Coins. Use code BONUS123.')
        self.assertEqual(cleaned['code'], 'BONUS123')
        self.assertEqual(cleaned['link'], item['link'])
        rendered = collect_bonus_links.render_item(item, casinos)
        self.assertNotIn('Free $5', rendered)

    def test_generated_page_hides_banned_company_name(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            (root / 'data').mkdir()
            (root / 'casinos.html').write_text('')
            rows = [{'id': 'jackpotgo', 'n': 'Jackpot Go', 'w': '0.6 SC',
                     'parent': 'Jackpot Go Casino Entertainment Ltd.'}]
            (root / 'data' / 'casinos.json').write_text(json.dumps(rows))
            daily = {'jackpotgo': {'w': 'Free $5'}}
            bonus_pages.build(root, daily, lambda r: False, lambda p, t: p.write_text(t))
            page = (root / 'bonus' / 'jackpotgo.html').read_text()
            self.assertNotIn('Jackpot Go Casino Entertainment', page)
            self.assertNotIn('Free $5', page)
            self.assertIn(wording.FREE_SIGNUP, page)

    def test_feed_keeps_links(self):
        rows = [{'id': 'bracco', 'n': 'Bracco'}]
        fragment = '<ul><li>Bracco — added Dec 30, 2026 — Free $5</li></ul><a href="https://example.com/bonus">Link</a>'
        self.assertEqual(
            wording.clean_html(fragment, rows),
            '<ul><li>Bracco — added Dec 30, 2026 — Free Sweeps Coins on sign-up</li></ul>'
            '<a href="https://example.com/bonus">Link</a>')


if __name__ == '__main__':
    unittest.main()
