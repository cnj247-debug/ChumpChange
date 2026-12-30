"""Build the guide page guides/missing-daily-free-coins.html in the site's normal style.

The guide text lives in this file so the page can be rebuilt if the shared
header or footer changes. Run: python scripts/build_guide.py
"""
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bonus_pages  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATH = 'guides/missing-daily-free-coins.html'
TITLE = 'Missing Daily Free Coins? Zula, Sportzino, Fortune Wins'
DESCRIPTION = ('Daily free coins missing or smaller than yesterday on Zula Casino, Sportzino or Fortune Wins? '
               'Where to claim, what to check first, and what to send support. 18+.')

BODY = '''<nav class="crumbs" aria-label="Breadcrumb"><a href="school.html">Rookie School</a> / Guides / Missing daily free coins</nav>
<article class="card glow guide-article">
<h1 class="display grad-gold">Why are my daily free coins missing? Zula Casino, Sportzino and Fortune Wins</h1>
<p class="sub">Checked against official site pages and rules on December 30, 2026.</p>
<p class="aff-disclosure">This page has links to offers where Chump Change may earn a commission, at no cost to you. 18+ (21+ where required). No purchase necessary. Void where prohibited.</p>
<p>If your daily free coins are missing, open the site's Coin Store and check whether the next daily reward is available yet. All three sites also say that daily prize coins depend on your balance being below a limit they set. The amount shown can also change from one day to the next as you move through a streak.</p>

<h2>Where to find your daily coins</h2>
<div class="table-scroll"><table class="guide-table">
<thead><tr><th>Site</th><th>Where to claim</th><th>What to expect</th><th>When it's available</th></tr></thead>
<tbody>
<tr><td data-label="Site"><a href="bonus/zula.html">Zula Casino</a></td><td data-label="Where to claim">Coin Store</td><td data-label="What to expect">Gold Coins (GC) and Sweeps Coins (SC). The public daily offer page does not list a fixed amount.</td><td data-label="When it's available">Once per day. The public page does not give a reset time.</td></tr>
<tr><td data-label="Site"><a href="bonus/sportzino.html">Sportzino</a></td><td data-label="Where to claim">Coin Store, then Claim Free Rewards</td><td data-label="What to expect">A 7-day streak of GC and SC. Sportzino's public page lists different amounts in different sections.</td><td data-label="When it's available">Every 24 hours, according to Sportzino's description</td></tr>
<tr><td data-label="Site"><a href="bonus/fortunewins.html">Fortune Wins</a></td><td data-label="Where to claim">Coin Store, then Free Rewards (open it with the Get Coins icon)</td><td data-label="What to expect">GC and Fortune Wins' prize coins (FC). At the starting Bronze tier, amounts rise and fall over 7 days.</td><td data-label="When it's available">Once per day</td></tr>
</tbody></table></div>
<p class="sub">Sources: <a href="https://www.zulacasino.com/promotions/promo/daily-login-bonus" target="_blank" rel="noopener">Zula Casino daily offer</a>, <a href="https://sportzino.com/promotions/promo/daily-login-bonus" target="_blank" rel="noopener">Sportzino daily offer</a>, <a href="https://fortunewins.com/promotions/promo/daily-bonus" target="_blank" rel="noopener">Fortune Wins daily offer</a>.</p>

<h2>What to check first</h2>
<ol class="guide-steps">
<li><b>Make sure you're in the right account.</b> If you sign in with Google, Facebook or a different email address, confirm that the account shown is the one you used yesterday.</li>
<li><b>Open the Coin Store.</b> Sportzino and Fortune Wins describe a separate step where you collect your daily coins. On Sportzino, choose Claim Free Rewards and click Collect next to the progressive daily reward.</li>
<li><b>Check both coin balances separately.</b> Gold Coins are for play only. Sweeps Coins and FC may appear in a separate balance, often marked as unplayed, until you complete the site's playthrough requirement.</li>
<li><b>Look at the time.</b> A new day on your calendar doesn't necessarily mean a new reward is ready. Use any countdown or claim message shown in your account.</li>
<li><b>Finish any pending verification.</b> Sportzino asks new players to complete registration and verification. Fortune Wins tells players to verify their email and phone number when claiming rewards.</li>
<li><b>Refresh and sign in again.</b> If the Coin Store looks blank or out of date, refresh the page, sign out and back in, or try another browser. These are general troubleshooting steps, not guarantees that coins will appear.</li>
</ol>
<p>The <a href="drops.html">daily checklist on Chump Change</a> resets at midnight Central. That's only our checklist. Each site controls when its own coins become available.</p>

<h2>Why you might get Gold Coins without prize coins</h2>
<p>Section 3.2.2 of the official rules for <a href="https://www.zulacasino.com/sweeps-rules" target="_blank" rel="noopener">Zula Casino</a>, <a href="https://sportzino.com/sweeps-rules" target="_blank" rel="noopener">Sportzino</a> and <a href="https://fortunewins.com/sweeps-rules" target="_blank" rel="noopener">Fortune Wins</a> describes daily prize coins as being given when you log in and your prize-coin balance is lower than a threshold determined by the site. Fortune Wins uses FC for this check.</p>
<p>The rules don't publish the exact threshold. If you received Gold Coins but no Sweeps Coins or FC, your existing balance is one possible explanation. It isn't the only one, though, so ask the site's support team if your account doesn't explain why.</p>
<p>You don't need to rush through coins to chase a daily reward. Keep playing only if you're doing it for fun, and stop when you reach the limit you set for yourself.</p>

<h2>When the reward is smaller than yesterday</h2>
<p>A smaller reward doesn't always mean something went wrong.</p>
<p><b>Sportzino:</b> Sportzino says missing a day resets your streak to Day 1, and a new streak starts after Day 7. Its official daily page currently lists 20,000 GC plus 1 SC as the first reward near the top. Farther down, its streak table lists 2,000 GC plus 0.2 SC for Day 1. The same page says offers may vary by location. Use the amount displayed in your own Coin Store, and send support a screenshot if that amount differs from what lands in your account.</p>
<p><b>Fortune Wins:</b> Its regular Bronze schedule alternates between larger and smaller amounts. Days 1, 3 and 5 list 150,000 GC plus 50 FC. Days 2, 4 and 6 list 75,000 GC plus 25 FC. Day 7 lists 300,000 GC plus 100 FC. Missing a day resets this streak too.</p>
<p>Fortune Wins counts FC differently from Sweeps Coins. Its <a href="https://fortunewins.com/promotions" target="_blank" rel="noopener">promotions page</a> says 100 FC is worth about 1 SC, so don't compare the two numbers directly.</p>

<h2>Fortune Wins after your first week</h2>
<p>The Fortune Wins <a href="https://fortunewins.com/promotions/promo/sign-up-bonus" target="_blank" rel="noopener">welcome offer</a> is only for new accounts. It includes separate rewards for actions such as verifying your phone, turning on email notifications and using the first-day Wheel of Luck. The advertised maximum depends on completing those actions, and the wheel prize is described as an "up to" amount.</p>
<p>Some first-week rewards also arrive later. Fortune Wins says the reward for 150 spins in Hot games during the first week is sent by email on the first Tuesday after 7 days from signing up. Check your spam folder if you're waiting for it.</p>
<p>After the first week, existing players can still collect regular daily rewards. Those amounts can be smaller than the new-player rewards, which is expected.</p>

<h2>What to send to support</h2>
<p>Take a screenshot showing the date, the Coin Store and both balances. Use the help or contact option on the official site, such as <a href="https://support.zulacasino.com/portal/en/home" target="_blank" rel="noopener">Zula Casino support</a> or <a href="https://support.sportzino.com/portal/en/home" target="_blank" rel="noopener">Sportzino support</a>.</p>
<p>You can copy this message:</p>
<blockquote class="guide-quote">Hello. My daily free coins are missing or smaller than expected. I last collected them on [date and time, including time zone]. Today, on [date and time], I saw [what the Coin Store showed]. I received [amount of Gold Coins] and [amount of prize coins]. Could you please check my account and explain what happened? I've attached a screenshot.</blockquote>
<p>Never send anyone your password or a verification code. Don't open a second account to replace missing coins, because duplicate accounts can get you banned.</p>

<h2>Other ways to get free coins</h2>
<p>Eligible players can request free coins by mail without buying anything. The current rules describe 5 SC for a Zula Casino request, 5 SC for a Sportzino request and 500 FC for a Fortune Wins request. You need to generate a one-time mail code in your account and follow the exact instructions in that site's official rules. Read our <a href="school.html#l6">lesson on free coins by mail</a> for an introduction.</p>
<p>If you're new and don't have an account yet, you can compare our pages for <a href="bonus/fortunewins.html">Fortune Wins</a>, <a href="bonus/zula.html">Zula Casino</a> and <a href="bonus/sportzino.html">Sportzino</a>. Check that the site accepts players in your state before you sign up.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<h3>Why isn't Zula Casino showing my daily free Sweeps Coins?</h3>
<p>Check the Coin Store first. Zula Casino offers the daily reward once per day to eligible registered players, and its rules tie daily Sweeps Coins to a balance threshold. If the reward is still missing on a later visit, contact Zula Casino support.</p>
<h3>What time does Sportzino's daily offer reset?</h3>
<p>Sportzino says you can claim every 24 hours. Its public page doesn't name a fixed clock time for everyone, so follow the message in your Coin Store.</p>
<h3>Do all three sites reset at the same time?</h3>
<p>Their public pages don't say that they share one reset time. Save each claim separately in your notes if you're trying to work out a pattern.</p>
<h3>Can I get free Fortune Wins coins after my first week?</h3>
<p>Yes. Fortune Wins continues to offer daily login rewards and 7-day streak rewards to existing players.</p>
<h3>What if my coins never arrive?</h3>
<p>Contact the official support team with screenshots and the times you tried to collect. Offers can change, so the details in your account and the site's current rules are the final word.</p>
</div>
<p class="fine">18+ (21+ where required). No purchase necessary. Void where prohibited. Play for fun, not for rent money. Need help? Call or text 1-800-522-4700.</p>
</article>'''


