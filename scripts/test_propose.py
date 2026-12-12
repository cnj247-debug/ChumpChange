"""Bonus proposals stay off the live site until the numbers are verified."""
import datetime
import pathlib
import unittest

import propose_bonuses
import update_daily

ROOT = pathlib.Path(__file__).resolve().parent.parent
TODAY = datetime.date(2026, 12, 12)


def casino(cid, name, welcome='10 SC', sc=10, daily='Med'):
    return {'id': cid, 'n': name, 'w': welcome, 'sc': sc, 'daily': daily, 'note': ''}


class ParseTests(unittest.TestCase):
    def test_short_table_is_not_used(self):
        html = '<table><tr><th>Name</th><th>Welcome Bonus</th><th>Daily Freebie</th></tr>'
        html += ''.join(f'<tr><td>Place {i}</td><td>1 SC</td><td>LOW</td></tr>' for i in range(5))
        html += '</table>'
        self.assertIsNone(update_daily.parse_sweepsgrail_html(html))

    def test_rating_is_not_a_daily_amount(self):
        self.assertEqual(update_daily.daily_amount_text('HIGH'), '')
        self.assertEqual(update_daily.daily_amount_text('MED', 'Low'), '')
        self.assertEqual(update_daily.daily_amount_text('HIGH 0.3 SC'), '0.3 SC')
        self.assertEqual(update_daily.daily_amount_text('1 SC + 5K GC'), '1 SC + 5K GC')

    def test_table_keeps_an_amount_and_ignores_a_rating(self):
        html = '<table><tr><th>Name</th><th>Welcome Bonus</th><th>Daily Freebie</th></tr>'
        html += ''.join(
            f'<tr><td>Place {i}</td><td>1 SC</td><td>{"0.3 SC" if i == 0 else "MED"}</td></tr>'
            for i in range(32)
        )
        html += '</table>'
        parsed = update_daily.parse_sweepsgrail_html(html)
        self.assertEqual(parsed[update_daily.norm('Place 0')]['dailyAmt'], '0.3 SC')
        self.assertEqual(parsed[update_daily.norm('Place 1')]['dailyAmt'], '')
        self.assertEqual(parsed[update_daily.norm('Place 1')]['daily'], 'Med')

    def test_dash_welcome_is_not_verified(self):
        self.assertIsNone(propose_bonuses.verified_welcome('-'))
        self.assertIsNone(propose_bonuses.verified_welcome('See site'))
        self.assertIsNone(propose_bonuses.spins_phrase('10 SC'))
        self.assertEqual(propose_bonuses.spins_phrase('10 SC + 20 free spins'), '20 free spins')


