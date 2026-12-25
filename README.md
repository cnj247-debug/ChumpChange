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

## Bonus pages
`scripts/bonus_pages.py` writes one page per casino in `bonus/`, plus an A to Z index. The nightly job rebuilds them from `data/casinos.json` and `data/daily.json`, so do not edit them by hand. A casino needs a signup or daily bonus on file to get a page.