def build():
    found = re.search(r'style\.css\?v=([\w.-]+)', (ROOT / 'casinos.html').read_text(encoding='utf-8'))
    version = found.group(1) if found else '20261230'
    found_app = re.search(r'app\.js\?v=([\w.-]+)', (ROOT / 'casinos.html').read_text(encoding='utf-8'))
    bonus_pages.APP_VERSION = found_app.group(1) if found_app else version
    url = f'{bonus_pages.SITE}/{PATH}'
    schema = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': f'{bonus_pages.SITE}/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Rookie School', 'item': f'{bonus_pages.SITE}/school.html'},
        {'@type': 'ListItem', 'position': 3, 'name': 'Missing daily free coins', 'item': url}]}
    page = bonus_pages.shell(TITLE, DESCRIPTION, '', version, BODY, schema)
    page = page.replace(f'<link rel="canonical" href="{bonus_pages.SITE}/bonus/">', f'<link rel="canonical" href="{url}">')
    page = page.replace(f'<meta property="og:url" content="{bonus_pages.SITE}/bonus/">', f'<meta property="og:url" content="{url}"><meta property="og:type" content="article">')
    page = page.replace('<body data-page="bonus">', '<body data-page="guide">')
    out = ROOT / PATH
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding='utf-8')
    return out


if __name__ == '__main__':
    print(build())