class ProposalTests(unittest.TestCase):
    def test_no_change_opens_nothing(self):
        records = [casino('zula', 'Zula Casino')]
        daily = {'casinos': [{'id': 'zula', 'daily': 'Med', 'w': '10 SC', 'sc': 10}], 'changes': []}
        src = {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'Med', 'w': '10 SC'}}
        items, _records, _daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        self.assertEqual(items, [])

    def test_a_rating_cannot_wipe_a_hand_set_amount(self):
        records = [casino('zula', 'Zula Casino')]
        daily = {'casinos': [{'id': 'zula', 'daily': 'Med', 'w': '10 SC', 'sc': 10, 'dailyAmt': '1 SC + 10K GC', 'dailySc': 1, 'dailyGc': 10000, 'dailySource': 'https://example.com/zula', 'dailyManual': True}], 'changes': []}
        src = {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'High', 'w': '10 SC', 'dailyAmt': 'High'}}
        items, _records, new_daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        saved = {row['id']: row for row in new_daily['casinos']}
        self.assertEqual(saved['zula']['dailyAmt'], '1 SC + 10K GC')
        self.assertEqual(saved['zula']['dailySc'], 1)
        self.assertEqual(saved['zula']['dailySource'], 'https://example.com/zula')
        self.assertFalse(any('Daily free play' in line for item in items for line in item['lines']))
        blank = {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'High', 'w': '10 SC', 'dailyAmt': ''}}
        kept = propose_bonuses.build_proposal(records, daily, blank, TODAY)
        self.assertEqual(kept[2]['casinos'][0]['dailyAmt'], '1 SC + 10K GC')
        self.assertEqual(kept[2]['casinos'][0]['dailyGc'], 10000)

    def test_daily_amount_is_saved_and_a_blank_does_not_wipe_it(self):
        records = [casino('zula', 'Zula Casino')]
        daily = {'casinos': [{'id': 'zula', 'daily': 'Med', 'w': '10 SC', 'sc': 10}], 'changes': []}
        src = {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'Med', 'w': '10 SC', 'dailyAmt': '0.3 SC'}}
        items, _records, new_daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        self.assertIn('0.3 SC', items[0]['lines'][0])
        saved = {row['id']: row for row in new_daily['casinos']}
        self.assertEqual(saved['zula']['dailyAmt'], '0.3 SC')
        kept = propose_bonuses.build_proposal(records, new_daily, {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'Med', 'w': '10 SC', 'dailyAmt': ''}}, TODAY)
        self.assertEqual(kept[0], [])
        self.assertEqual(kept[2]['casinos'][0]['dailyAmt'], '0.3 SC')

    def test_rating_change_is_described_with_a_source(self):
        records = [casino('zula', 'Zula Casino')]
        daily = {'casinos': [{'id': 'zula', 'daily': 'Med', 'w': '10 SC', 'sc': 10}], 'changes': []}
        src = {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'High', 'w': '10 SC'}}
        items, new_records, new_daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        self.assertEqual(len(items), 1)
        self.assertIn('Med → High', items[0]['lines'][0])
        self.assertEqual(items[0]['source_url'], 'https://sweepsgrail.com')
        self.assertEqual(new_records[0]['daily'], 'High')
        saved = {row['id']: row for row in new_daily['casinos']}
        self.assertEqual(saved['zula']['daily'], 'High')

    def test_plain_signup_updates_the_card(self):
        records = [casino('zula', 'Zula Casino', '10 SC', 10)]
        daily = {'casinos': [{'id': 'zula', 'daily': 'Med', 'w': '10 SC', 'sc': 10}], 'changes': []}
        src = {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'Med', 'w': '15 SC'}}
        items, new_records, _daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        self.assertEqual(new_records[0]['w'], '15 SC')
        self.assertEqual(new_records[0]['sc'], 15)
        self.assertIn('15 SC', items[0]['lines'][0])

    def test_curated_welcome_is_not_wiped(self):
        records = [casino('fortunewins', 'Fortune Wins', 'Up to 7,700 FC', 0, 'High')]
        daily = {'casinos': [{'id': 'fortunewins', 'daily': 'High', 'w': '3,000 FC', 'sc': 0}], 'changes': []}
        src = {update_daily.norm('Fortune Wins'): {'name': 'Fortune Wins', 'daily': 'High', 'w': '5,000 FC'}}
        items, new_records, _daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        self.assertEqual(new_records[0]['w'], 'Up to 7,700 FC')
        self.assertIn('left as-is', items[0]['lines'][0])
        self.assertNotIn('spins', new_records[0])

    def test_unverified_welcome_is_skipped(self):
        records = [casino('zula', 'Zula Casino')]
        daily = {'casinos': [{'id': 'zula', 'daily': 'Med', 'w': '10 SC', 'sc': 10}], 'changes': []}
        src = {update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'Med', 'w': '-'}}
        items, new_records, _daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        self.assertEqual(items, [])
        self.assertEqual(new_records[0]['w'], '10 SC')

    def test_removed_casino_is_not_added(self):
        records = [casino('zula', 'Zula Casino')]
        daily = {'casinos': [{'id': 'zula', 'daily': 'Med', 'w': '10 SC', 'sc': 10}], 'changes': []}
        src = {
            update_daily.norm('Zula Casino'): {'name': 'Zula Casino', 'daily': 'Med', 'w': '10 SC'},
            update_daily.norm('LuckyHands'): {'name': 'LuckyHands', 'daily': 'High', 'w': '50 SC'},
            update_daily.norm('Dogg House'): {'name': 'Dogg House', 'daily': 'High', 'w': '20 SC'},
        }
        items, new_records, new_daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        ids = {row['id'] for row in new_records}
        self.assertNotIn('luckyhands', ids)
        self.assertNotIn('dogghouse', ids)
        saved = {row['id'] for row in new_daily['casinos']}
        self.assertNotIn('luckyhands', saved)
        self.assertEqual(items, [])

    def test_spins_only_when_the_source_states_them(self):
        records = [casino('clubs', 'Clubs', '10 Spins', 0, 'Med')]
        daily = {'casinos': [{'id': 'clubs', 'daily': 'Med', 'w': '5 Spins', 'sc': 0}], 'changes': []}
        src = {update_daily.norm('Clubs'): {'name': 'Clubs', 'daily': 'Med', 'w': '10 Spins'}}
        _items, new_records, _daily = propose_bonuses.build_proposal(records, daily, src, TODAY)
        self.assertEqual(new_records[0]['spins'], '10 free spins')
        self.assertEqual(new_records[0]['sc'], 0)


class CmsConfigTests(unittest.TestCase):
    def test_pages_config_matches_the_data_files(self):
        import yaml
        cfg = yaml.safe_load((ROOT / '.pages.yml').read_text())
        types = {'string', 'text', 'number', 'boolean', 'date', 'select', 'object', 'image', 'file', 'rich-text', 'code', 'reference', 'block', 'uuid'}
        names = []

        def walk(fields):
            for field in fields or []:
                self.assertIn(field['type'], types, field.get('name'))
                self.assertRegex(field['name'], r'^[A-Za-z0-9_-]+$')
                if field['type'] == 'select':
                    self.assertIn('values', field.get('options') or {})
                if field['type'] == 'object':
                    walk(field.get('fields'))

        def walk_content(entries):
            for entry in entries:
                names.append(entry['name'])
                self.assertIn(entry['type'], {'collection', 'file', 'group'})
                if entry['type'] == 'group':
                    walk_content(entry['items'])
                    continue
                path = ROOT / entry['path']
                self.assertTrue(path.exists(), entry['path'])
                if entry.get('list'):
                    self.assertIsInstance(json.loads(path.read_text()), list)
                walk(entry.get('fields'))

        import json
        walk_content(cfg['content'])
        self.assertEqual(len(names), len(set(names)))
        casino_fields = next(item['fields'] for item in cfg['content'] if item['name'] == 'casinos')
        field_names = {field['name'] for field in casino_fields}
        self.assertIn('rtp', field_names)
        self.assertIn('volatility', field_names)
        self.assertIn('affiliate', field_names)


class WorkflowTests(unittest.TestCase):
    def test_nightly_job_does_not_publish_bonuses(self):
        text = (ROOT / '.github' / 'workflows' / 'daily-bonuses.yml').read_text()
        self.assertIn('propose_bonuses.py', text)
        self.assertIn('pull-requests: write', text)
        self.assertNotIn('python scripts/update_daily.py', text)
        commit = text.split('paths=(', 1)[1].split(')', 1)[0]
        self.assertNotIn('data/daily.json', commit)


if __name__ == '__main__':
    unittest.main()
