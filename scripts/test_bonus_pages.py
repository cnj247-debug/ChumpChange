import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bonus_pages  # noqa: E402
import maintain  # noqa: E402


class BonusPageTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = pathlib.Path(self.tmp.name)
        (self.root / 'data').mkdir()
        (self.root / 'casinos.html').write_text('<link href="style.css?v=77">')
        self.casinos = [
            {'id': 'alpha', 'n': 'Alpha & <Co>', 'w': '2 SC', 'url': 'https://a.test', 'affiliate': 'https://a.test/?r=1'},
            {'id': 'beta', 'n': 'Beta', 'w': '5 SC', 'url': 'https://b.test'},
            {'id': 'bare', 'n': 'Bare', 'url': 'https://c.test'},
            {'id': 'closed', 'n': 'Closed', 'w': '1 SC', 'url': 'https://d.test', 'closedToNew': True},
            {'id': 'gone', 'n': 'Gone', 'w': '1 SC', 'url': 'https://e.test'},
        ]
        self.daily = {'beta': {'id': 'beta', 'w': 'See site', 'dailyAmt': '1 SC'}}
        self.put('daily.json', {'updated': '2026-12-12'})
        self.put('states.json', {'restricted': ['CA', 'NY']})

    def put(self, name, value):
        (self.root / 'data' / name).write_text(json.dumps(value))

    def build(self):
        self.put('casinos.json', self.casinos)
        return bonus_pages.build(self.root, self.daily, lambda r: r['id'] == 'gone', maintain.atomic_write)

    def page(self, name):
        return (self.root / 'bonus' / name).read_text()

    def test_only_open_casinos_with_a_bonus_get_pages(self):
        found = self.build()
        self.assertEqual({p.name for p in (self.root / 'bonus').iterdir()}, {'index.html', 'alpha.html', 'beta.html'})
        self.assertEqual(sorted(found), sorted(bonus_pages.urls(self.root)))

    def test_page_content(self):
        self.build()
        alpha = self.page('alpha.html')
        self.assertIn('Alpha &amp; &lt;Co&gt; welcome offer</h1>', alpha)
        self.assertIn('href="https://chumpchange.win/bonus/alpha.html"', alpha)
        self.assertIn('rel="sponsored noopener"', alpha)
        self.assertIn('December 12, 2026', alpha)
        self.assertIn('CA, NY', alpha)
        beta = self.page('beta.html')
        self.assertNotIn('See site', beta)
        self.assertNotIn('5 SC', beta)

    def test_paid_offer_is_not_called_a_signup_bonus(self):
        self.casinos[0]['w'] = '50 for $10'
        self.build()
        self.assertIn('Purchase offer: Paid offer, see the official site', self.page('alpha.html'))
        self.assertNotIn('$10', self.page('alpha.html'))
        self.assertNotIn('Signup bonus', self.page('alpha.html'))

    def test_dead_referral_falls_back(self):
        self.put('link-health.json', {'links': {'https://a.test/?r=1': {'status': 'dead'}}})
        self.build()
        self.assertIn('href="https://a.test" target', self.page('alpha.html'))
        self.assertNotIn('Sponsored</span>', self.page('alpha.html'))

    def test_removed_casino_loses_page_and_empty_data_keeps_pages(self):
        self.build()
        self.casinos[0]['closedToNew'] = True
        self.build()
        self.assertFalse((self.root / 'bonus' / 'alpha.html').exists())
        self.casinos = []
        with self.assertRaises(ValueError):
            self.build()
        self.assertTrue((self.root / 'bonus' / 'beta.html').exists())


if __name__ == '__main__':
    unittest.main()
