# Cassie, this is your site editor

You do not need to write code. You sign in with GitHub, fill in forms, and hit save. Saving updates the site. The chimp, the colors, and "Turning chump change into dollar bills" stay as they are.

## One-time setup

Do this once, on your phone or your laptop.

1. Open [app.pagescms.org](https://app.pagescms.org).
2. Sign in with the GitHub account that owns this repo (`cnj247-debug`).
3. Install the Pages CMS GitHub App when it asks. Pick **only** the ChumpChange repo. Do not give it every repo you have.
4. Open ChumpChange. You should see Casinos, Bonuses, and Site.

That is the only setup. It is free. There is no paid plan and no AI subscription.

Do not invite anyone under Collaborators, and do not add other people as writers on the GitHub repo. If you do, they can change the live site too. Right now only your GitHub login can save.

## Sign in later

Go to [app.pagescms.org](https://app.pagescms.org) and sign in with GitHub. Open ChumpChange. On your phone, use the menu to pick a section.

## Add a casino

1. Open **Casinos**.
2. Add one.
3. Fill in the name, a short id (lowercase, no spaces, like `zula`), the signup bonus, and the casino's own website.
4. Paste your invite link in **Your invite link**. Leave it blank if you don't have one. Buttons use that link and are marked sponsored. **Sponsored pin** puts that casino first among the invite links. 1 is the top spot. Leave it blank to keep the usual order.
5. Save.

The id is permanent. Don't rename it later or the "got it today" checkmarks break.

## Update a bonus

Open the casino and edit **Signup bonus** (the words on the row) and **Free Sweeps Coins number** (the number used for the totals). Use 0 if the bonus is not Sweeps Coins.

**Free spins** and **Extra coins** show when someone opens that casino's row. Leave them blank if you don't have them.

**RTP** and **Volatility** are the same. Type them only when you copied them from that casino's own page. If you don't have a number, leave them blank. The site will say RTP varies by game and point people to Rookie School. Do not guess.

Daily ratings are under **Bonuses → Daily bonuses**. **Daily free play** is the words on the row, like `1 SC + 10K GC`. Leave it blank for Unknown or an estimate. The row then says Daily bonus. **Day-1 Sweeps Coins** sorts the list. **Daily source link** is only for you. The nightly check will not wipe a filled-in amount with a blank or a High, Med, or Low rating.

## Deals

**Bonuses → Deals.** Add a title, the casino, and the date it ends (`YYYY-MM-DD`). It stays up through that day. The morning job deletes it the next day. You can leave the date blank if it doesn't expire.

## Keep a casino off the site

LuckyHands and Dogg House are already on **Site → Removed casinos**. The nightly check will not put them back.

To remove another one: add its id and name there, then delete it from **Casinos** and save both.

## The morning bonus pull request

Every morning the site looks at the public bonus table on sweepsgrail.com. It does not change the live site by itself.

If it finds a real change, you get one pull request called "Bonus check for ...".

- **Merge** it in the GitHub app to put the bonuses on the site.
- **Close** it to skip them.

Each line says where it came from. If a number could not be checked, it is not in the list. The job does not invent bonuses.

Broken-link checks, old deals, and the email feed still update on their own. You don't have to merge those.

## See your stats

This is free and does not use cookies.

1. Sign up at [goatcounter.com](https://www.goatcounter.com) and create a site with the code `chumpchange`.
2. Your dashboard is [chumpchange.goatcounter.com](https://chumpchange.goatcounter.com).
3. Page visits show up as normal paths, like `/` and `/casinos.html`.
4. Casino link clicks show up as paths that start with `click/`, like `click/zula-directory` or `click/modo-deal`.

If the name `chumpchange` is already taken, pick another code, then change **Site settings → GoatCounter site code** in the dashboard and save.

## If something breaks

- A save that looks wrong: on GitHub, open the repo, click the commit, and use "Revert" if you see that button. Or tell someone who can revert the last commit. The site goes back to the previous save.
- The dashboard won't open: sign out, sign in again, and check that the GitHub App is still installed on ChumpChange only.
- A bonus pull request looks fishy: close it. Nothing goes live.
- A link is dead: the site mutes it and opens a GitHub issue called "Broken links on chumpchange.win". Paste a new invite link on that casino and save.

The public site is still [chumpchange.win](https://chumpchange.win).
