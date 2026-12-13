/* Chump Change shared: data, chrome, effects, account */
(() => {
  /* Listings, invite links, ads, and the spotlight live in data/*.json.
     Edit them in the admin dashboard. See ADMIN-GUIDE.md. */
  const casinos = [];
  const AFFILIATES = {};
  const AFFILIATES_EXTRA = [];
  const CASINO_OF_THE_WEEK = {};
  const ADS = [];
  const CLOSED_TO_NEW = new Set();
  const VERIFIED_REDEEM = {};
  const listed = new Map();
  const EXCLUDED_IDS = new Set();
  const EXCLUDED_NAMES = new Set();
  const ORIGINAL_ADDED = '2026-11-29';
  let linkHealth = null;
  let siteInfo = null;

  function normName(s) {
    return String(s || '').toLowerCase().replace(/casino|social|sweeps|\.us|\.com|\.cc|[^a-z0-9]/g, '');
  }
  function blankText(v) {
    return v == null || String(v).trim() === '';
  }
  function applyContent(pack, spotlight, ads, excludes) {
    casinos.length = 0;
    Object.keys(AFFILIATES).forEach(k => delete AFFILIATES[k]);
    AFFILIATES_EXTRA.length = 0;
    Object.keys(CASINO_OF_THE_WEEK).forEach(k => delete CASINO_OF_THE_WEEK[k]);
    ADS.length = 0;
    CLOSED_TO_NEW.clear();
    Object.keys(VERIFIED_REDEEM).forEach(k => delete VERIFIED_REDEEM[k]);
    EXCLUDED_IDS.clear();
    EXCLUDED_NAMES.clear();
    const exRows = excludes && Array.isArray(excludes.casinos) ? excludes.casinos : [];
    exRows.forEach(row => {
      if (!row || typeof row !== 'object') return;
      if (row.id) {
        EXCLUDED_IDS.add(String(row.id));
        EXCLUDED_NAMES.add(normName(row.id));
      }
      if (row.name) EXCLUDED_NAMES.add(normName(row.name));
    });
    (Array.isArray(pack) ? pack : []).forEach(raw => {
      if (!raw || !raw.id) return;
      const c = Object.assign({}, raw);
      const aff = String(c.affiliate || '').trim();
      AFFILIATES[c.id] = aff;
      (Array.isArray(c.extraInvites) ? c.extraInvites : []).forEach(x => {
        if (x && String(x.url || '').trim()) AFFILIATES_EXTRA.push({ id: c.id, label: x.label || '', url: String(x.url).trim() });
      });
      if (c.closedToNew) CLOSED_TO_NEW.add(c.id);
      if (c.redeem && typeof c.redeem === 'object' && (c.redeem.cash || c.redeem.gift || c.redeem.speed)) VERIFIED_REDEEM[c.id] = c.redeem;
      if (blankText(c.spins)) delete c.spins;
      if (blankText(c.extra)) delete c.extra;
      if (blankText(c.rtp)) delete c.rtp;
      if (blankText(c.volatility)) delete c.volatility;
      casinos.push(c);
    });
    if (spotlight && typeof spotlight === 'object') Object.assign(CASINO_OF_THE_WEEK, spotlight);
    (Array.isArray(ads) ? ads : []).forEach(a => { if (a && a.id) ADS.push(a); });
    for (let i = casinos.length - 1; i >= 0; i--) {
      const c = casinos[i];
      if (CLOSED_TO_NEW.has(c.id) || EXCLUDED_IDS.has(c.id) || EXCLUDED_NAMES.has(normName(c.id)) || EXCLUDED_NAMES.has(normName(c.n))) casinos.splice(i, 1);
    }
    casinos.forEach(c => {
      c.officialUrl = c.url;
      const a = (AFFILIATES[c.id] || '').trim();
      if (a) c.url = a;
      c.aff = !!a;
      c.affDown = false;
      c.linkDown = false;
      c.dateAdded = ORIGINAL_ADDED;
      if (VERIFIED_REDEEM[c.id]) c.redeem = VERIFIED_REDEEM[c.id];
    });
    listed.clear();
    casinos.forEach((c, i) => listed.set(c.id, i));
    const weekId = String(CASINO_OF_THE_WEEK.id || '').trim();
    casinos.forEach(c => {
      if (weekId && c.id === weekId && Array.isArray(CASINO_OF_THE_WEEK.unavailable)) {
        c.unavailable = CASINO_OF_THE_WEEK.unavailable.map(s => String(s).trim()).filter(Boolean);
      }
    });
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  /* `listed` is the hand-written directory order. Featured placement and
     affiliate status do not move a casino up the ranking. Pages may sort again. */
  const affFirst = (cmp = () => 0) => (a, b) => cmp(a, b) || ((listed.get(a.id) ?? 0) - (listed.get(b.id) ?? 0));

  /* noopener + sponsored, then any extra tokens already on the link (nofollow, noreferrer). */
  const relTokens = extra => {
    const set = new Set(String(extra || '').split(/\s+/).filter(Boolean));
    set.add('noopener');
    set.add('sponsored');
    const rest = [...set].filter(t => t !== 'noopener' && t !== 'sponsored');
    return ['noopener', 'sponsored', ...rest].join(' ');
  };
  const rel = (c, extra) => relTokens(extra || (c && c.rel));
  function urlDead(url) {
    const links = linkHealth && linkHealth.links;
    if (!links || !url) return false;
    const row = links[url];
    return !!(row && row.status === 'dead');
  }
  function tagLink(href, opts = {}) {
    const className = opts.className || '';
    const dead = !!(opts.dead || urlDead(href));
    const style = opts.style ? ` style="${esc(opts.style)}"` : '';
    if (dead) return { open: `<span class="${className} is-down"${style} aria-disabled="true">`, close: '</span>' };
    return { open: `<a class="${className}" href="${esc(href)}" target="_blank" rel="${relTokens(opts.rel || 'noopener sponsored')}"${style}>`, close: '</a>' };
  }
  function launchHTML(c) {
    if (c.linkDown) return '<span class="go is-down" aria-disabled="true">Link down</span>';
    const label = offerKind(c) === 'purchase' ? 'See offer ↗' : 'Grab it ↗';
    return `<a class="go" href="${esc(c.url)}" target="_blank" rel="${rel(c)}">${label}</a>`;
  }
  const SPEED = { Instant: 0, Fast: 1, Normal: 2, Slow: 3 };
  const fmt = n => {
    const x = Math.round((Number(n) || 0) * 10) / 10;
    return Number.isInteger(x) ? String(x) : x.toFixed(1);
  };
  const sumSc = list => Math.round(list.reduce((s, c) => s + (offerKind(c) === 'free' ? (Number(c.sc) || 0) : 0), 0) * 10) / 10;
  /* A welcome is a purchase only when the on-file text says so. Do not treat a
     redeem minimum in a note ("$50") as a price. */
  function offerKind(c) {
    const w = String(c.w || '').trim();
    const note = String(c.note || '');
    const welcomePriced = /\$\s*\d/.test(w);
    const notePurchase = /purchase/i.test(note) && /\$\s*\d/.test(note) && !/no purchase/i.test(note);
    if (welcomePriced || notePurchase) return 'purchase';
    if (Number(c.sc) > 0) return 'free';
    if (w && !/^(see site|[-—])$/i.test(w)) return 'other';
    return 'unknown';
  }
  function offerAmount(c) {
    const kind = offerKind(c);
    if (kind === 'free') return `${fmt(c.sc)} SC`;
    if (kind === 'purchase' || kind === 'other') return String(c.w || '').trim();
    return '';
  }
  function offerLabel(c) {
    const kind = offerKind(c);
    if (kind === 'purchase') return 'Purchase offer';
    if (kind === 'free') return 'Free no-deposit';
    if (kind === 'other') return 'Signup bonus';
    return 'Not verified yet';
  }
  /* Never append the word "signup" here. Some welcomes already say "on signup". */
  function offerPhrase(c) {
    const kind = offerKind(c);
    const amt = offerAmount(c);
    if (kind === 'free') return `${amt} free no-deposit`;
    if (kind === 'purchase') return `${amt} (purchase offer)`;
    if (kind === 'other') return amt;
    return 'Signup bonus not verified yet';
  }
  const bonus = c => offerAmount(c);
  const shortName = n => n.replace(/ Casino$/, '');
  /* Home "top 3" and the casinos podium: the directory order (referral links first). */
  const featured = n => casinos.slice(0, n);
  /* Broke Mode starter stack: largest free no-deposit SC only. Purchase offers and non-SC welcomes are not converted or included. */
  const topDrops = (n = 4) => [...casinos].filter(c => offerKind(c) === 'free').sort((a, b) => b.sc - a.sc || (listed.get(a.id) - listed.get(b.id))).slice(0, n);
  function figures() {
    const drops = topDrops(4);
    return {
      count: casinos.length,
      total: sumSc(casinos),
      top4: sumSc(drops),
      top4List: drops,
      max: casinos.reduce((m, c) => Math.max(m, Number(c.sc) || 0), 0),
      tierSA: casinos.filter(c => c.t === 'S' || c.t === 'A').length,
      fast: casinos.filter(c => c.speed === 'Instant' || c.speed === 'Fast').length,
    };
  }
  function statNumber(key) {
    const f = figures();
    if (key === 'total') return f.total;
    if (key === 'n') return f.count;
    if (key === 'top4') return f.top4;
    if (key === 'max') return f.max;
    if (key === 'tierSA') return f.tierSA;
    if (key === 'fast') return f.fast;
    if (key === 'drops') return casinos.filter(c => c.daily === 'High' || c.daily === 'Med' || c.daily === 'Low').length;
    if (key === 'streak') return (tracker().streak || 0);
    if (key === 'scplus') return casinos.filter(paysOneSc).length;
    const n = parseFloat(key);
    return Number.isFinite(n) ? n : 0;
  }

  /* States where sweepstakes casinos are banned or restricted (verify regularly). */
  const RESTRICTED = ['CA', 'NY', 'CT', 'MT', 'NJ', 'NV', 'WA', 'ID', 'MI'];
  const WATCH = ['LA', 'WV', 'TN', 'MD', 'AZ', 'MN', 'KY', 'MS', 'DE', 'RI', 'VT', 'PA'];
  const STATES = 'AL,AK,AZ,AR,CA,CO,CT,DE,DC,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NH,NJ,NM,NY,NC,ND,OH,OK,OR,PA,RI,SC,SD,TN,TX,UT,VT,VA,WA,WV,WI,WY'.split(',');
  /* Public contact address. Signup itself goes to Brevo. */
  let CONTACT_EMAIL = 'cassie@chumpchange.win';
  const listAnd = arr => arr.length < 2 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;

  /* ---------- storage ---------- */
  const mem = {};
  const store = window.CC_STORE || {
    get(k, d) { return k in mem ? JSON.parse(mem[k]) : d; },
    set(k, v) { mem[k] = JSON.stringify(v); },
    del(k) { delete mem[k]; },
  };
  const user = () => store.get('cc_user', null);

  /* Dates are America/Chicago calendar days. UTC midnight is still the previous
     evening in Central, so getFullYear/getDate and date-only UTC parsing are wrong. */
  const TZ = 'America/Chicago';
  function dayISO(d = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  function prevDayISO(iso) {
    const [y, m, d] = String(iso).split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d, 18, 0, 0));
    utc.setUTCDate(utc.getUTCDate() - 1);
    return dayISO(utc);
  }
  function formatISO(iso, opts = { month: 'short', day: 'numeric' }) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d, 18, 0, 0));
    return new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...opts }).format(utc);
  }
  function chicagoLabel(opts = { weekday: 'long', month: 'short', day: 'numeric' }) {
    return new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...opts }).format(new Date());
  }

  /* ---------- claimed today (Central midnight reset, shared with Broke Mode) ---------- */
  function tracker() {
    const today = dayISO();
    let st = store.get('cc_tracker', null);
    if (!st || typeof st !== 'object') st = { day: today, done: [], streak: 0, last: null };
    if (!Array.isArray(st.done)) st.done = [];
    if (st.day !== today) {
      const y = prevDayISO(today);
      if (st.last !== y && st.last !== today) st.streak = 0;
      st = { ...st, day: today, done: [] };
      store.set('cc_tracker', st);
    }
    return st;
  }
  function isClaimed(id) { return tracker().done.includes(id); }
  function setClaimed(id, on) {
    const st = tracker();
    const has = st.done.includes(id);
    if (on && !has) st.done = [...st.done, id];
    if (!on && has) st.done = st.done.filter(x => x !== id);
    const today = dayISO();
    if (on && st.last !== today) { st.streak = (st.streak || 0) + 1; st.last = today; }
    store.set('cc_tracker', st);
    paintClaims();
    return st;
  }
  function resetToday() {
    const st = tracker();
    st.done = [];
    store.set('cc_tracker', st);
    paintClaims();
    return st;
  }
  /* Homepage check-in. Separate from the "got it today" checklist above.
     Stays in localStorage on this device. Not a prize and not shared. */
  function checkinState() {
    const today = dayISO();
    const yesterday = prevDayISO(today);
    let st = store.get('cc_checkin', null);
    if (!st || typeof st !== 'object') st = { last: null, streak: 0 };
    const last = typeof st.last === 'string' ? st.last : null;
    let streak = Number(st.streak);
    if (!Number.isFinite(streak) || streak < 0) streak = 0;
    if (last !== today && last !== yesterday) streak = 0;
    return { last, streak, today, claimed: last === today };
  }
  function claimCheckin() {
    const cur = checkinState();
    if (cur.claimed) return Object.assign({ fresh: false }, cur);
    const streak = cur.last === prevDayISO(cur.today) ? cur.streak + 1 : 1;
    const next = { last: cur.today, streak };
    store.set('cc_checkin', next);
    return { last: next.last, streak, today: cur.today, claimed: true, fresh: true };
  }
  function claimStats() {
    const st = tracker();
    const done = new Set(st.done);
    const claimedSc = sumSc(casinos.filter(c => done.has(c.id)));
    const total = sumSc(casinos);
    const left = Math.round((total - claimedSc) * 10) / 10;
    return { n: st.done.length, all: casinos.length, claimedSc, total, left, st };
  }
  function redeemLine(c) {
    const r = c.redeem;
    if (!r) return '';
    const bits = [r.cash, r.gift, r.speed].filter(Boolean);
    if (!bits.length) return '';
    return `<p class="redeem-v">Redeem: ${bits.join(' · ')}</p>`;
  }

  /* Second invite code for a casino, from AFFILIATES_EXTRA. */
  function extraInviteHTML(c) {
    return AFFILIATES_EXTRA.filter(x => x.id === c.id && (x.url || '').trim()).map(x => {
      const t = tagLink(x.url.trim(), { className: 'invite-2' });
      return `${t.open}🤝 ${esc(x.label || c.n + ' invite #2')} ↗${t.close}`;
    }).join('');
  }

  /* ---------- card ---------- */
  const hue = c => (casinos.indexOf(c) * 47 + 280) % 360;
  const mono = n => { const w = n.replace(/\.us|Casino|Slots/g, '').trim().split(/\s+/); return w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : w[0][0].toUpperCase() + w[0][1].toLowerCase(); };
  /* Chump Score uses only fields already on the casino record. Affiliate status
     is not an input. Non-SC welcomes are not converted into Sweeps Coins. */
  const TIER_PTS = { S: 25, A: 16, B: 8, C: 4, D: 2 };
  const DAILY_PTS = { High: 20, Med: 12, Low: 6, None: 0 };
  const SPEED_PTS = { Instant: 15, Fast: 10, Normal: 6, Slow: 2 };
  const PROMO_PTS = { High: 10, Med: 6, Low: 3 };
  function maxFreeSc() {
    return casinos.reduce((m, c) => offerKind(c) === 'free' ? Math.max(m, Number(c.sc) || 0) : m, 0);
  }
  function scoreParts(c) {
    const tierPts = TIER_PTS[c.t] || 0;
    const dailyPts = DAILY_PTS[c.daily] || 0;
    const max = maxFreeSc();
    const signupPts = offerKind(c) === 'free' && max > 0 ? Math.round(20 * (Number(c.sc) || 0) / max) : 0;
    const speedPts = SPEED_PTS[c.speed] || 0;
    const promoPts = PROMO_PTS[c.promo] || 0;
    const verifiedPts = c.redeem ? 10 : 0;
    const slowPts = typeof c.slow === 'number' && !Number.isNaN(c.slow) ? -Math.min(10, Math.round(c.slow / 5)) : 0;
    const total = Math.max(0, Math.min(100, tierPts + dailyPts + signupPts + speedPts + promoPts + verifiedPts + slowPts));
    return { tierPts, dailyPts, signupPts, speedPts, promoPts, verifiedPts, slowPts, total };
  }
  function byScore(a, b) {
    return scoreParts(b).total - scoreParts(a).total || (listed.get(a.id) - listed.get(b.id));
  }
  function tierCopy() {
    const s = casinos.filter(c => c.t === 'S');
    if (!s.length) return 'No Tier S today. Tier A is the move.';
    if (s.length === 1) return `${s[0].n} is the only Tier S. Start there.`;
    return `Tier S: ${listAnd(s.map(c => c.n))}. Start there.`;
  }
  const missing = v => v == null || String(v).trim() === '' || v === '-' || v === '—';
  function field(label, value) {
    const text = missing(value) ? '' : String(value);
    return `<div><dt>${label}</dt><dd>${text ? esc(text) : '<span class="unverified">Not verified yet</span>'}</dd></div>`;
  }
  function redeemMinText(c) {
    const bits = [];
    if (!missing(c.cash)) bits.push(`Cash ${c.cash}`);
    if (!missing(c.gift)) bits.push(`Gift card ${c.gift}`);
    if (!missing(c.crypto)) bits.push(`Crypto ${c.crypto}`);
    return bits.join(' · ');
  }
  function cashoutText(c) {
    const r = c.redeem;
    if (!r) return '';
    return [r.cash, r.gift, r.speed].filter(Boolean).join(' · ');
  }
  function dailyText(c) {
    if (missing(c.daily)) return '';
    if (c.daily === 'None') return 'No daily';
    return `${c.daily} daily`;
  }
  function presentField(label, value) {
    if (missing(value)) return '';
    return `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`;
  }
  function stateText(c) {
    if (Array.isArray(c.unavailable) && c.unavailable.length) {
      return `Unavailable in ${c.unavailable.join(', ')}. Full state list not verified yet.`;
    }
    return '';
  }
  function affText(c) {
    if (c.aff) return 'Chump invite link (sponsored)';
    if (c.affDown) return 'Invite link down · official site shown';
    return 'No affiliate link on file';
  }
  /* Daily login words only. Signup text in daily.json (`w` / `sc`) is not this. */
  function dailyPlayLabel(c) {
    const text = String(c.dailyAmount || '').trim();
    if (!text || text === '-' || text === '—' || /^(high|med|medium|low|none)$/i.test(text)) return 'Daily bonus';
    if (/^unknown$/i.test(text) || /\(est\.?\)/i.test(text)) return 'Daily bonus';
    return text;
  }
  function paysOneSc(c) {
    const n = Number(c.dailySc);
    return Number.isFinite(n) && n >= 1 && /\bSC\b/i.test(dailyPlayLabel(c));
  }
  function applyDailyRow(c, d) {
    if (!c || !d) return;
    if (d.daily) c.daily = d.daily;
    const amt = [d.dailyAmt, d.dailyAmount, d.dailyPlay, d.login].map(v => String(v || '').trim()).find(v => v && v !== '-' && v !== '—');
    if (amt && !/^(high|med|medium|low|none)$/i.test(amt) && !/^unknown$/i.test(amt) && !/\(est\.?\)/i.test(amt)) c.dailyAmount = amt;
    const sc = Number(d.dailySc);
    if (d.dailySc != null && d.dailySc !== '' && Number.isFinite(sc)) c.dailySc = sc;
  }
  function signupNote(c) {
    const phrase = offerPhrase(c);
    if (!phrase || /not verified/i.test(phrase)) return '';
    return `Signup: ${phrase}`;
  }
  function pinValue(c) {
    const n = Number(c && c.pin);
    return Number.isFinite(n) && n > 0 ? n : Infinity;
  }
  /* Stable: a pin of 1 sits first. Blank pins keep the order they already had. */
  function sortByPin(list, casinoOf) {
    return list
      .map((item, i) => ({ item, i }))
      .sort((a, b) => pinValue(casinoOf(a.item)) - pinValue(casinoOf(b.item)) || a.i - b.i)
      .map(x => x.item);
  }
  function floatSponsored(list) {
    const top = [], rest = [];
    list.forEach(c => ((c.aff && !c.linkDown) ? top : rest).push(c));
    return [...top, ...rest];
  }
  /* One shared row: logo, name, daily amount, Grab it. The row folds one signup line. */
  function casinoRow(c, group) {
    const panelId = `srow-${group}-${c.id}`;
    const note = signupNote(c);
    const go = tagLink(c.url, { className: 'srow-go', dead: c.linkDown });
    const grab = c.linkDown ? '<span class="srow-go is-down">Down</span>' : `${go.open}Grab it${go.close}`;
    const rich = paysOneSc(c);
    return `<li class="srow${c.linkDown ? ' is-down' : ''}${rich ? ' is-rich' : ''}" data-id="${esc(c.id)}">
      <div class="srow-line">
        <button type="button" class="srow-main" aria-expanded="false" aria-controls="${panelId}">
          <span class="srow-logo" style="--h:${hue(c)}" aria-hidden="true">${esc(mono(c.n))}</span>
          <span class="srow-name">
            <span class="srow-idline"><span class="srow-label">${esc(c.n)}</span>${c.isNew ? '<em class="srow-new">New</em>' : ''}</span>
            <span class="srow-amt">${esc(dailyPlayLabel(c))}</span>
          </span>
        </button>
        ${grab}
      </div>
      <div class="srow-more" id="${panelId}" hidden>
        ${note ? `<p class="srow-note">${esc(note)}</p>` : ''}
        <label class="claim"><input type="checkbox" data-claim="${esc(c.id)}" ${isClaimed(c.id) ? 'checked' : ''}><span>Got it today</span></label>
      </div>
    </li>`;
  }
  function splitCasinoOrder(list) {
    const sponsored = [];
    const rest = [];
    (list || []).forEach(c => ((inAffiliateGroup(c) && !c.linkDown) ? sponsored : rest).push(c));
    rest.sort((a, b) => {
      const av = Number(a.dailySc), bv = Number(b.dailySc);
      const aOk = Number.isFinite(av), bOk = Number.isFinite(bv);
      if (aOk && bOk && av !== bv) return bv - av;
      if (aOk !== bOk) return aOk ? -1 : 1;
      return 0;
    });
    return { sponsored: sortByPin(sponsored, c => c), rest };
  }
  function hasReferral(c) {
    return !!String((c && c.affiliate) || '').trim();
  }
  function inAffiliateGroup(c) {
    return !!(c && (c.isAffiliate === true || hasReferral(c)));
  }
  function welcomeScText(c) {
    if (Number(c.sc) > 0) return fmt(c.sc);
    const match = String(c.w || '').match(/([\d][\d,]*(?:\.\d+)?)\s*SC\b/i);
    return match ? match[1] : '';
  }
  function welcomeGcText(c) {
    const blob = `${c.extra || ''} ${c.w || ''}`;
    const match = blob.match(/([\d][\d,]*(?:\.\d+)?\s*[kKmM]?)\s*(?:GC|Gold Coins)\b/i);
    return match ? match[1].replace(/\s+/g, '') : '';
  }
  function dashCell(value) {
    const text = String(value == null ? '' : value).trim();
    if (!text || text === '-' || text === '—' || /^see site$/i.test(text)) return '<span class="dim">—</span>';
    return esc(text);
  }
  function casinoCards(list) {
    const { sponsored, rest } = splitCasinoOrder(list);
    return [...sponsored, ...rest].map(slimRow).join('');
  }
  function slimRow(c) {
    const go = tagLink(c.url, { className: 'cc-go slim-go', dead: c.linkDown });
    const visit = c.linkDown ? '<span class="slim-go is-down">Down</span>' : `${go.open}Visit${go.close}`;
    return `<li class="slim">
      <span class="slim-who">
        <span class="srow-logo" style="--h:${hue(c)}" aria-hidden="true">${esc(mono(c.n))}</span>
        <span class="slim-name">${esc(c.n)}</span>
        ${hasReferral(c) ? '<span class="cc-spon">Sponsored</span>' : ''}
      </span>
      <span class="slim-stats">
        <span><b>RTP</b> ${dashCell(c.rtp)}</span>
        <span><b>Vol</b> ${dashCell(c.volatility)}</span>
        <span><b>SC</b> ${dashCell(welcomeScText(c))}</span>
        <span><b>GC</b> ${dashCell(welcomeGcText(c))}</span>
      </span>
      ${visit}
    </li>`;
  }
  function feedRow(c) {
    const go = tagLink(c.url, { className: 'cc-launch', dead: c.linkDown });
    const launch = c.linkDown ? '<span class="cc-launch is-down">Down</span>' : `${go.open}Launch${go.close}`;
    const claimed = isClaimed(c.id);
    return `<li class="frow">
      <img src="assets/chimp-head.jpg" alt="" width="48" height="48">
      <div class="fmeta"><b>${esc(c.n)}</b><small>${esc(dailyPlayLabel(c))}</small>${c.aff ? '<em>Sponsored</em>' : ''}</div>
      ${launch}
      <button type="button" class="fclaim" data-feed-claim="${esc(c.id)}" ${claimed ? 'disabled' : ''}>${claimed ? 'Got it' : 'Claim'}</button>
    </li>`;
  }
  function recentRow(c) {
    const go = tagLink(c.url, { className: 'cc-launch', dead: c.linkDown });
    const launch = c.linkDown ? '<span class="cc-launch is-down">Down</span>' : `${go.open}Launch${go.close}`;
    return `<li class="frow">
      <img src="assets/chimp-head.jpg" alt="" width="48" height="48">
      <div class="fmeta"><b>${esc(c.n)}</b><small>${esc(dailyPlayLabel(c))}</small></div>
      ${launch}
    </li>`;
  }
  function paintRecent() {
    const root = document.getElementById('recent');
    if (!root) return;
    const ids = store.get('cc_recent', []);
    const played = (Array.isArray(ids) ? ids : []).map(id => casinos.find(c => c.id === id)).filter(Boolean);
    const head = document.getElementById('recentHead');
    let list = played;
    if (!list.length) {
      list = splitCasinoOrder(casinos).sponsored.slice(0, 4);
      if (head) head.textContent = 'Sponsored picks';
    } else if (head) head.textContent = 'Recently played';
    root.innerHTML = list.length ? list.map(recentRow).join('') : '';
    dressRoot(root);
  }
  function paintFeed() {
    const root = document.getElementById('feedList');
    if (!root) return;
    const { sponsored, rest } = splitCasinoOrder(casinos);
    root.innerHTML = [...sponsored, ...rest].map(feedRow).join('');
    dressRoot(root);
  }
  function rememberRecent(c) {
    if (!c) return;
    const prev = store.get('cc_recent', []);
    const next = [c.id, ...((Array.isArray(prev) ? prev : []).filter(id => id !== c.id))].slice(0, 8);
    store.set('cc_recent', next);
    paintRecent();
  }
  function casinoList(list, group) {
    const rows = list || [];
    if (!rows.length) return '';
    const ordered = splitCasinoOrder(rows);
    const pinnedSponsored = ordered.sponsored;
    const rest = ordered.rest;
    const ol = items => `<ol class="srows">${items.map(c => casinoRow(c, group || 'list')).join('')}</ol>`;
    let html = '';
    if (pinnedSponsored.length) html += `<p class="srow-group">Sponsored picks</p>${ol(pinnedSponsored)}`;
    if (rest.length) html += ol(rest);
    return html;
  }
  function bindAccordions() {
    document.addEventListener('click', e => {
      const btn = e.target.closest && e.target.closest('.srow-main');
      if (!btn) return;
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      const willOpen = btn.getAttribute('aria-expanded') !== 'true';
      document.querySelectorAll('.srow-main[aria-expanded="true"]').forEach(other => {
        other.setAttribute('aria-expanded', 'false');
        const otherPanel = document.getElementById(other.getAttribute('aria-controls'));
        if (otherPanel) otherPanel.hidden = true;
      });
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (panel) panel.hidden = !willOpen;
    });
  }

  /* ---------- reveal ---------- */
  /* Content stays visible without waiting on scroll. `.in` only kicks off the extra flourishes. */
  function reveal() {
    $$('.card:not(.in), .rv:not(.in)').forEach(el => el.classList.add('in'));
    $$('.flip:not(.on)').forEach(el => el.classList.add('on'));
  }

  /* ---------- stats ---------- */
  /* Count up to the real number. Reduced motion jumps straight to the final value. */
  function countUp(el, to) {
    if (!el) return;
    const target = Number(to == null ? figures().total : to);
    if (!Number.isFinite(target)) return;
    if (el.dataset.counted === String(target)) return;
    el.dataset.counted = String(target);
    if (reduce) { el.textContent = fmt(target); return; }
    const start = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - start) / 700);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(target * eased);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = fmt(target);
    };
    requestAnimationFrame(tick);
  }
  function countOnView() {
    $$('[data-count]').forEach(el => countUp(el, statNumber(el.dataset.count)));
  }
  function heroCasinoLine(n) {
    return n >= 61 ? 'Over 60 casinos' : `${n} casinos`;
  }
  function paintFigures() {
    const f = figures();
    $$('[data-hero-count]').forEach(el => { el.textContent = heroCasinoLine(f.count); });
    $$('[data-n]').forEach(el => countUp(el, f.count));
    $$('[data-total]').forEach(el => { el.textContent = fmt(f.total); });
    $$('[data-count]').forEach(el => countUp(el, statNumber(el.dataset.count)));
    $$('[data-restricted]').forEach(el => { el.textContent = listAnd(RESTRICTED); });
    $$('[data-watch]').forEach(el => { el.textContent = listAnd(WATCH); });
    $$('[data-email]').forEach(el => {
      el.textContent = CONTACT_EMAIL;
      if (el.tagName === 'A') el.href = `mailto:${CONTACT_EMAIL}`;
    });
    const topFree = [...casinos].filter(c => offerKind(c) === 'free').sort((a, b) => b.sc - a.sc).slice(0, 2);
    const b1 = $('#badge1'), b2 = $('#badge2'), b3 = $('#badge3');
    if (b1 && topFree[0] && bonus(topFree[0])) b1.innerHTML = `${esc(bonus(topFree[0]))}<small>${esc(shortName(topFree[0].n))}</small>`;
    else if (b1) b1.hidden = true;
    if (b2 && topFree[1] && bonus(topFree[1])) b2.innerHTML = `${esc(bonus(topFree[1]))}<small>${esc(shortName(topFree[1].n))}</small>`;
    else if (b2) b2.hidden = true;
    const tierS = casinos.filter(c => c.t === 'S');
    if (b3) b3.textContent = tierS.length ? `Tier S · ${tierS.length}` : 'No Tier S';
    $$('[data-tier-copy]').forEach(el => { el.textContent = tierCopy(); });
  }

  function paintTicker() {
    const el = document.getElementById('ticker');
    if (!el) return;
    const bits = casinos.filter(c => offerKind(c) !== 'unknown').slice(0, 8).map(c => {
      const kind = offerKind(c);
      const tag = kind === 'free' ? 'free no-deposit' : kind === 'purchase' ? 'purchase offer' : 'signup bonus';
      return `<span>${esc(c.n)} <b>${esc(bonus(c))}</b> ${tag}</span>`;
    }).join('');
    el.innerHTML = bits + bits;
  }
  /* ---------- shared chrome ---------- */
  const TAB_KEYS = ['sweeps', 'sports', 'other', 'rips', 'freebies', 'menu'];
  function currentTabKey() {
    const page = document.body.dataset.page;
    if (page === 'drops') return 'freebies';
    if (page === 'home') {
      const cat = new URLSearchParams(location.search).get('cat');
      if (cat === 'sports' || cat === 'other' || cat === 'rips' || cat === 'sweeps') return cat;
      return 'sweeps';
    }
    return 'menu';
  }
  function syncTabs(key) {
    const nav = document.querySelector('nav.tabs');
    if (!nav) return;
    const name = TAB_KEYS.includes(key) ? key : currentTabKey();
    const idx = Math.max(0, TAB_KEYS.indexOf(name));
    nav.querySelectorAll('[data-tab]').forEach(el => {
      const on = el.dataset.tab === name;
      el.classList.toggle('active', on);
      if (el.tagName === 'A') {
        if (on) el.setAttribute('aria-current', 'page');
        else el.removeAttribute('aria-current');
      }
    });
    const ind = nav.querySelector('.tab-ind');
    if (ind) ind.style.transform = `translateX(${idx * 100}%)`;
  }
  function tabIcon(kind) {
    const paths = {
      sweeps: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8.2v7.6M9.2 12h5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      sports: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4.6v14.8M4.6 12h14.8M7 7.2l10 9.6M17 7.2 7 16.8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
      other: '<rect x="6.5" y="4" width="11" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m12 9.1 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="currentColor"/>',
      rips: '<path d="M8 9h11v8H8z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 7h11v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10.2 13h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      freebies: '<rect x="4" y="11" width="16" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 11h16M12 11v8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M12 11c-1.8 0-3.4-1.6-2.6-3.1C10.1 6.7 12 7 12 9.1 12 7 13.9 6.7 14.6 7.9 15.4 9.4 13.8 11 12 11z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
      menu: '<g fill="currentColor"><circle cx="7" cy="7" r="1.45"/><circle cx="12" cy="7" r="1.45"/><circle cx="17" cy="7" r="1.45"/><circle cx="7" cy="12" r="1.45"/><circle cx="12" cy="12" r="1.45"/><circle cx="17" cy="12" r="1.45"/><circle cx="7" cy="17" r="1.45"/><circle cx="12" cy="17" r="1.45"/><circle cx="17" cy="17" r="1.45"/></g>',
    };
    return `<svg class="ti" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">${paths[kind] || ''}</svg>`;
  }
  function chrome() {
    const page = document.body.dataset.page;
    const nav = [
      ['home', 'index.html', 'Home'],
      ['learn', 'learn.html', 'Rookie School'],
      ['casinos', 'casinos.html', 'Casinos'],
      ['broke', 'broke.html', 'Broke Mode'],
      ['partner', 'partner.html', 'Partner With Us'],
      ['feed', 'feed.html', 'Feed'],
      ['profile', 'profile.html', 'Profile'],
      ['drops', 'drops.html', 'Daily Free Drops'],
      ['scores', 'scores.html', 'Chump Scores'],
      ['alerts', page === 'home' ? '#join' : 'index.html#join', 'Bonus Alerts'],
    ];
    document.body.insertAdjacentHTML('afterbegin', `
      <canvas id="rain" aria-hidden="true"></canvas>
      <div class="glow g1" aria-hidden="true"></div><div class="glow g2" aria-hidden="true"></div>
      <header class="site-head">
        <a class="cb-home" href="index.html" aria-label="Chump Change home">
          <span class="cb-chimp"><img src="assets/${page === 'broke' ? 'chimp-head-broke.jpg' : 'chimp-head.jpg'}" alt="" width="240" height="240"></span>
          <span class="cb-brand"><span class="cb-word"><span class="w1">Chump</span><span class="w2">Change</span></span><span class="cb-tag">Turning chump change into dollar bills</span></span>
        </a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-menu">Menu</button>
        <nav class="site-menu" id="site-menu" aria-label="Main">
          ${nav.map(([k, href, label]) => `<a href="${href}" class="${k === page ? 'active' : ''}" ${k === page ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
        </nav>
      </header>
      <div class="ticker" aria-label="Bonus types on file"><div class="ticker-track" id="ticker"></div></div>`);
    paintTicker();
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('site-menu');
    if (toggle && menu) {
      toggle.addEventListener('click', () => {
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.textContent = open ? 'Close' : 'Menu';
        document.querySelector('nav.tabs [data-tab="menu"]')?.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = 'Menu';
        document.querySelector('nav.tabs [data-tab="menu"]')?.setAttribute('aria-expanded', 'false');
      }));
    }
    document.body.insertAdjacentHTML('beforeend', `
      <nav class="tabs" style="--n:6" aria-label="Sections">
        ${(() => {
          const tabKey = currentTabKey();
          const tabIdx = Math.max(0, TAB_KEYS.indexOf(tabKey));
          const tabItems = [['sweeps', 'index.html?cat=sweeps', 'Sweeps'], ['sports', 'index.html?cat=sports', 'Sports'], ['other', 'index.html?cat=other', 'Other'], ['rips', 'index.html?cat=rips', 'Rips'], ['freebies', 'drops.html', 'Freebies']];
          return `<span class="tab-ind" style="transform:translateX(${tabIdx * 100}%)" aria-hidden="true"></span>${tabItems.map(([k, href, label]) => `<a href="${href}" data-tab="${k}" class="${k === tabKey ? 'active' : ''}" ${k === tabKey ? 'aria-current="page"' : ''}>${tabIcon(k)}<span>${label}</span></a>`).join('')}<button type="button" data-tab="menu" class="${tabKey === 'menu' ? 'active' : ''}" aria-expanded="false" aria-haspopup="true" aria-controls="site-menu">${tabIcon('menu')}<span>Menu</span></button>`;
        })()}
      </nav>
      <footer class="fine-print">
        <div class="wrap">
          <div class="fp-top">
            <div class="fp-brand"><span class="w1">Chump</span><span class="w2">Change</span><p>Turning chump change into dollar bills.</p></div>
            <nav class="fp-links" aria-label="Footer">
              <a href="index.html">Home</a><a href="learn.html">Rookie School</a><a href="casinos.html">Casinos</a><a href="broke.html">Broke Mode</a><a href="partner.html">Partner With Us</a><a href="feed.html">Feed</a><a href="profile.html">Profile</a><a href="drops.html">Daily Free Drops</a><a href="scores.html">Chump Scores</a><a href="${page === 'home' ? '#join' : 'index.html#join'}">Bonus Alerts</a><a href="privacy.html">Privacy</a>
            </nav>
            <div class="fp-badges"><span>18+ / 21+</span><span>No purchase necessary</span><span>Play responsibly</span></div>
          </div>
          <div class="fp-cols">
            <section><h4>About Chump Change</h4><p>Chump Change is an independent directory of free social sweepstakes casino offers. We are not a casino, we do not offer gambling, and we never handle your money or coins. Play for fun with free virtual coins.</p></section>
            <section><h4>No purchase necessary</h4><p>Sweepstakes casinos offer a free way to enter, including mail-in requests. Some welcome packs on this directory are purchases. Those are labeled Purchase offer, never free. A purchase will not increase your chances of winning. Void where prohibited.</p></section>
            <section><h4>Affiliate disclosure</h4><p>Many of the casino links on this site are affiliate/referral links (they're marked as sponsored, and cards with one say &ldquo;Chump invite link&rdquo;). If you sign up through them, we may earn a commission or referral reward from the casino at no cost to you. This never changes the bonus you get. Affiliate status does not change the Chump Score. The score is the formula on the Chump Scores page, using only fields already on file.</p></section>
            <section><h4>Eligibility &amp; locations</h4><p>You must be 18+ (21+ where required) and located in an eligible state. Sweepstakes casinos are banned or restricted in several states, including ${listAnd(RESTRICTED)}, and rules change often. Always check each casino's terms and sweepstakes rules before registering.</p></section>
            <section><h4>Offers &amp; accuracy</h4><p>Bonus amounts, ratings and tiers are for information only and can change at any time without notice. The casino's own terms always apply. Sweeps Coin redemptions require identity verification and minimums set by each casino. Gold Coins have no cash value.</p></section>
            <section><h4>Play responsibly</h4><p>Sweepstakes games are entertainment, not a way to make money. Set limits, never spend money you need, and never chase losses. If gambling stops being fun, call or text <b>1-800-GAMBLER</b> or visit ncpgambling.org for free, confidential help.</p></section>
          </div>
          <div class="tg-promo tg-foot">
          <a class="tg-btn" href="https://t.me/chumpchange_win" target="_blank" rel="noopener">
            <span class="tg-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" focusable="false"><path fill="#fff" d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg></span>
            <span class="tg-txt"><b>Join our Telegram</b><small>Free coins drop daily on Telegram 💸</small></span>
          </a>
          </div>
          <div class="sound-dock" id="soundDock"><span class="sound-label">Sound</span></div>
          <p class="fp-updated" id="fpUpdated"></p>
          <p class="fp-contact">Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> · Cassie Holifield · Telegram <a href="https://t.me/ChumpChangeWin" target="_blank" rel="noopener">@ChumpChangeWin</a></p>
          <p class="fp-legal">© <span id="yr"></span> Chump Change · chumpchange.win · All casino names and trademarks belong to their respective owners and are used for identification only. Chump Change is not affiliated with or endorsed by any casino listed unless stated.</p>
        </div>
      </footer>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
      <canvas id="fx" aria-hidden="true"></canvas>`);
    const tabMenu = document.querySelector('nav.tabs [data-tab="menu"]');
    if (tabMenu) {
      tabMenu.addEventListener('click', () => {
        if (toggle && getComputedStyle(toggle).display !== 'none') toggle.click();
        else {
          document.querySelector('.site-head')?.scrollIntoView({ block: 'start' });
          document.getElementById('site-menu')?.querySelector('a')?.focus();
        }
      });
    }
    document.dispatchEvent(new Event('cc-chrome'));

    const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();
    // logo letters
    $$('[data-letters]').forEach((el, w) => {
      const txt = el.textContent; el.textContent = '';
      [...txt].forEach((ch, i) => {
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch;
        s.style.animationDelay = (parseInt(el.dataset.letters || 0, 10) + i) * 55 + 'ms';
        el.appendChild(s);
      });
    });
    setTimeout(() => $$('.logo').forEach(l => l.classList.add('lit')), 1400);

    // personalize
    const u = user();
    const welcome = document.getElementById('welcomeLine');
    if (welcome) {
      if (u && u.name) {
        welcome.textContent = `Welcome back ${u.name}`;
        welcome.href = 'profile.html';
      } else {
        welcome.textContent = 'Welcome, chump';
        welcome.href = '#join';
      }
    }
    const nextUp = { home: ['learn.html', 'Rookie School'], learn: ['casinos.html', 'Casinos'], casinos: ['broke.html', 'Broke Mode'], broke: ['partner.html', 'Partner With Us'], partner: ['index.html', 'Home'] }[page];
    const wrap = document.querySelector('.wrap');
    if (nextUp && wrap && !document.querySelector('.next-up')) {
      wrap.insertAdjacentHTML('beforeend', `<a class="menu-btn menu-orange next-up" href="${nextUp[0]}">Next up: ${nextUp[1]} →</a>`);
    }
    $$('[data-username]').forEach(el => { el.textContent = u ? u.name : (el.dataset.username || 'chump'); });
    $$('[data-if-user]').forEach(el => { el.hidden = !u; });
    $$('[data-if-guest]').forEach(el => { el.hidden = !!u; });
  }

  /* ---------- toast ---------- */
  let tt;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2000);
  }

  /* ---------- FX ---------- */
  let fx, fc, parts = [], fxRun = false;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const colors = ['#ffc93a', '#b6ff2e', '#6fe6ff', '#ff3bdc', '#ffffff'];
  function sizeFx() { fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; fc.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function burst(x, y, n = 24, confetti = false) {
    if (reduce || !fc) return;
    for (let i = 0; i < n; i++) {
      const a = confetti ? (-Math.PI / 2 + (Math.random() - 0.5) * 2.2) : Math.random() * Math.PI * 2;
      const sp = confetti ? 8 + Math.random() * 9 : 3 + Math.random() * 6;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (confetti ? 0 : 2), s: confetti ? 6 + Math.random() * 6 : 5 + Math.random() * 5,
        c: colors[(Math.random() * colors.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 1, coin: !confetti && Math.random() < 0.6 });
    }
    if (!fxRun) { fxRun = true; requestAnimationFrame(fxLoop); }
  }
  function party() { burst(innerWidth * 0.25, innerHeight * 0.7, 70, true); burst(innerWidth * 0.75, innerHeight * 0.7, 70, true); burst(innerWidth / 2, innerHeight / 2, 40); }
  function fxLoop() {
    fc.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.008;
      fc.save(); fc.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); fc.translate(p.x, p.y); fc.rotate(p.rot);
      if (p.coin) {
        fc.scale(Math.abs(Math.cos(p.rot * 2)) + 0.2, 1);
        fc.fillStyle = '#ffc93a'; fc.beginPath(); fc.arc(0, 0, p.s, 0, 7); fc.fill();
        fc.fillStyle = '#b7791f'; fc.font = `bold ${p.s * 1.3}px Outfit,sans-serif`; fc.textAlign = 'center'; fc.textBaseline = 'middle'; fc.fillText('$', 0, 1);
      } else { fc.fillStyle = p.c; fc.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      fc.restore();
    }
    if (parts.length) requestAnimationFrame(fxLoop); else { fxRun = false; fc.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ---------- money rain ---------- */
  function startRain() {
    if (reduce) return;
    const rain = $('#rain'), rc = rain.getContext('2d');
    let drops = [], t = 0, on = true;
    const newDrop = init => {
      const bill = Math.random() < 0.45;
      return { x: Math.random() * innerWidth, y: init ? Math.random() * innerHeight : -40, v: 0.5 + Math.random() * 1.2, sway: Math.random() * 6, sp: 0.01 + Math.random() * 0.02,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.03, s: bill ? 16 + Math.random() * 10 : 7 + Math.random() * 6, bill, flip: Math.random() * 6 };
    };
    const size = () => { rain.width = innerWidth * dpr; rain.height = innerHeight * dpr; rc.setTransform(dpr, 0, 0, dpr, 0, 0); drops = Array.from({ length: Math.round(Math.min(34, innerWidth / 32)) }, () => newDrop(true)); };
    const bill = d => {
      const w = d.s * 2.2, h = d.s; rc.scale(1, Math.cos(d.flip));
      rc.fillStyle = '#3fae49'; rc.fillRect(-w / 2, -h / 2, w, h);
      rc.strokeStyle = '#1f6d2a'; rc.lineWidth = 1.5; rc.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
      rc.fillStyle = '#c9f5cf'; rc.beginPath(); rc.arc(0, 0, h * 0.3, 0, 7); rc.fill();
      rc.fillStyle = '#1f6d2a'; rc.font = `bold ${h * 0.5}px Outfit,sans-serif`; rc.textAlign = 'center'; rc.textBaseline = 'middle'; rc.fillText('$', 0, 1);
    };
    const coin = d => {
      rc.scale(Math.abs(Math.cos(d.flip)) * 0.9 + 0.1, 1);
      rc.fillStyle = '#ffc93a'; rc.beginPath(); rc.arc(0, 0, d.s, 0, 7); rc.fill();
      rc.strokeStyle = '#d08a12'; rc.lineWidth = 2; rc.beginPath(); rc.arc(0, 0, d.s * 0.72, 0, 7); rc.stroke();
    };
    const loop = () => {
      if (!on) return; t++;
      rc.clearRect(0, 0, innerWidth, innerHeight);
      drops.forEach((d, i) => {
        d.y += d.v; d.rot += d.vr; d.flip += 0.03;
        rc.save(); rc.translate(d.x + Math.sin(t * d.sp + d.sway) * 22, d.y); rc.rotate(d.rot); d.bill ? bill(d) : coin(d); rc.restore();
        if (d.y > innerHeight + 40) drops[i] = newDrop(false);
      });
      requestAnimationFrame(loop);
    };
    size(); loop();
    document.addEventListener('visibilitychange', () => { on = !document.hidden; if (on) loop(); });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 150); });
  }

  /* ---------- tilt ---------- */
  function tilt() {
    if (reduce || !matchMedia('(hover:hover)').matches) return;
    $$('.tilt').forEach(art => {
      art.addEventListener('pointermove', e => {
        const r = art.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        art.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.02)`;
      });
      art.addEventListener('pointerleave', () => { art.style.transform = ''; });
    });
  }

  /* ---------- slot machine ---------- */
  function slot(root) {
    if (!root) return;
    const SYMS = ['🍒', '💎', '7️⃣', '🐵', '💰', '⭐', '🍋', '🔔'], H = 96, LOOPS = 4;
    const strips = [...root.querySelectorAll('.strip')], pos = [0, 0, 0];
    strips.forEach((s, i) => {
      let html = ''; for (let k = 0; k < LOOPS * 2; k++) SYMS.forEach(sym => { html += `<div class="sym">${sym}</div>`; });
      s.innerHTML = html; pos[i] = (i * 3) % SYMS.length; s.style.transform = `translateY(${-pos[i] * H}px)`;
    });
    const btn = root.querySelector('.spin-btn'), lever = root.querySelector('.lever'), res = root.querySelector('.slot-result');
    let spinning = false;
    /* Lands on a random live Chump referral. Dead links are skipped. */
    const pick = () => {
      const liveAff = casinos.filter(c => c.aff && !c.linkDown);
      const live = casinos.filter(c => !c.linkDown);
      const list = liveAff.length ? liveAff : (live.length ? live : casinos);
      return list[(Math.random() * list.length) | 0];
    };
    function spin() {
      if (spinning) return; spinning = true;
      btn.disabled = true; btn.textContent = 'SPINNING…';
      lever.classList.add('pull'); setTimeout(() => lever.classList.remove('pull'), 400);
      res.classList.remove('show'); res.innerHTML = '';
      const c = pick(), jackpot = c.t === 'S' || Math.random() < 0.35;
      const target = jackpot ? SYMS.indexOf(c.t === 'S' ? '💰' : '🐵') : null;
      const finals = [0, 1, 2].map(() => (target !== null ? target : (Math.random() * SYMS.length) | 0));
      if (target === null && finals[0] === finals[1] && finals[1] === finals[2]) finals[2] = (finals[2] + 1) % SYMS.length;
      const done = strips.map((s, i) => {
        const dur = reduce ? 10 : 1400 + i * 450;
        s.style.transition = 'none'; s.style.transform = `translateY(${-(pos[i] % SYMS.length) * H}px)`; s.offsetHeight;
        s.style.transition = `transform ${dur}ms cubic-bezier(.12,.7,.18,1.04)`;
        s.style.transform = `translateY(${-((LOOPS + 1) * SYMS.length + finals[i]) * H}px)`;
        pos[i] = finals[i];
        return new Promise(r => setTimeout(r, dur + 30));
      });
      Promise.all(done).then(() => {
        spinning = false; btn.disabled = false; btn.textContent = 'SPIN AGAIN';
        const go = c.linkDown
          ? '<span class="go is-down" aria-disabled="true">Link down</span>'
          : `<a class="go" href="${esc(c.url)}" target="_blank" rel="${rel(c)}">Claim at ${esc(c.n)} ↗</a>`;
        res.innerHTML = `<div class="win"><div class="w-t">${jackpot ? 'JACKPOT! ' : 'YOUR PICK: '}${esc(c.n)}</div>
          <div class="w-s">${esc(offerPhrase(c))} · Tier ${esc(c.t)} · ${esc(c.speed)} redeem</div>
          ${go}</div>`;
        res.classList.add('show');
        const r = root.querySelector('.reels').getBoundingClientRect();
        if (jackpot) { burst(r.left + r.width / 2, r.top + r.height / 2, 90, true); burst(r.left + r.width / 2, r.top, 40); } else burst(r.left + r.width / 2, r.top + r.height / 2, 30);
      });
    }
    btn.addEventListener('click', spin); lever.addEventListener('click', spin);
  }

  /* ---------- outbound links, claims UI, deals, welcome back ---------- */
  function ourHost(host) {
    const h = String(host || '').replace(/^www\./, '').toLowerCase();
    const here = String(location.hostname || '').replace(/^www\./, '').toLowerCase();
    return h === 'chumpchange.win' || (here && h === here);
  }
  function casinoFromURL(href) {
    let url;
    try { url = new URL(href, location.href); } catch (e) { return null; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (ourHost(url.hostname)) return null;
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    return casinos.find(c => {
      try { return new URL(c.url).hostname.replace(/^www\./, '').toLowerCase() === host; } catch (e) { return false; }
    }) || null;
  }
  function dressAnchor(a) {
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    let url;
    try { url = new URL(a.href, location.href); } catch (e) { return; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (ourHost(url.hostname)) return;
    a.target = '_blank';
    const casino = casinoFromURL(a.href);
    const set = new Set((a.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    set.add('noopener');
    if (casino) set.add('sponsored');
    const rest = [...set].filter(t => t !== 'noopener' && t !== 'sponsored');
    const parts = ['noopener'];
    if (set.has('sponsored')) parts.push('sponsored');
    a.setAttribute('rel', [...parts, ...rest].join(' '));
  }
  function dressRoot(root) {
    if (!root) return;
    if (root.matches && root.matches('a[href]')) dressAnchor(root);
    root.querySelectorAll('a[href]').forEach(dressAnchor);
  }
  function rememberCasinoClick(c) {
    if (!c) return;
    store.set('cc_out', { id: c.id, at: Date.now() });
  }
  /* Where an outbound casino link sits, so the stats dashboard can tell them apart. */
  function clickPlace(a) {
    if (!a || !a.classList) return 'outbound';
    if (a.classList.contains('hot-go')) return 'hot';
    if (a.classList.contains('cc-go')) return 'cards';
    if (a.classList.contains('cc-launch')) return a.closest('#recent') ? 'recent' : 'feed';
    if (a.classList.contains('srow-go')) {
      if (a.closest('#today-picks')) return 'hero';
      if (a.closest('#daily-list')) return 'daily';
      if (a.closest('#brokeList')) return 'broke';
      if (a.closest('#tdSpot')) return 'broke-daily';
      if (a.closest('#trList')) return 'tracker';
      if (a.closest('#dropPage, #dropPreview')) return 'drops';
      if (a.closest('#allList')) return 'directory';
      if (a.closest('#newweek')) return 'new';
      if (a.closest('#categories')) return 'category';
      if (a.closest('#scorePage')) return 'scores';
      return 'list';
    }
    if (a.classList.contains('hero-row')) return 'hero';
    if (a.classList.contains('cotw-cta')) return 'spotlight';
    if (a.classList.contains('ad-cta')) return a.closest('#ads-compact') ? 'ad-casinos' : 'ad';
    if (a.classList.contains('dl-row')) return 'daily';
    if (a.classList.contains('td-card')) return 'broke-daily';
    if (a.classList.contains('tr-go')) return 'tracker';
    if (a.classList.contains('nw')) return 'new';
    if (a.classList.contains('cat-row')) return 'category';
    if (a.classList.contains('invite-2')) return 'invite';
    if (a.classList.contains('wb-go')) return 'return';
    if (a.classList.contains('official')) return 'official';
    if (a.closest && a.closest('#slot, .slot')) return 'spinner';
    if (a.closest && a.closest('.deal')) return 'deal';
    if (a.closest && a.closest('#dropPage, #dropPreview')) return 'drops';
    if (a.closest && a.closest('#brokeList')) return 'broke';
    if (a.classList.contains('go')) return 'directory';
    return 'outbound';
  }
  function goatcounterCode() {
    const code = String((siteInfo && siteInfo.goatcounter) || '').trim().toLowerCase();
    return /^[a-z0-9-]+$/.test(code) ? code : '';
  }
  function mountGoatCounter() {
    const code = goatcounterCode();
    if (!code || document.querySelector('script[data-goatcounter]')) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = '//gc.zgo.at/count.js';
    script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
    document.head.appendChild(script);
  }
  /* Fire-and-forget. A missing or blocked counter must not stop the link. */
  function trackCasinoClick(c, a) {
    try {
      const gc = window.goatcounter;
      if (!c || !gc || typeof gc.count !== 'function') return;
      const place = clickPlace(a);
      gc.count({
        path: `click/${c.id}-${place}`,
        title: `${c.n} · ${place}`,
        event: true,
      });
    } catch (e) {}
  }
  function daysSince(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || '').slice(0, 10))) return Infinity;
    const then = Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z');
    const now = Date.parse(dayISO() + 'T00:00:00Z');
    if (Number.isNaN(then) || Number.isNaN(now)) return Infinity;
    return Math.round((now - then) / 86400000);
  }
  function paintBroke(st) {
    const doneCount = document.getElementById('doneCount');
    const streak = document.getElementById('streak');
    const fg = document.getElementById('ringFg');
    if (doneCount) doneCount.textContent = st.done.length;
    if (streak) streak.textContent = st.streak || 0;
    if (fg && casinos.length) {
      const C = 2 * Math.PI * 52;
      fg.style.strokeDasharray = C;
      fg.style.strokeDashoffset = String(C * (1 - st.done.length / casinos.length));
    }
    document.querySelectorAll('.tr-row').forEach(row => {
      const on = st.done.includes(row.dataset.id);
      row.classList.toggle('done', on);
      const b = row.querySelector('.tr-check');
      if (b) b.setAttribute('aria-pressed', String(on));
    });
  }
  function paintHustle() {
    const root = document.getElementById('hustle');
    if (!root) return;
    const s = claimStats();
    const pct = s.all ? Math.round((s.n / s.all) * 100) : 0;
    root.innerHTML = `<section class="hustle" aria-label="Free signup SC">
      <p class="hustle-lead">You could claim <b>${fmt(s.total)}</b> free signup SC</p>
      <p class="hustle-sub"><b>${fmt(s.claimedSc)}</b> claimed · <b>${fmt(s.left)}</b> signup SC still open</p>
      <div class="hustle-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${s.all}" aria-valuenow="${s.n}" aria-label="${s.n} of ${s.all} claimed today"><i style="width:${pct}%"></i></div>
      <p class="hustle-of"><b>${s.n}</b> of <b>${s.all}</b> claimed today</p>
    </section>`;
  }
  function paintClaims() {
    const st = tracker();
    document.querySelectorAll('input[data-claim]').forEach(box => { box.checked = st.done.includes(box.dataset.claim); });
    paintHustle();
    paintBroke(st);
    paintDropProgress();
  }
  function paintNewWeek() {
    const root = document.getElementById('newweek');
    if (!root) return;
    const fresh = casinos.filter(c => c.dateAdded && daysSince(c.dateAdded) >= 0 && daysSince(c.dateAdded) < 7)
      .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || (Number(b.aff) - Number(a.aff)) || (listed.get(a.id) - listed.get(b.id)));
    if (!fresh.length) { root.innerHTML = ''; return; }
    root.innerHTML = `<section class="newweek" aria-label="New this week">
      <div class="sec-head"><h3>New this week</h3><span class="count-pill"><b>${fresh.length}</b> added</span></div>
      ${casinoList(fresh, 'new')}
    </section>`;
    dressRoot(root);
  }
  /* Homepage spotlight. The button href is c.url, already replaced by AFFILIATES[id]. */
  function paintCasinoOfTheWeek() {
    const root = document.getElementById('cotw');
    if (!root) return;
    const cfg = CASINO_OF_THE_WEEK || {};
    const id = String(cfg.id || '').trim();
    const c = id && casinos.find(x => x.id === id);
    if (!c) { root.innerHTML = ''; return; }
    const states = Array.isArray(cfg.unavailable) ? cfg.unavailable.map(s => String(s).trim()).filter(Boolean) : [];
    const t = tagLink(c.url, { className: 'cta cta-main cotw-cta', dead: c.linkDown });
    const label = c.linkDown ? 'Link down' : `Claim ${esc(c.n)} <span>→</span>`;
    const where = states.length ? `<p class="cotw-where"><b>Not available in</b> ${esc(states.join(', '))}.</p>` : '';
    root.innerHTML = `<aside class="cotw featured-slot" aria-label="Featured sponsored offer">
      <div class="cotw-main">
        <div class="cotw-copy">
          <p class="ad-flag">Advertisement</p>
          <p class="cotw-flag">Featured · Sponsored</p>
          ${cfg.lede ? `<p class="cotw-lede">${esc(cfg.lede)}</p>` : ''}
          <h2 class="cotw-name">${esc(c.n)}</h2>
          <p class="cotw-bonus">${esc(cfg.headline || c.w || '')}</p>
          ${cfg.sub ? `<p class="cotw-sub">${esc(cfg.sub)}</p>` : ''}
        </div>
        ${t.open}${label}${t.close}
      </div>
      ${cfg.disclaimer ? `<p class="cotw-fine">${esc(cfg.disclaimer)}</p>` : ''}
      <p class="cotw-ranknote">Sponsored. Not the score.</p>
      ${where}
    </aside>`;
    dressRoot(root);
  }
  /* ---------- ads ---------- */
  function paintAds() {
    ['ads', 'ads-compact'].forEach(rootId => {
      const root = document.getElementById(rootId);
      if (!root) return;
      const compact = rootId === 'ads-compact';
      const items = sortByPin(ADS.map(a => ({ a, c: casinos.find(x => x.id === a.id) })).filter(x => x.c), x => x.c);
      root.innerHTML = `<section class="ads${compact ? ' ads-compact' : ''}" aria-label="Sponsored casino offers">
        <p class="ads-label">Sponsored · my invite links</p>
        <div class="ads-row">${items.map(({ a, c }) => {
          const t = tagLink(c.url, { className: 'cta cta-main ad-cta', dead: c.linkDown });
          const label = c.linkDown ? 'Link down' : `Join ${esc(shortName(c.n))} free <span>→</span>`;
          const img = !compact && a.img ? `<img class="ad-img" src="${esc(a.img)}" width="${a.imgW}" height="${a.imgH}" alt="${esc(a.alt || c.n)}" loading="lazy" decoding="async">` : '';
          return `<article class="ad ad-${esc(a.theme)}${img ? ' has-img' : ''}">
            ${img}
            <div class="ad-body">
              <p class="ad-kicker">${esc(a.kicker)}</p>
              <h3 class="ad-head">${esc(a.headline)}</h3>
              ${compact ? '' : `<p class="ad-sub">${esc(a.sub)}</p>`}
              ${t.open}${label}${t.close}
              <p class="ad-fine">18+ (21+ where required). No purchase necessary. Not available in all states. Sponsored.</p>
            </div>
          </article>`;
        }).join('')}</div>
      </section>`;
      dressRoot(root);
    });
  }

  /* ---------- today's daily bonuses (homepage) ----------
     data/daily.json only has each casino's daily-freebie RATING (High/Med/Low) and its signup bonus. It does not have
     daily login amounts, so none are shown. The list changes every day: 3 "featured today" picks and the order inside
     each rating tier are shuffled with the calendar date as the seed. Casinos with no daily data are skipped. */
  const DAILY_MAX = 12;
  const DAILY_RANK = { High: 0, Med: 1, Low: 2 };
  function seededRand(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffleSeeded(list, seed) {
    const r = seededRand(seed), a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Pure, so it can be tested: returns [{c, featured}] for a given day string. */
  function pickDaily(list, dayKey) {
    const ok = list.filter(c => DAILY_RANK[c.daily] !== undefined && !c.linkDown);
    const tier = n => shuffleSeeded(ok.filter(c => DAILY_RANK[c.daily] === n), dayKey + ':t' + n);
    const ordered = n => tier(n);
    const high = ordered(0), med = ordered(1), low = ordered(2);
    /* Three high-daily names rotate by the Central date. Affiliate status does not pick them. */
    const featured = shuffleSeeded(high, dayKey + ':feat').slice(0, 3);
    const rest = [...high, ...med, ...low].filter(c => !featured.includes(c));
    return [...featured.map(c => ({ c, featured: true })), ...rest.map(c => ({ c, featured: false }))].slice(0, DAILY_MAX);
  }
  function dailyById(daily) {
    const raw = daily && daily.casinos;
    if (!raw) return null;
    if (Array.isArray(raw)) {
      const out = {};
      raw.forEach(row => { if (row && row.id) out[row.id] = row; });
      return out;
    }
    return typeof raw === 'object' ? raw : null;
  }
  async function paintDailyList() {
    const root = document.getElementById('daily-list');
    const daily = await fetchJSON('data/daily.json');
    const byId = dailyById(daily);
    if (byId) casinos.forEach(c => applyDailyRow(c, byId[c.id]));
    casinos.sort(byScore);
    paintHeroPicks();
    if (!root) { paintTicker(); document.dispatchEvent(new Event('cc-data')); return; }
    const picks = pickDaily(casinos.filter(c => !byId || (byId[c.id] && byId[c.id].daily)), dayISO());
    const today = chicagoLabel({ weekday: 'long', month: 'short', day: 'numeric' });
    const upd = daily && /^\d{4}-\d{2}-\d{2}$/.test(daily.updated || '') ? formatISO(daily.updated, { month: 'short', day: 'numeric' }) : '';
    if (!picks.length) { root.innerHTML = ''; document.dispatchEvent(new Event('cc-data')); return; }
    root.innerHTML = `<section class="dl-sec" aria-label="Today's verified bonuses">
      <div class="sec-head"><h3>Today's haul</h3><a class="link" href="drops.html">Daily Drop →</a></div>
      <p class="chimp-say"><b>${esc(today)}</b>${upd ? ` · refreshed ${esc(upd)}` : ''}. Tap a row. Grab it if you want it.</p>
      ${casinoList(picks.map(p => p.c), 'haul')}
      <a class="link dl-all" href="casinos.html">See the full directory →</a>
    </section>`;
    dressRoot(root);
    paintFigures();
    paintTicker();
    document.dispatchEvent(new Event('cc-data'));
  }
  function paintHeroPicks() {
    const root = document.getElementById('today-picks');
    if (!root) return;
    const picks = pickDaily(casinos.filter(c => DAILY_RANK[c.daily] !== undefined && !c.linkDown), dayISO()).slice(0, 5).map(p => p.c);
    if (!picks.length) { root.innerHTML = ''; return; }
    root.innerHTML = `<h2>Today's free play</h2>${casinoList(picks, 'picks')}`;
    dressRoot(root);
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  /* data/deals.json is an array of
     {casino, title, details, link, expires, added, source}.
     The daily job deletes a row after its expires date. It never adds deals.
     link is replaced with that casino's AFFILIATES url when one is filled in.
     Expired rows are skipped. source is for editors and is not shown. */
  function dealUrl(d) {
    const name = String(d.casino || '').trim().toLowerCase();
    const c = casinos.find(x => x.id === d.casino || x.n.toLowerCase() === name);
    const href = (c && c.aff && c.url) ? c.url : (d.link || (c && c.url) || '');
    try {
      const u = new URL(href, location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      if (ourHost(u.hostname)) return '';
      if (urlDead(u.href)) return '';
      return u.href;
    } catch (e) { return ''; }
  }
  function dealExpired(expires) {
    if (!expires) return false;
    if (/^\d{4}-\d{2}-\d{2}$/.test(expires)) return expires < dayISO();
    const t = Date.parse(expires);
    return Number.isNaN(t) || t < Date.now();
  }
  function endsIn(expires) {
    if (!expires) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(expires)) {
      const n = -daysSince(expires);
      if (n <= 0) return 'Ends today';
      return n === 1 ? 'Ends in 1 day' : `Ends in ${n} days`;
    }
    const n = Math.ceil((Date.parse(expires) - Date.now()) / 86400000);
    if (n <= 0) return 'Ends today';
    return n === 1 ? 'Ends in 1 day' : `Ends in ${n} days`;
  }
  async function paintDeals() {
    const root = document.getElementById('deals');
    if (!root) return;
    let deals = [];
    try {
      const res = await fetch('data/deals.json', { cache: 'no-cache' });
      if (res.ok) deals = await res.json();
    } catch (e) { deals = []; }
    if (!Array.isArray(deals)) deals = [];
    const live = deals.filter(d => d && d.title && dealUrl(d) && !dealExpired(d.expires));
    const head = `<div class="sec-head"><h3>Free Spins &amp; Deals</h3></div>`;
    if (!live.length) {
      root.innerHTML = `<section class="deals" aria-label="Free spins and deals">${head}<p class="deals-empty">Fresh deals drop daily — check back</p></section>`;
      return;
    }
    root.innerHTML = `<section class="deals" aria-label="Free spins and deals">${head}${live.map(d => {
      const tags = [];
      if (d.added && daysSince(d.added) >= 0 && daysSince(d.added) < 3) tags.push('<span class="deal-tag new">New</span>');
      const end = endsIn(d.expires);
      if (end) tags.push(`<span class="deal-tag">${end}</span>`);
      const href = dealUrl(d);
      return `<article class="deal">
        ${tags.length ? `<div class="deal-tags">${tags.join('')}</div>` : ''}
        <h3>${esc(d.title)}</h3>
        <p class="deal-who">${esc(d.casino || '')}</p>
        ${d.details ? `<p>${esc(d.details)}</p>` : ''}
        <a class="go" href="${esc(href)}" target="_blank" rel="noopener sponsored">Claim ↗</a>
      </article>`;
    }).join('')}</section>`;
    dressRoot(root);
  }
  function nextCasino(skipId) {
    const done = new Set(tracker().done);
    const open = casinos.filter(c => !done.has(c.id) && !c.linkDown);
    const rest = open.filter(c => c.id !== skipId);
    const pool = rest.length ? rest : open;
    if (!pool.length) return null;
    return pool.find(c => c.aff) || pool[0];
  }
  function placeBanner(el) {
    document.body.style.paddingTop = (68 + el.offsetHeight) + 'px';
  }
  function maybeBanner() {
    const out = store.get('cc_out', null);
    const el = document.getElementById('wb');
    if (!el || !out || !out.at) return;
    if ((store.get('cc_out_dismiss', 0) || 0) >= out.at) return;
    const next = nextCasino(out.id);
    const msg = el.querySelector('.wb-msg');
    const who = el.querySelector('.wb-who');
    const go = el.querySelector('.wb-go');
    if (!next) {
      const done = new Set(tracker().done);
      const unfinished = casinos.filter(c => !done.has(c.id));
      msg.textContent = unfinished.length && unfinished.every(c => c.linkDown)
        ? 'Back already? Those links are down right now. The list resets at midnight.'
        : 'Back already? You cleared today’s board. It resets at midnight.';
      who.textContent = '';
      go.hidden = true;
    } else {
      msg.textContent = 'Back already? Grab your next free coins here.';
      who.textContent = `${next.n} · ${bonus(next)} free`;
      go.hidden = false;
      go.href = next.url;
      go.target = '_blank';
      go.rel = rel(next);
      go.textContent = `Claim at ${next.n} ↗`;
    }
    el.hidden = false;
    placeBanner(el);
  }
  function initReturn() {
    if (document.getElementById('wb')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="wb" id="wb" hidden>
      <div class="wb-copy"><p class="wb-msg">Back already? Grab your next free coins here.</p><p class="wb-who"></p></div>
      <a class="wb-go" target="_blank" rel="noopener sponsored">Claim ↗</a>
      <button type="button" class="wb-x" aria-label="Dismiss">✕</button>
    </div>`);
    const el = document.getElementById('wb');
    el.querySelector('.wb-x').addEventListener('click', () => {
      const out = store.get('cc_out', null);
      if (out) store.set('cc_out_dismiss', out.at);
      el.hidden = true;
      document.body.style.paddingTop = '';
    });
    let away = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) away = true;
      else if (away) { away = false; paintClaims(); maybeBanner(); }
    });
    window.addEventListener('blur', () => { away = true; });
    window.addEventListener('focus', () => { if (away) { away = false; maybeBanner(); } });
    const out = store.get('cc_out', null);
    if (out && out.at < performance.timeOrigin) maybeBanner();
    setInterval(() => {
      const before = (store.get('cc_tracker', {}) || {}).day;
      const st = tracker();
      if (st.day !== before) paintClaims();
    }, 30000);
  }

  function fetchJSON(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    return fetch(url, { cache: 'no-cache', signal: ctrl.signal })
      .then(res => (res.ok ? res.json() : null))
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }
  function applyMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    const original = /^\d{4}-\d{2}-\d{2}$/.test(meta.original) ? meta.original : ORIGINAL_ADDED;
    const added = meta.added && typeof meta.added === 'object' ? meta.added : {};
    casinos.forEach(c => {
      const d = added[c.id];
      c.dateAdded = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : original;
    });
  }
  function applyHealth(health) {
    linkHealth = health;
    casinos.forEach(c => {
      const aff = (AFFILIATES[c.id] || '').trim();
      const official = c.officialUrl || '';
      const affDead = !!(aff && urlDead(aff));
      const officialDead = !!(official && urlDead(official));
      c.affDown = affDead;
      if (aff && !affDead) {
        c.url = aff;
        c.aff = true;
        c.linkDown = false;
      } else if (official && !officialDead) {
        c.url = official;
        c.aff = false;
        c.linkDown = false;
      } else {
        c.url = aff || official;
        c.aff = false;
        c.linkDown = true;
      }
    });
    casinos.sort(byScore);
  }
  function paintUpdated() {
    const iso = siteInfo && siteInfo.updated;
    const line = document.getElementById('updatedText');
    const foot = document.getElementById('fpUpdated');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return;
    const when = formatISO(iso, { month: 'short', day: 'numeric', year: 'numeric' });
    const today = iso === dayISO();
    if (line) line.innerHTML = `${today ? 'Updated today' : 'Last updated'} · <time datetime="${iso}">${when}</time> Central`;
    if (foot) foot.innerHTML = `Bonuses checked <time datetime="${iso}">${when}</time> Central`;
  }
  function dailyCasinos() {
    return casinos.filter(c => c.daily === 'High' || c.daily === 'Med' || c.daily === 'Low');
  }
  function paintDropProgress() {
    const list = dailyCasinos();
    const done = list.filter(c => isClaimed(c.id)).length;
    const pct = list.length ? Math.round((done / list.length) * 100) : 0;
    const streak = tracker().streak || 0;
    document.querySelectorAll('[data-drop-count]').forEach(el => { el.textContent = `${done} / ${list.length}`; });
    document.querySelectorAll('[data-drop-bar]').forEach(el => { el.style.width = pct + '%'; });
    document.querySelectorAll('[data-streak]').forEach(el => { el.textContent = streak; });
  }
  function dropHud() {
    return `<div class="drop-hud">
      <span class="streak-pill">🔥 <b data-streak>0</b> day streak</span>
      <b data-drop-count>0 / 0</b>
      <div class="hustle-bar" aria-hidden="true"><i data-drop-bar></i></div>
    </div>`;
  }
  function dropRows(list) {
    return casinoList(list, 'drops');
  }
  function paintDropPage() {
    const full = document.getElementById('dropPage');
    const preview = document.getElementById('dropPreview');
    const list = dailyCasinos();
    if (full) {
      full.innerHTML = `<section class="panel" aria-label="Daily Drop tracker">
        ${dropHud()}
        <ul class="drop-list">${dropRows(list)}</ul>
        <button class="link" type="button" id="dropReset">Reset today</button>
        <details class="tell-more"><summary>Tell me more</summary><p>High, Med, or Low is the rating on file. Exact coin amounts aren't in that file. Same checklist as Broke Mode, saved on this device, resets at midnight Central. No casino login. Ever.</p></details>
      </section>`;
      const reset = document.getElementById('dropReset');
      if (reset) reset.addEventListener('click', () => { resetToday(); toast('Board cleared'); });
      dressRoot(full);
    }
    if (preview) {
      preview.innerHTML = `<section class="panel" aria-label="Daily Drop tracker">
        <div class="sec-head"><h2>Check the drops</h2><a class="link" href="drops.html">Full list →</a></div>
        <p class="chimp-say">Tap a box. I throw confetti.</p>
        ${dropHud()}
        <ul class="drop-list">${dropRows(list.slice(0, 6))}</ul>
      </section>`;
      dressRoot(preview);
    }
    paintDropProgress();
  }
  function paintCategories() {
    const root = document.getElementById('categories');
    if (!root) return;
    const free = [...casinos].filter(c => offerKind(c) === 'free').sort((a, b) => b.sc - a.sc).slice(0, 3);
    const daily = [...casinos].filter(c => c.daily === 'High').slice(0, 3);
    const fast = [...casinos].filter(c => c.speed === 'Instant' || c.speed === 'Fast').sort((a, b) => SPEED[a.speed] - SPEED[b.speed] || ((a.slow ?? 999) - (b.slow ?? 999))).slice(0, 3);
    root.innerHTML = `<section class="panel" aria-label="Best offers by category">
      <div class="sec-head"><h2>Best of the bunch</h2></div>
      <div class="cat-grid">
        <article><h3>Biggest free drop</h3>${casinoList(free, 'free') || '<p class="unverified">None on file.</p>'}</article>
        <article><h3>High daily</h3>${casinoList(daily, 'high') || '<p class="unverified">None on file.</p>'}</article>
        <article><h3>Fast label</h3>${casinoList(fast, 'fast') || '<p class="unverified">None on file.</p>'}</article>
      </div>
    </section>`;
    dressRoot(root);
    paintFigures();
  }
  function paintStateFinder() {
    const root = document.getElementById('stateFinder');
    if (!root) return;
    root.innerHTML = `<section class="panel" aria-label="Find casinos for your state">
      <div class="sec-head"><h2>Your state, yo?</h2></div>
      <details class="tell-more"><summary>Tell me more</summary><p>We only hide a casino when the list on file names your state. Everyone else is unverified. Restricted states can't get Bonus Alerts.</p></details>
      <label class="state-label">Your state
        <select id="homeState"><option value="">Choose your state</option>${STATES.map(s => `<option value="${s}">${s}${RESTRICTED.includes(s) ? ' — restricted' : WATCH.includes(s) ? ' — check rules' : ''}</option>`).join('')}</select>
      </label>
      <div id="homeStateOut" class="state-out" aria-live="polite"></div>
    </section>`;
    const sel = document.getElementById('homeState');
    const out = document.getElementById('homeStateOut');
    const saved = user();
    if (saved && saved.state && STATES.includes(saved.state)) sel.value = saved.state;
    const draw = () => {
      const code = sel.value;
      if (!code) { out.innerHTML = '<p class="chimp-say">Pick a state. I only hide what we have on file.</p>'; return; }
      let note = `${code} ain't on the restricted list. Still check the casino.`;
      if (RESTRICTED.includes(code)) note = `${code} is restricted. No Bonus Alerts there.`;
      else if (WATCH.includes(code)) note = `${code} is on the watch list. Peek at their rules.`;
      const rows = casinos.filter(c => !(Array.isArray(c.unavailable) && c.unavailable.includes(code)));
      out.innerHTML = `<p class="chimp-say">${esc(note)}</p><div class="sticker-row">${rows.slice(0, 8).map(c => `<span>${esc(c.n)}</span>`).join('')}</div>${rows.length > 8 ? `<a class="link" href="casinos.html">${rows.length} on the board →</a>` : ''}`;
    };
    sel.addEventListener('change', draw);
    draw();
  }
  function paintLatest() {
    const root = document.getElementById('latestNotes');
    if (!root) return;
    const rows = [...casinos].filter(c => c.dateAdded).sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded)) || (listed.get(a.id) - listed.get(b.id))).slice(0, 4);
    root.innerHTML = `<section class="panel" aria-label="Latest casino reviews">
      <div class="sec-head"><h2>Fresh names</h2></div>
      <p class="chimp-say">No made-up reviews. Scout's honor.</p>
      <div class="note-grid">${rows.map(c => `<article class="note-card">
        <h3>${esc(c.n)}</h3>
        <a class="score-pill" href="scores.html">${scoreParts(c).total}</a>
        ${c.note ? `<details class="tell-more"><summary>Tell me more</summary><p>${esc(c.note)}</p></details>` : ''}
      </article>`).join('')}</div>
    </section>`;
  }
  function paintScores() {
    const root = document.getElementById('scorePage');
    if (!root) return;
    const rows = [...casinos].sort(byScore);
    const max = maxFreeSc();
    root.innerHTML = `<details class="tell-more panel" aria-label="Chump Score methodology">
      <summary>Tell me more · the math</summary>
      <p>0 to 100, only fields already stored. Sponsored links don't move it. We don't convert other coins into SC. A priced welcome gets no signup points. Biggest free SC on the list right now: ${fmt(max)}.</p>
      <ul class="method">
        <li>Tier: S 25, A 16, B 8, C 4, D 2.</li>
        <li>Daily: High 20, Med 12, Low 6, None 0.</li>
        <li>Free no-deposit SC: up to 20, scaled to that biggest pile. Other welcomes: 0.</li>
        <li>Speed: Instant 15, Fast 10, Normal 6, Slow 2.</li>
        <li>Promos: High 10, Med 6, Low 3.</li>
        <li>Verified cashout on file: 10. Otherwise 0.</li>
        <li>Slow-report percent: minus 1 per 5 percent, max minus 10. Missing percent: no change.</li>
      </ul>
    </details>
    <section class="panel" aria-label="Chump Scores">
      <h2>Current scores, simple list</h2>
      ${casinoList(rows, 'scores')}
    </section>`;
  }
  function readWallet() {
    const rows = store.get('cc_wallet', []);
    return Array.isArray(rows) ? rows.filter(r => r && r.id && casinos.some(c => c.id === r.id)) : [];
  }
  function paintWallet() {
    const root = document.getElementById('wallet');
    if (!root) return;
    const rows = readWallet();
    root.innerHTML = `<section class="panel wallet" aria-label="My Chump Wallet">
      <div class="sec-head"><h2>My Chump Wallet</h2></div>
      <p class="chimp-say">Your notes. No casino password. Ever.</p>
      <details class="tell-more"><summary>Tell me more</summary><p>Stays in this browser. Not sent to us or Brevo. Whatever you type is yours, and it isn't verified.</p></details>
      <form class="wallet-form" id="walletForm">
        <label>Casino
          <select name="id" required><option value="">Choose a casino</option>${casinos.map(c => `<option value="${esc(c.id)}">${esc(c.n)}</option>`).join('')}</select>
        </label>
        <label>Your balance note
          <input name="balance" maxlength="40" placeholder="e.g. 12 SC" autocomplete="off">
        </label>
        <label>Reminder
          <input name="note" maxlength="80" placeholder="Optional note to yourself" autocomplete="off">
        </label>
        <button class="cta cta-main" type="submit">Save on this device</button>
      </form>
      <ul class="wallet-list" id="walletList">${rows.map(r => {
        const c = casinos.find(x => x.id === r.id);
        return `<li><b>${esc(c ? c.n : r.id)}</b><span>${r.balance ? esc(r.balance) : '<span class="unverified">No balance typed</span>'}</span><small>${r.note ? esc(r.note) : ''}</small><button type="button" class="link" data-wallet-del="${esc(r.id)}">Remove</button></li>`;
      }).join('') || '<li class="unverified">Nothing saved on this device yet.</li>'}</ul>
    </section>`;
    const form = document.getElementById('walletForm');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const id = form.querySelector('[name="id"]').value;
      if (!casinos.some(c => c.id === id)) return;
      const balance = form.querySelector('[name="balance"]').value.trim().slice(0, 40);
      const note = form.querySelector('[name="note"]').value.trim().slice(0, 80);
      const next = readWallet().filter(r => r.id !== id);
      next.push({ id, balance, note });
      store.set('cc_wallet', next);
      paintWallet();
      toast('Saved on this device');
    });
    root.querySelectorAll('[data-wallet-del]').forEach(btn => btn.addEventListener('click', () => {
      store.set('cc_wallet', readWallet().filter(r => r.id !== btn.dataset.walletDel));
      paintWallet();
    }));
  }
  function applyStates(states) {
    if (!states || typeof states !== 'object') return;
    if (Array.isArray(states.restricted) && states.restricted.length) RESTRICTED.splice(0, RESTRICTED.length, ...states.restricted);
    if (Array.isArray(states.watch) && states.watch.length) WATCH.splice(0, WATCH.length, ...states.watch);
    if (states.email && String(states.email).includes('@')) CONTACT_EMAIL = String(states.email).trim();
  }
  const ready = Promise.all([
    fetchJSON('data/casinos.json'),
    fetchJSON('data/spotlight.json'),
    fetchJSON('data/ads.json'),
    fetchJSON('data/excludes.json'),
    fetchJSON('data/states.json'),
    fetchJSON('data/casinos-meta.json'),
    fetchJSON('data/link-health.json'),
    fetchJSON('data/site.json'),
  ]).then(([pack, spotlight, ads, excludes, states, meta, health, site]) => {
    applyContent(pack, spotlight, ads, excludes);
    applyStates(states);
    siteInfo = site && typeof site === 'object' ? site : null;
    applyMeta(meta);
    if (health && health.links && typeof health.links === 'object') applyHealth(health);
  }).catch(() => {});

  const CHIMP_LINES = [
    "Come get your coins yo",
    "Ain't nothin' wrong with free money, yo.",
    "Pockets empty? These drops ain't.",
    "Free play, fresh today. That's the deal.",
    "I don't charge a dime. Scout's honor.",
    "Stack it slow. That's how dollars happen.",
    "Your move, yo. The list is hot.",
    "No purchase. No foolin'. Just the drops.",
  ];
  function paintChimpLine() {
    const el = document.getElementById('chimpLine');
    if (!el) return;
    el.textContent = CHIMP_LINES[0];
  }
  function hotSlides() {
    const slides = [];
    const seen = new Set();
    (ADS || []).forEach(ad => {
      const c = casinos.find(x => x.id === ad.id);
      if (!c || c.linkDown) return;
      seen.add(c.id);
      slides.push({ c, kicker: ad.kicker || c.n, headline: ad.headline || c.n, sub: ad.sub || '' });
    });
    const cfg = CASINO_OF_THE_WEEK || {};
    const id = String(cfg.id || '').trim();
    if (id && !seen.has(id)) {
      const c = casinos.find(x => x.id === id);
      if (c && !c.linkDown) slides.push({ c, kicker: 'Featured', headline: cfg.headline || c.n, sub: cfg.sub || '' });
    }
    return sortByPin(slides, s => s.c);
  }
  function paintHot() {
    const root = document.getElementById('hot-now');
    if (!root) return;
    const slides = hotSlides();
    if (!slides.length) { root.innerHTML = ''; return; }
    root.innerHTML = `<div class="hot-head"><h2>Hot right now</h2><span class="srow-spon">Sponsored</span></div>
      <div class="hot-viewport">
        <div class="hot-track">${slides.map(s => {
          const t = tagLink(s.c.url, { className: 'cta cta-main hot-go', dead: s.c.linkDown });
          return `<article class="hot-card">
            <p class="hot-kicker">${esc(s.kicker)}</p>
            <p class="hot-line">${esc(s.headline)}</p>
            ${s.sub ? `<p class="hot-sub">${esc(s.sub)}</p>` : ''}
            ${t.open}${s.c.linkDown ? 'Link down' : `Grab ${esc(shortName(s.c.n))}`}${t.close}
          </article>`;
        }).join('')}</div>
      </div>
      <div class="hot-dots" role="tablist">${slides.map((_, i) => `<button type="button" class="hot-dot${i === 0 ? ' on' : ''}" aria-label="Offer ${i + 1}"></button>`).join('')}</div>`;
    dressRoot(root);
    const track = root.querySelector('.hot-track');
    const dots = [...root.querySelectorAll('.hot-dot')];
    let i = 0;
    const go = n => {
      i = (n + slides.length) % slides.length;
      track.style.transform = `translateX(${-i * 100}%)`;
      dots.forEach((d, j) => d.classList.toggle('on', j === i));
    };
    dots.forEach((d, j) => d.addEventListener('click', () => go(j)));
    let x0 = null;
    root.addEventListener('touchstart', e => { x0 = e.changedTouches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });
    if (!reduce && slides.length > 1) {
      let timer = setInterval(() => go(i + 1), 6500);
      root.addEventListener('pointerdown', () => { clearInterval(timer); timer = null; });
    }
  }
  function maybeCheckin() {
    if (document.body.dataset.page !== 'home' || document.getElementById('checkin')) return;
    const today = dayISO();
    const seen = store.get('cc_seen', '');
    const shown = store.get('cc_checkin', '');
    store.set('cc_seen', today);
    if (!seen || seen === today || shown === today) return;
    const n = tracker().streak || 0;
    const line = n > 0 ? `Day ${n} streak! Grab today's drops.` : `Grab today's drops.`;
    const close = () => {
      store.set('cc_checkin', today);
      const el = document.getElementById('checkin');
      if (el) el.remove();
    };
    document.body.insertAdjacentHTML('beforeend', `<div class="checkin" id="checkin" role="dialog" aria-label="Daily check-in">
      <button type="button" class="checkin-x" aria-label="Dismiss">✕</button>
      <p class="checkin-flame" aria-hidden="true">🔥</p>
      <p class="checkin-line">${esc(line)}</p>
      <a class="cta cta-main" href="#today-picks">Let's go</a>
    </div>`);
    const el = document.getElementById('checkin');
    el.querySelector('.checkin-x').addEventListener('click', close);
    el.querySelector('a').addEventListener('click', close);
  }
  function paintCasinoSchema() {
    const node = document.getElementById('casino-schema');
    if (!node) return;
    let data;
    try { data = JSON.parse(node.textContent); } catch (e) { return; }
    const page = (data['@graph'] || []).find(x => x['@type'] === 'CollectionPage');
    if (!page || !page.mainEntity) return;
    const n = casinos.length;
    page.name = `All ${n} Sweepstakes Casinos & Their Free Signup Bonuses`;
    page.mainEntity.numberOfItems = n;
    page.mainEntity.itemListElement = casinos.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.n,
      url: c.url,
    }));
    node.textContent = JSON.stringify(data, null, 1);
    const h1 = document.querySelector('h1.sr-only');
    if (h1 && /Sweepstakes Casinos/.test(h1.textContent)) h1.textContent = page.name;
    if (/Sweepstakes Casinos/.test(document.title)) document.title = page.name;
    const desc = document.querySelector('meta[name="description"]');
    if (desc && /sweepstakes casinos/i.test(desc.content)) desc.content = desc.content.replace(/All \d+/, `All ${n}`);
  }
  /* ---------- boot ---------- */
  async function boot() {
    await ready;
    casinos.sort(byScore);
    chrome();
    paintUpdated();
    paintCasinoSchema();
    dressRoot(document);
    paintHustle();
    paintNewWeek();
    paintDeals();
    paintCasinoOfTheWeek();
    paintAds();
    await paintDailyList();
    paintCategories();
    paintStateFinder();
    paintDropPage();
    paintScores();
    paintWallet();
    paintLatest();
    paintFigures();
    paintHot();
    paintChimpLine();
    paintRecent();
    paintFeed();
    maybeCheckin();
    mountGoatCounter();
    initReturn();
    document.addEventListener('change', e => {
      const box = e.target.closest && e.target.closest('input[data-claim]');
      if (!box) return;
      setClaimed(box.dataset.claim, box.checked);
      if (box.checked) {
        const row = box.closest('.srow, .drop-row, .tr-row');
        if (row) { row.classList.remove('pop-check'); void row.offsetWidth; row.classList.add('pop-check'); }
        const x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2;
        burst(x, y, 40, true);
        toast('Checked. Look at you 🐵');
      }
    });
    document.addEventListener('click', e => {
      const claim = e.target.closest && e.target.closest('[data-feed-claim]');
      if (claim && !claim.disabled) {
        setClaimed(claim.dataset.feedClaim, true);
        claim.textContent = 'Got it';
        claim.disabled = true;
        toast('Checked. Look at you 🐵');
      }
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      dressAnchor(a);
      const casino = casinoFromURL(a.href);
      if (casino) {
        rememberCasinoClick(casino);
        rememberRecent(casino);
        trackCasinoClick(casino, a);
      }
    }, true);
    fx = $('#fx'); fc = fx.getContext('2d'); sizeFx();
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(sizeFx, 150); });
    startRain(); tilt(); reveal(); countOnView(); bindAccordions();
    document.addEventListener('click', e => {
      const a = e.target.closest('.go, .big, .broke, .spin-btn, .cta');
      if (a) burst(e.clientX, e.clientY, a.classList.contains('go') ? 26 : 14);
    });
  }

  window.CC = {
    rel, relTokens, AFFILIATES, AFFILIATES_EXTRA, affFirst, bonus, offerKind, offerPhrase, offerLabel, SPEED, hue, mono, CLOSED_TO_NEW, casinos,
    ready, urlDead, tagLink, ADS, pickDaily, byScore, scoreParts, esc,
    checkinState, claimCheckin, syncTabs,
    dayISO, formatISO, chicagoLabel,
    tracker, setClaimed, resetToday, isClaimed, paintClaims,
    get count() { return figures().count; },
    get total() { return figures().total; },
    figures, featured, topDrops, statNumber, sumSc, fmt, shortName, listAnd, dailyById,
    get CONTACT_EMAIL() { return CONTACT_EMAIL; },
    casinoList, casinoCards, reveal, countUp, paintFigures, toast, burst, party, slot, store, user, RESTRICTED, WATCH, STATES, reduce, $, $$,
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
