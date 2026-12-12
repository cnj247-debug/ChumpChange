# Chump Change

Free sweepstakes casino bonus directory. Live at https://chumpchange.win

Pages: index.html (intro + sign-up), casinos.html, learn.html (Rookie School), profile.html, broke.html.


## Referral links
Referral links live on each casino in `data/casinos.json` (the `affiliate` field). The admin dashboard edits that file. A filled-in link replaces the casino's own URL everywhere and is tagged `rel="sponsored"`. A second invite goes in `extraInvites` on that same casino.

## Daily automation
GitHub Actions (`.github/workflows/daily-bonuses.yml`) runs every day at 1:00 AM US Central. That is 07:00 UTC during standard time and 06:00 UTC during daylight time. Both hours are scheduled, and the workflow runs only the one that matches the current offset. No repository secrets are required.

The job commits only when a generated file changed. If a step fails, that file is left as it was.

- Bonus changes are not committed here. `scripts/propose_bonuses.py` reads sweepsgrail.com and opens one pull request per day. Merge it to publish. Close it to skip. A blocked or empty scrape opens nothing.
- `data/daily.json` — the live daily bonus file. It changes only when that pull request is merged, or when you edit it in the dashboard.
- `data/excludes.json` — casinos that must stay off the site. The nightly check will not add them back.
- `data/deals.json` — deals you add by hand. The job removes a row once its `expires` date has passed (`YYYY-MM-DD` is still live on that day). It does not pull or invent deals. Shape: `{"casino","title","details","link","expires","added","source"}`.
- `data/casinos-meta.json` — `dateAdded` from the first git commit that contains each casino id. New this week reads this file, so `common.js` does not need a hand-kept date list.
- `data/link-health.json` — HTTP 404, HTTP 410, a missing DNS name, or a refused connection mutes that link. HTTP 403 and other bot-blocks stay clickable. A dead referral falls back to the casino's own URL when that URL still answers. One GitHub issue, "Broken links on chumpchange.win", is opened or updated when the dead set changes.
- `data/site.json` — the date behind the homepage "Updated today" line, and the GoatCounter site code (`goatcounter`). The nightly job keeps that code when it refreshes the date.
- `feed.xml` — RSS 2.0 at https://chumpchange.win/feed.xml, one item per Central-time day, for Mailchimp RSS-to-email. Item links point at https://chumpchange.win/.
- `sitemap.xml` and `robots.txt` — sitemap lastmod follows the same Central date. `robots.txt` is already present and is only created if it is missing.

## Live board

The homepage opens on the live board. It reads `data/casinos.json`, the same file as the rest of the site. Casinos marked closed, and casinos on the removed list, stay hidden. PLAY uses the `affiliate` invite link when one is filled in, and that link stays `rel="sponsored"`. A blank invite link uses the casino's own `url`. There is no build step.

### Add or edit a casino

Edit `data/casinos.json`, or use the admin dashboard under Casinos. One object per casino. Fields the board uses:

| Field | What to put |
| --- | --- |
| `n` | Casino name. |
| `id` | Short id, lowercase, no spaces, like `zula`. Do not change it later. The "got it today" checkmarks use it. |
| `url` | The casino's own site. |
| `affiliate` | Your invite link. Leave blank to use `url`. |
| `t` | Tier: `S`, `A`, `B`, `C`, or `D`. You set this. Visitors cannot. |
| `category` | `sweeps`, `sports`, `other`, or `rips`. Leave it off for sweeps. |
| `speed` | `Instant`, `Fast`, `Normal`, or `Slow`. Only `Instant` counts as instant redeem. |
| `w` and `sc` | Signup bonus words, and the free Sweeps Coin number. Use `0` for `sc` when the bonus is not Sweeps Coins. Do not invent a number. |
| `note` | Shown when the row is opened. |
| `logo` | Optional. A path like `assets/logos/zula.png`, or an `https://` image. Blank shows initials. |

Save the file. The board picks it up on refresh. Sort is tier, name, newest (the date in `data/casinos-meta.json`), or free Sweeps Coins on file. Filter is tier, category, and instant redeem. Search looks at the name, the bonus text, and the note.

Categories already filled in, only where the name, note, or URL on that row already said so:

- sports: Sportzino (the note says sports picks), ReBet, PickEm, Courtside
- other: Pulsz Bingo (bingo is in the name), Clubs (`clubs.poker`)
- rips: none yet

Change `category` if one of those is in the wrong tab.

### What stays on this device

The check-in streak is the `localStorage` key `cc_checkin`. `last` is the Central-time day. `streak` is the count. It is not a prize. Missing a day resets it. The older "got it today" checklist is still `cc_tracker`, and it is a separate streak.

Simple or detailed view, and the last sort, are saved on this device as `cc_board_ui`.

### What needs a server

Do not add fake names or point totals to stand in for these. The board will not show them.

- A shared streak leaderboard needs accounts, a display name, and the check-in day stored on a server.
- Redeem ratings other people can see need one vote per person per casino, then a published average.
- Referral points come from each casino's own affiliate report. This site cannot read that report.

Until a backend exists, the counts on the homepage are computed from `data/casinos.json`, and the only streak is the visitor's own check-in.
