/* Chump Change — shared app logic. Reads the same data/*.json files the nightly 1 AM job updates. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = (() => {
    try {
      const src = document.currentScript && document.currentScript.src;
      if (src) return new URL('.', src);
    } catch {}
    try { return new URL('/', location.origin); } catch { return new URL('https://chumpchange.win/'); }
  })();
  const asset = path => {
    const clean = String(path || '').replace(/^\/+/, '');
    try { return new URL(clean, BASE).href; }
    catch { return '/' + clean; }
  };
  const MASCOT = asset('assets/chimp-head.jpg');
  const TZ = 'America/Chicago';
  const TG = 'https://t.me/chumpchange_win';
  const BREVO = 'https://e62230fb.sibforms.com/v2/serve/MUIFANHfSfizc7D9NFluEH9bFm5YSnXITM5FRcqjB9JdY8ki7xVSRFh3FGB6RMDr4cEyXQ3T0xU-sfXHdj-wSQYSJ3otkeS76JOMXbZxzI1zhUhx7SQHSzrRo8zdcLSb8VOLTqw9JXjVkhfG7ncu473vAl3vzsq6Yg9Qe8Rf70VQfnLGcqhK_zRKJs_KoAwIxwCmhHb4GKE1gujlHQ==';

  const WEB3FORMS_ACCESS_KEY = 'd1441073-8a82-40c2-aadf-cfe22c32caed'; // Public Web3Forms form key

  /* ---------- storage (safe) ---------- */
  const mem = {};
  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        if (v == null) return k in mem ? mem[k] : d;
        return JSON.parse(v);
      } catch {
        try { return k in mem ? mem[k] : d; } catch { return d; }
      }
    },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { mem[k] = v; } }
  };

  /* ---------- dates in Central ---------- */
  const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const prevDay = k => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
  const prettyDay = k => { const t = dayKey(); if (k === t) return 'Today'; if (k === prevDay(t)) return 'Yesterday';
    return new Date(k + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  const prettyTime = hm => { const [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`; };

  /* ---------- data ---------- */
  const getJSON = u => {
    let url = u;
    try { const x = new URL(u, BASE); x.searchParams.set('v', '20261230'); url = x.href; } catch {}
    return fetch(url, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
  };
  let DATA;
  const normName = s => String(s || '').toLowerCase().replace(/casino|social|sweeps|\.us|\.com|\.cc|[^a-z0-9]/g, '');
  function excludedSets(excludes) {
    const ids = new Set(), names = new Set();
    (Array.isArray(excludes?.casinos) ? excludes.casinos : []).forEach(row => {
      if (!row || typeof row !== 'object') return;
      if (row.id) { ids.add(String(row.id)); names.add(normName(row.id)); }
      if (row.name) names.add(normName(row.name));
    });
    return { ids, names };
  }
  const urlDead = (health, url) => !!(url && health?.links?.[url]?.status === 'dead');
  // Newest YYYY-MM-DD across the data files. The nightly refresh stamps site.json and link-health.json.
  const latestDate = (...vals) => vals.map(v => String(v || '').slice(0, 10)).filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)).sort().pop() || '';
  async function load() {
    if (DATA) return DATA;
    const [casinos, daily, meta, states, drops, spotlight, site, excludes, health] = await Promise.all(
      ['casinos', 'daily', 'casinos-meta', 'states', 'drops', 'spotlight', 'site', 'excludes', 'link-health'].map(n => getJSON(new URL(`data/${n}.json`, BASE).href)));
    const dmap = Object.fromEntries((daily?.casinos || []).map(c => [c.id, c]));
    const added = meta?.added || {};
    const ex = excludedSets(excludes);
    const directory = (Array.isArray(casinos) ? casinos : []).filter(c => c && c.id).map(c => {
      const d = dmap[c.id] || {};
      const rating = d.daily || c.daily || null;
      const aff = String(c.affiliate || '').trim();
      const hasExtraAff = Array.isArray(c.extraInvites) && c.extraInvites.some(x => x && x.url);
      const hasAffiliate = !!(aff || hasExtraAff);
      const official = String(c.url || '').trim();
      const affDead = urlDead(health, aff);
      const officialDead = urlDead(health, official);
      let link = official, sponsored = false, linkDown = false;
      if (aff && !affDead) { link = aff; sponsored = true; }
      else if (official && !officialDead) { link = official; sponsored = false; }
      else { link = aff || official; linkDown = true; }
      const excluded = ex.ids.has(c.id) || ex.names.has(normName(c.id)) || ex.names.has(normName(c.n));
      const inactive = !!(c.closedToNew || excluded);
      return {
        ...c,
        name: c.n || c.id,
        signup: (d.w && d.w !== '-') ? d.w : (c.w && c.w !== '-' ? c.w : (c.sc || d.sc ? `${d.sc ?? c.sc} SC` : 'Check site')),
        sc: Number(d.sc ?? c.sc ?? 0) || 0,
        dailyRating: rating && rating !== 'None' ? rating : null,
        dailyAmt: d.dailyAmt || (rating && rating !== 'None' ? `${rating === "Med" ? "Medium" : rating} daily freebie` : null),
        dailySc: Number(d.dailySc || 0),
        link, sponsored, hasAffiliate, linkDown, excluded, inactive,
        added: added[c.id] || null,
        // Same rule as eligible() in scripts/bonus_pages.py.
        bonusPage: !inactive && /^[a-z0-9]+$/.test(c.id) && !!(hasAffiliate || d.dailyAmt || (d.w && d.w !== '-' ? d.w !== 'See site' : (c.w && c.w !== '-' ? !/see site/i.test(c.w) : (d.sc || c.sc)))),
      };
    });
    const list = directory.filter(c => !c.inactive);
    mountGoat(site);
    DATA = { list, directory, byId: Object.fromEntries(directory.map(c => [c.id, c])), daily, states: states || { restricted: [] }, drops: drops?.items || [], spotlight, updated: latestDate(site?.updated, health?.updated, daily?.updated) };
    return DATA;
  }

  function mountGoat(site) {
    const code = String(site?.goatcounter || '').trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(code) || location.hostname !== 'chumpchange.win' || document.querySelector('script[data-goatcounter]')) return;
    const s = document.createElement('script'); s.async = true; s.src = '//gc.zgo.at/count.js';
    s.dataset.goatcounter = `https://${code}.goatcounter.com/count`; document.head.appendChild(s);
  }
  function trackClick(id, place) { try { const c = DATA.byId[id]; window.goatcounter?.count?.({ path: `click/${id}-${place}`, title: `${c ? c.name : id} · ${place}`, event: true }); } catch {} }

  /* ---------- profile, streak, claims ---------- */
  const profile = () => {
    const p = store.get('cc_profile', null);
    return p && typeof p === 'object' && !Array.isArray(p) ? p : null;
  };
  const claimsFor = k => {
    const c = store.get('cc_claims_' + k, []);
    return Array.isArray(c) ? c : [];
  };
  function markClaim(id) {
    const k = dayKey(); const c = claimsFor(k);
    if (!c.includes(id)) { c.push(id); store.set('cc_claims_' + k, c); }
    bumpStreak(); return c;
  }
  function unmarkClaim(id) { const k = dayKey(); store.set('cc_claims_' + k, claimsFor(k).filter(x => x !== id)); }
  function bumpStreak() {
    let s = store.get('cc_streak', { n: 0, last: null });
    if (!s || typeof s !== 'object') s = { n: 0, last: null };
    const t = dayKey();
    if (s.last === t) return s;
    s.n = s.last === prevDay(t) ? s.n + 1 : 1; s.last = t; s.best = Math.max(s.best || 0, s.n);
    store.set('cc_streak', s); return s;
  }
  const streak = () => {
    const s = store.get('cc_streak', { n: 0, last: null });
    if (!s || typeof s !== 'object') return 0;
    const t = dayKey();
    return (s.last === t || s.last === prevDay(t)) ? (Number(s.n) || 0) : 0;
  };
  const rankFor = n => n >= 30 ? 'High Roller Chump' : n >= 14 ? 'Coin Collector' : n >= 7 ? 'Street Smart' : n >= 3 ? 'Hustler' : 'Rookie';
  const restricted = c => { const p = profile(); if (!p || !DATA) return false; if (DATA.states.restricted?.includes(p.state)) return true; return !!(c && Array.isArray(c.restricted) && c.restricted.includes(p.state)); };

  /* ---------- visuals ---------- */
  const COLORS = ['#ff3fb4', '#2d8cff', '#8b3dff', '#ff7a00', '#14b86a', '#e0306b', '#0fb5c9', '#c9a100', '#6b46ff', '#ff4d4d'];
  const monoColor = id => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const a = COLORS[h % COLORS.length], b = COLORS[(h >>> 4) % COLORS.length]; return `linear-gradient(135deg,${a},${b === a ? '#22094a' : b})`; };
  const initials = n => n.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const mono = c => `<span class="mono" style="background:${monoColor(c.id)}" aria-hidden="true">${esc(initials(c.name))}</span>`;
  const logoSrc = c => {
    const raw = String(c.logo || c.icon || c.favicon || '').trim();
    if (!raw || /^https?:/i.test(raw) || raw.includes('..')) return '';
    return raw;
  };
  const logoMark = (c, cls = 'logo') => {
    const src = logoSrc(c);
    if (!src) return `<span class="${cls}" style="background:${monoColor(c.id)}" aria-hidden="true">${esc(initials(c.name))}</span>`;
    return `<span class="${cls}" style="background:${monoColor(c.id)}"><img src="${esc(src)}" alt="" width="28" height="28" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${esc(initials(c.name))}'}))"></span>`;
  };
  const ratingTag = r => r ? `<span class="tag ${r === 'High' ? 'hi' : r === 'Med' ? 'med' : 'lo'}">${r === 'Med' ? 'Medium' : esc(r)} daily</span>` : '';
  const isNew = c => c.isNew || (c.added && (Date.now() - new Date(c.added + 'T12:00:00Z')) < 14 * 864e5);
  /* A pin of 1 sits first. Blank pins keep the affiliate-first order. */
  const pinRank = c => { const n = Number(c && c.pin); return Number.isFinite(n) && n > 0 ? n : 1000; };
  const featuredFirst = extra => (a, b) => (b.hasAffiliate - a.hasAffiliate) || (pinRank(a) - pinRank(b)) || extra(a, b);
  function toast(msg) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800); }

  /* ---------- shell: nav + footer + ticker ---------- */
  const FLAME = '<svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 11 11c0-4 1-6.5 1-9z"/></svg>';
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
    school: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/></svg>',
    casinos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="16" cy="16" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
    drops: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  };
  function shell() {
    const page = document.body.dataset.page;
    const p = profile(); const s = streak();
    const nav = [['/', 'home', 'Home'], ['school.html', 'school', 'School'], ['casinos.html', 'casinos', 'Social Games'], ['drops.html', 'drops', 'Drops'], ['bonus-links.html', 'bonuslinks', 'Offer Links'], ['partner.html#sponsors', 'partner', 'Sponsors & Partners']];
    const cur = k => page === k ? ' aria-current="page"' : '';
    $('#top').innerHTML = `<div class="wrap">
      <a class="brand" href="/" aria-label="Chump Change home"><img src="${MASCOT}" alt="" width="40" height="40"><b><span class="c1">CHUMP</span><span class="c2">CHANGE</span></b></a>
      <nav class="topnav" aria-label="Main">${nav.map(([h, k, l]) => `<a href="${h}"${cur(k)}>${l}</a>`).join('')}</nav>
      <a class="me-chip" href="/#profile">${p ? `<span class="flame">${FLAME}${s}</span>${esc(p.name)}` : 'Create profile'}</a></div>`;
    $('#bot').innerHTML = `
      <a href="/"${cur('home')}>${ICONS.home}<span>Home</span></a>
      <a href="school.html"${cur('school')}>${ICONS.school}<span>School</span></a>
      <a class="mid" href="drops.html" aria-label="Today's drops"><img src="${MASCOT}" alt=""><span>Drops</span></a>
      <a href="casinos.html"${cur('casinos')}>${ICONS.casinos}<span>Games</span></a>
      <a href="/#profile"${page === 'profile' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/></svg><span>Me</span></a>`;
    $('#foot').innerHTML = `<div class="wrap">
      <div><b>Chump Change</b> is an independent directory of free-to-play social games offers. We're not a gaming operator and never handle your money or coins. Many links are affiliate or invite links marked <b>Sponsored</b>; we may earn a commission at no cost to you. It never changes the offer you get.</div>
      <div class="row"><a class="tg" href="${TG}" target="_blank" rel="noopener">Join the Telegram for drops</a></div>
      <section class="foot-sponsor card glow" aria-labelledby="footSponsorH">
        <div><div class="kicker">Partner with us</div><h2 id="footSponsorH" class="foot-h">Buy a sponsor spot or become an affiliate</h2>
        <p>Social games brands, streamers, and creators: sponsor a spot on Chump Change or partner with us as an affiliate.</p></div>
        <a class="pill orange sm" href="partner.html#sponsors">Sponsors &amp; Partners</a>
      </section>
      <nav class="foot-legal" aria-labelledby="footLegalH">
        <h2 id="footLegalH" class="foot-h">Legal</h2>
        <ul>
          <li><a href="privacy.html">Privacy Policy</a></li>
          <li><a href="partner.html#disclosure">Affiliate Disclosure</a></li>
          <li><a href="partner.html#sponsors">Sponsors &amp; Partners</a></li>
          <li><a href="partner.html#legal">Terms &amp; Disclaimer</a></li>
        </ul>
      </nav>
      <section class="foot-notice" aria-label="Sweepstakes legal notice">
        <div class="foot-badges"><span>18+ (21+ where required)</span><span>No Purchase Necessary</span><span>Void Where Prohibited</span><span>Sweepstakes Entertainment Only</span><span><a href="partner.html#disclosure">Affiliate Disclosure</a></span><span>Responsible Play</span></div>
        <p><b>No purchase necessary.</b> A purchase will not increase your chances of winning. You must be 18+ (21+ where required). Void where prohibited. Social sweepstakes sites are not available in ${esc((DATA?.states.restricted || []).join(', '))}, and rules change often. Always read each site's sweepstakes rules.</p>
        <p><b>Sweepstakes entertainment only.</b> Play for fun, not for rent money. Need help? Call or text <b>1-800-522-4700</b>.</p>
        <p><b>Affiliate disclosure:</b> some links are affiliate or referral links marked Sponsored. We may earn a commission at no cost to you. <a href="partner.html#disclosure">Read the full disclosure</a>.</p>
      </section>
      <div class="row"><a href="mailto:cassie@chumpchange.win">Contact: Cassie &middot; cassie@chumpchange.win</a></div>
      <div>Offers checked nightly at 1 AM Central${DATA?.updated ? ` &middot; last check ${esc(DATA.updated)}` : ''}. &copy; ${new Date().getFullYear()} Chump Change &middot; ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: TZ })}</div></div>`;
    mountBackToTop();
    const tk = $('#ticker');
    if (tk && DATA) {
      const items = DATA.list.filter(c => c.sc > 0).sort(featuredFirst((a, b) => b.sc - a.sc)).slice(0, 12)
        .map(c => `<span><b>${esc(c.signup)}</b>${esc(c.name)} free sign-up offer</span>`).join('');
      tk.innerHTML = `<div class="ticker-track" aria-hidden="true">${items}${items}</div><span class="sr-only">Top free sign-up offers scroll here.</span>`;
    }
  }

  // Betzy's wording exception applies only on Betzy's own page.
  const noteText = c => {
    const note = String(c.note || '');
    const own = c.id === 'betzy' && document.body.dataset.page === 'bonus' && location.pathname.endsWith('/bonus/betzy.html');
    return own ? note : note.replace(/social sweepstakes casino/ig, m => (m[0] === 'S' ? 'S' : 's') + 'ocial sweepstakes site');
  };
  /* ---------- casino card ---------- */
  function redemption(c, key) {
    const r = c.redeem && typeof c.redeem === 'object' ? c.redeem : {};
    const valid = v => v && String(v).trim() !== '' && String(v).trim() !== '-';
    const verified = key !== 'crypto' && valid(r[key]) ? r[key] : '';
    const v = verified || (valid(c[key]) ? c[key] : '');
    if (!v) return '';
    if (/\$|\bUSD\b|\bdollars?\b/i.test(String(v))) return 'See official site';
    if (verified || v === 'See official site') return String(v);
    return `from ${v}`;
  }
  function redemptionCard(c) {
    const v = redemption(c, 'cash');
    if (!v) return 'Free to join';
    return v === 'See official site' ? 'Check official site for redemption minimum' : `Redemption minimum: ${v.replace(/^from /, '')}`;
  }

  function casinoCard(c, opts = {}) {
    const blocked = restricted(c);
    return `<article class="cc${c.hasAffiliate ? ' feat' : ' no-aff'}">
      ${mono(c)}
      <div><h3>${esc(c.name)} ${isNew(c) ? '<span class="tag new">New</span>' : ''}</h3>
        <div class="meta">${c.sponsored ? '<span class="tag sp">Sponsored</span>' : ''}${ratingTag(c.dailyRating)}${c.speed ? `<span class="tag lo">${esc(c.speed)} redeem</span>` : ''}${c.age && /21\+/.test(c.age) ? '<span class="tag lo">21+</span>' : ''}</div></div>
      <div class="bon"><div><small>Sign-up offer</small><b>${esc(c.signup)}</b></div><div><small>Daily offer</small><b>${esc(c.dailyAmt || 'Check site')}</b></div></div>
      <div class="act"><span class="info">${esc(redemptionCard(c))}</span>
        ${blocked ? '<span class="tag lo">Not in your state</span>' : c.linkDown ? '<span class="tag lo">Link down</span>' : `<a class="pill sm ${c.hasAffiliate ? 'blue' : 'grey'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">Claim</a>`}</div>
      ${opts.more ? `<details class="more"><summary>More about ${esc(c.name)}</summary><dl>
        ${c.note ? `<dt>Note</dt><dd>${esc(noteText(c))}</dd>` : ''}${c.parent ? `<dt>Owner</dt><dd>${esc(c.parent)}</dd>` : ''}
        ${redemption(c, 'gift') ? `<dt>Gift cards</dt><dd>${esc(redemption(c, 'gift'))}</dd>` : ''}${redemption(c, 'crypto') ? `<dt>Crypto</dt><dd>${esc(redemption(c, 'crypto'))}</dd>` : ''}
        ${c.vip ? `<dt>VIP</dt><dd>${esc(c.vip)}</dd>` : ''}</dl></details>` : ''}
    </article>`;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-claim]'); if (!a) return;
    trackClick(a.dataset.claim, document.body.dataset.page); markClaim(a.dataset.claim); toast('Nice. Marked as claimed today.');
    if (window.__rerender) setTimeout(window.__rerender, 50);
  });

  /* ---------- feed (timeline) ---------- */
  const TYPE = { spins: ['Free spins', 't-spins'], daily: ['Daily offer', 't-daily'], nodeposit: ['Free sign-up', 't-nodeposit'], promo: ['Promo', 't-promo'], new: ['New site', 't-new'] };
  function feedHTML(limit) {
    const items = [...DATA.drops].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, limit || 999);
    if (!items.length) return '<div class="empty">No drops posted yet today. The 1 AM check posts the first batch.</div>';
    let last = ''; let out = '';
    for (const d of items) {
      if (d.date !== last) { out += `<div class="day-sep">${prettyDay(d.date)}</div>`; last = d.date; }
      const c = DATA.byId[d.casino]; const [label, cls] = TYPE[d.type] || TYPE.promo;
      out += `<div class="post ${cls}"><img src="${MASCOT}" alt="" width="44" height="44">
        <div><div class="who"><b>Chump Bot</b><span class="tag ${d.type === 'spins' ? 'new' : 'sp'}">${label}</span><time>${prettyTime(d.time)} CT</time></div>
        <div class="msg"><h3>${esc(c ? c.name : d.title || 'Drop')}</h3><p>${esc(d.text)}</p>
        ${c && !restricted(c) && !c.linkDown ? `<a class="pill sm ${c.hasAffiliate ? 'blue' : 'grey'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">Grab it</a>` : ''}</div></div></div>`;
    }
    return out;
  }

  /* ---------- pages ---------- */
  const pages = {};

  pages.home = () => {
    const L = DATA.list; const nd = L.filter(c => c.sc > 0); const daily = L.filter(c => c.dailyRating);
    const totalSc = nd.reduce((a, c) => a + c.sc, 0);
    $('#stats').innerHTML = `<div class="stat"><b>${L.length}</b><span>social game sites</span></div><div class="stat"><b>${Math.round(totalSc)}</b><span>free SC at sign-up</span></div><div class="stat"><b>${daily.length}</b><span>daily offers</span></div>`;
    $('#feedPreview').innerHTML = feedHTML(3);
    const top = [...L].sort(featuredFirst((a, b) => b.sc - a.sc)).slice(0, 4);
    $('#topList').innerHTML = top.map(c => casinoCard(c)).join('');
    renderProfile();
  };

  function renderProfile() {
    const box = $('#profileBox'); const p = profile();
    if (!p) {
      const opts = ['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
      box.innerHTML = `<div class="kicker">Step 1</div><h2 class="sec">Create your Chump profile</h2>
        <p class="sub">Free. Track your daily streak, tick off offers, and get drop alerts by email.</p>
        <form id="profForm" novalidate>
          <div class="field"><label for="pfName">Nickname</label><input id="pfName" maxlength="24" placeholder="BigChump" autocomplete="nickname" required></div>
          <div class="field"><label for="pfEmail">Email</label><input id="pfEmail" type="email" placeholder="you@email.com" autocomplete="email" required></div>
          <div class="field"><label for="pfState">Your state</label><select id="pfState" required><option value="">Choose your state</option>${opts.map(s => `<option>${s}</option>`).join('')}</select></div>
          <input type="checkbox" id="pfBotcheck" name="botcheck" style="display: none;" tabindex="-1" aria-hidden="true">
          <label class="check"><input type="checkbox" id="pfAge" required> I'm 18+ (21+ where required) and I'll play for fun.</label>
          <div class="err" id="pfErr" role="alert"></div>
          <button class="pill lime block" type="submit">Create my free profile</button>
          <p class="fine">We'll email daily drops. Unsubscribe anytime. Your streak saves on this device.</p>
        </form>`;
      let sending = false;
      const form = $('#profForm');
      form.addEventListener('submit', async e => {
        e.preventDefault();
        if (sending) return;
        const name = $('#pfName', form).value.trim(), email = $('#pfEmail', form).value.trim(), state = $('#pfState', form).value, age = $('#pfAge', form).checked;
        const err = !name ? 'Pick a nickname.' : !/^\S+@\S+\.\S+$/.test(email) ? 'That email looks off.' : !state ? 'Choose your state so we only show sites that work for you.' : !age ? 'You need to be 18+ (21+ where required).' : '';
        $('#pfErr', form).textContent = err; if (err) return;
        const button = $('button[type="submit"]', form);
        sending = true;
        button.disabled = true;
        const fd = new FormData(); fd.append('EMAIL', email); fd.append('FIRSTNAME', name); fd.append('email_address_check', ''); fd.append('locale', 'en');
        const confirmed = async (url, options) => {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 20000);
          try {
            const response = await fetch(url, { ...options, signal: controller.signal });
            if (!response.ok || response.type === 'opaque') return false;
            const data = await response.json();
            return !!data && (data.success === true || (url !== 'https://api.web3forms.com/submit' && data.success === 'true'));
          } catch { return false; }
          finally { clearTimeout(timer); }
        };
        const results = await Promise.all([
          confirmed(BREVO + '?isAjax=1', { method: 'POST', body: fd, mode: 'cors' }),
          confirmed('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({
              access_key: WEB3FORMS_ACCESS_KEY,
              subject: 'New Chump Change signup',
              name,
              email,
              page: location.origin + location.pathname,
              botcheck: $('#pfBotcheck', form).checked
            })
          })
        ]);
        if (results.some(Boolean)) {
          store.set('cc_profile', { name, email, state, created: dayKey() });
          shell(); renderProfile(); toast(`Welcome to the crew, ${name}.`);
        } else {
          $('#pfErr', form).textContent = 'We could not confirm your signup. Please try again.';
          sending = false;
          button.disabled = false;
        }
      });
      return;
    }
    const s = streak(); const today = claimsFor(dayKey()).length; const dailyN = DATA.list.filter(c => c.dailyRating).length;
    const lessons = store.get('cc_lessons', []).length; const blocked = restricted();
    const next = s >= 30 ? 30 : s >= 14 ? 30 : s >= 7 ? 14 : s >= 3 ? 7 : 3;
    box.innerHTML = `<div class="prof-head"><img class="avatar" src="${MASCOT}" alt="">
        <div><h3>${esc(p.name)}</h3><span class="rank">${rankFor(s)}</span><div class="sub" style="font-size:13px;margin-top:4px">${esc(p.state)} · member since ${esc(p.created)}</div></div></div>
      <div class="stats"><div class="stat"><b>${FLAME}${s}</b><span>day streak</span></div><div class="stat"><b>${today}</b><span>claimed today</span></div><div class="stat"><b>${lessons}/8</b><span>lessons</span></div></div>
      <div style="margin-top:14px;font-size:14px;font-weight:700">Next rank at a ${next}-day streak</div><div class="bar"><i style="width:${Math.min(100, s / next * 100)}%"></i></div>
      ${blocked ? `<div class="warn">Heads up: social sweepstakes sites are restricted in ${esc(p.state)}, so claim buttons are turned off for you. You can still learn in Rookie School.</div>` : ''}
      <div class="row" style="margin-top:16px"><a class="pill orange sm" href="drops.html">Claim today's ${dailyN} daily offers</a><button class="ghost" id="pfEdit" type="button">Edit</button></div>`;
    $("#pfEdit").onclick = () => { store.set("cc_profile", null); shell(); renderProfile(); };
  }


  const CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const dash = v => (v == null || v === '' || v === '-' ? '—' : String(v));
  const speedLabel = s => {
    const v = String(s || '').trim();
    if (!v) return '';
    if (/^instant$/i.test(v)) return 'INSTANT';
    if (/^fast$/i.test(v)) return 'FAST';
    if (/^normal$/i.test(v) || /^med$/i.test(v)) return 'MED';
    if (/^slow$/i.test(v)) return 'SLOW';
    return v.toUpperCase();
  };
  const speedClass = s => {
    const lab = speedLabel(s);
    return lab === 'INSTANT' ? 'instant' : lab === 'FAST' ? 'fast' : lab === 'MED' ? 'med' : lab === 'SLOW' ? 'slow' : '';
  };
  const claimBtn = c => {
    if (c.inactive) return `<span class="claim-off">${c.excluded ? 'Excluded' : 'Closed'}</span>`;
    if (restricted(c)) return '<span class="claim-off">No state</span>';
    if (c.linkDown || !c.link) return '<span class="claim-off">Link down</span>';
    return `<a class="claim-pill${c.hasAffiliate ? '' : ' no-aff'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">Claim</a>`;
  };
  function detailBlock(c) {
    const extras = Array.isArray(c.extraInvites) ? c.extraInvites.filter(x => x && x.url) : [];
    const redeem = c.redeem && typeof c.redeem === 'object' ? c.redeem : null;
    return `<div class="dir-details">${c.bonusPage ? `<p><a href="bonus/${esc(c.id)}.html">${esc(c.name)} offer page</a></p>` : ''}<dl>
      <dt>Sign-up offer</dt><dd>${esc(c.signup)}</dd>
      ${c.dailyAmt ? `<dt>Daily offer</dt><dd>${esc(c.dailyAmt)}</dd>` : ''}
      ${c.age ? `<dt>Age</dt><dd>${esc(c.age)}</dd>` : ''}
      ${Array.isArray(c.restricted) && c.restricted.length ? `<dt>Not available in</dt><dd>${esc(c.restricted.join(', '))}</dd>` : ''}
      ${c.note ? `<dt>Note</dt><dd>${esc(noteText(c))}</dd>` : ''}
      ${c.parent ? `<dt>Parent</dt><dd>${esc(c.parent)}</dd>` : ''}
      ${c.loc ? `<dt>Located</dt><dd>${esc(c.loc)}</dd>` : ''}
      ${redemption(c, 'cash') ? `<dt>Prize redeem</dt><dd>${esc(redemption(c, 'cash'))}</dd>` : ''}
      ${redemption(c, 'gift') ? `<dt>Gift cards</dt><dd>${esc(redemption(c, 'gift'))}</dd>` : ''}
      ${redemption(c, 'crypto') ? `<dt>Crypto</dt><dd>${esc(redemption(c, 'crypto'))}</dd>` : ''}
      ${c.vip ? `<dt>VIP</dt><dd>${esc(c.vip)}${c.vipGC ? ' · Gold Coins can level VIP' : ''}</dd>` : ''}
      ${c.promo ? `<dt>Promo value</dt><dd>${esc(c.promo)}</dd>` : ''}
      ${c.speed ? `<dt>Redeem speed</dt><dd>${esc(c.speed)}${c.slow != null && c.slow !== '' ? ` · ${esc(c.slow)}% say redemptions are slow` : ''}</dd>` : ''}
      ${redeem?.speed ? `<dt>Verified speed</dt><dd>${esc(redeem.speed)}</dd>` : ''}
      ${c.sponsored ? '<dt>Link</dt><dd>Sponsored affiliate link</dd>' : ''}
      ${c.inactive ? `<dt>Status</dt><dd>${c.excluded ? 'Removed from the public list' : 'Closed to new sign-ups'}</dd>` : ''}
      ${c.url ? `<dt>Official site</dt><dd><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url)}</a></dd>` : ''}
      ${extras.map(x => `<dt>${esc(x.label || 'Extra invite')}</dt><dd><a href="${esc(x.url)}" target="_blank" rel="sponsored noopener">${esc(x.url)}</a></dd>`).join('')}
    </dl></div>`;
  }
  function casinoLine(c, simple) {
    const tier = c.t ? `<span class="rank ${esc(c.t)}">${esc(c.t)}</span>` : '<span class="rank na">—</span>';
    const welcome = c.w && c.w !== '-' ? c.w : (c.sc ? `${c.sc} SC` : '—');
    const daily = c.dailyAmt || c.dailyRating || '';
    const speed = c.speed ? speedLabel(c.speed) : '';
    return `<article class="cc-row${simple ? ' simple' : ''}${c.inactive ? ' inactive' : ''}${c.hasAffiliate ? ' feat' : ' no-aff'}" data-id="${esc(c.id)}">
      <div class="cc-line" data-expand="${esc(c.id)}" role="button" tabindex="0" aria-expanded="false">
        ${logoMark(c)}
        <span class="nm">${esc(c.name)}${isNew(c) ? ' <span class="newtag">NEW</span>' : ''}</span>
        <span class="bonus">${esc(welcome)}</span>
        ${simple ? '' : `<span class="meta">${esc([daily, speed].filter(Boolean).join(' · ') || '—')}</span>`}
        ${tier}
        ${CHEV}
      </div>
      ${claimBtn(c)}
      ${detailBlock(c)}</article>`;
  }

  pages.casinos = () => {
    const params = new URLSearchParams(location.search);
    const state = { q: '', f: params.get('f') || 'all', sort: 'best', view: store.get('cc_view', 'detailed') === 'simple' ? 'simple' : 'detailed' };
    if ($('#filter') && [...$('#filter').options].some(o => o.value === state.f)) $('#filter').value = state.f;
    const syncView = () => $$('.view-toggle [data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === state.view));
    const source = () => state.f === 'inactive' ? DATA.directory.filter(c => c.inactive) : state.f === 'all' ? DATA.directory : DATA.directory.filter(c => !c.inactive);
    const render = () => {
      let L = source().filter(c => {
        if (state.q && !c.name.toLowerCase().includes(state.q) && !String(c.id).includes(state.q)) return false;
        if (state.f === 'all' || state.f === 'inactive') return true;
        return (state.f === 'nodeposit' && c.sc > 0) || (state.f === 'daily' && c.dailyRating) || (state.f === 'high' && c.dailyRating === 'High') || (state.f === 'new' && isNew(c)) || (state.f === 'sponsored' && c.sponsored) || (state.f === 'instant' && /^instant$/i.test(c.speed || ''));
      });
      const rv = r => ({ High: 3, Med: 2, Low: 1 }[r] || 0);
      const tv = t => ({ S: 4, A: 3, B: 2, C: 1 }[t] || 0);
      const sv = s => ({ Instant: 4, Fast: 3, Normal: 2, Slow: 1 }[s] || 0);
      const bySort = state.sort === 'sc' ? (a, b) => b.sc - a.sc : state.sort === 'daily' ? (a, b) => rv(b.dailyRating) - rv(a.dailyRating) || b.sc - a.sc : state.sort === 'az' ? (a, b) => a.name.localeCompare(b.name)
        : state.sort === 'tier' ? (a, b) => tv(b.t) - tv(a.t) || a.name.localeCompare(b.name)
        : state.sort === 'speed' ? (a, b) => sv(b.speed) - sv(a.speed) || a.name.localeCompare(b.name)
        : featuredFirst((a, b) => rv(b.dailyRating) - rv(a.dailyRating) || b.sc - a.sc);
      L.sort((a, b) => (a.inactive - b.inactive) || (b.hasAffiliate - a.hasAffiliate) || bySort(a, b));
      const total = source().length;
      $('#count').textContent = `Showing ${L.length} of ${total} social games sites`;
      if (!L.length) { $('#clist').innerHTML = '<div class="empty">No sites match that. Try another filter.</div>'; return; }
      $('#clist').innerHTML = L.map(c => casinoLine(c, state.view === 'simple')).join('');
    };
    syncView();
    $('#q').addEventListener('input', e => { state.q = e.target.value.trim().toLowerCase(); render(); });
    $('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
    $('#filter').addEventListener('change', e => { state.f = e.target.value; render(); });
    $('.view-toggle').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; state.view = b.dataset.view; store.set('cc_view', state.view); syncView(); render(); });
    $('#clist').addEventListener('click', e => {
      if (e.target.closest('[data-claim]')) return;
      const btn = e.target.closest('[data-expand]'); if (!btn) return;
      const item = btn.closest('.cc-row'); if (!item) return;
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    render();
  };

  /* ---------- drops page ---------- */
  const dropLink = (c, label) => c && !restricted(c) && !c.linkDown && !c.inactive
    ? `<a class="pill sm ${c.hasAffiliate ? 'blue' : 'grey'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">${label}</a>` : '';
  const sponsorTag = c => c && c.sponsored ? '<span class="tag sp">Sponsored</span>' : '';
  const dropName = (d, c) => esc(c ? c.name : d.title || 'Drop');
  const dropText = d => String(d.text || '').replace(/^Daily login is live:\s*/i, '').replace(/\.$/, '');
  function ticketHTML(d) {
    const c = DATA.byId[d.casino]; const [label, cls] = TYPE[d.type] || TYPE.promo;
    return `<article class="tk ${cls}">
      ${c ? mono(c) : `<img class="mono" src="${MASCOT}" alt="">`}
      <div class="tk-body"><div class="tk-meta"><b>${label}</b><time>${prettyTime(d.time)} CT</time></div>
        <h3>${dropName(d, c)}</h3><p>${esc(dropText(d))}</p>${sponsorTag(c)}</div>
      <div class="tk-stub">${dropLink(c, 'Grab it') || '<span class="tag lo">Not available</span>'}</div></article>`;
  }
  function dropsFeed(items) {
    if (!items.length) return '<div class="empty">No drops posted yet today. The 1 AM check posts the first batch.</div>';
    const days = [...new Set(items.map(d => d.date))];
    const day = k => `<div class="day-sep">${prettyDay(k)}</div>${items.filter(d => d.date === k).map(ticketHTML).join('')}`;
    const old = items.filter(d => !days.slice(0, 2).includes(d.date));
    return days.slice(0, 2).map(day).join('') + (old.length ? `<details class="tk-old"><summary>Earlier drops (${old.length})</summary>${days.slice(2).map(k => `<div class="day-sep">${prettyDay(k)}</div>${items.filter(d => d.date === k).map(d => `<div class="tk-line"><b>${dropName(d, DATA.byId[d.casino])}</b><span>${esc(dropText(d))}</span></div>`).join('')}`).join('')}</details>` : '');
  }
  const untilReset = () => {
    const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number);
    const left = 1440 - h * 60 - m; return `${Math.floor(left / 60)}h ${left % 60}m`;
  };
  function mountPicker(pool) {
    const reels = $$('#slotReels .dp-reel'), out = $('#slotResult'), btn = $('#slotSpin');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const all = pool(); let busy = false, lastId = '';
    const face = c => c ? mono(c) : `<img src="${MASCOT}" alt="">`;
    reels.forEach(r => { r.innerHTML = face(null); });
    if (restricted()) { btn.disabled = true; out.textContent = 'Claim buttons are off in your state.'; return; }
    btn.addEventListener('click', () => {
      if (busy) return;
      const done = claimsFor(dayKey());
      const left = pool().filter(c => !done.includes(c.id) && !c.linkDown);
      if (!left.length) { out.textContent = "You've claimed every one today. Go outside, Chump."; return; }
      const fresh = left.length > 1 ? left.filter(c => c.id !== lastId) : left;
      const win = fresh[Math.floor(Math.random() * fresh.length)]; lastId = win.id; busy = true; btn.disabled = true;
      out.textContent = '';
      const stop = (r, i) => { r.classList.remove('go'); r.innerHTML = face(win); r.classList.add('hit');
        if (i < reels.length - 1) return;
        out.innerHTML = `<div><b>${esc(win.name)}</b><span>${esc(win.dailyAmt)}</span>${sponsorTag(win)}</div>${dropLink(win, 'Claim')}`;
        btn.textContent = 'Pick another'; btn.disabled = false; busy = false; };
      reels.forEach((r, i) => {
        r.classList.remove('hit'); if (calm) return stop(r, i);
        r.classList.add('go'); let n = i;
        const t = setInterval(() => { r.innerHTML = face(all[(n += 3) % all.length]); }, 90);
        setTimeout(() => { clearInterval(t); stop(r, i); }, 700 + i * 350);
      });
    });
  }

  pages.drops = () => {
    const items = [...DATA.drops].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const lead = items.find(d => d.date === items[0]?.date && d.type !== 'daily') || items[0];
    $('#feed').innerHTML = dropsFeed(items.filter(d => d !== lead));
    if (lead) {
      const c = DATA.byId[lead.casino]; const [label] = TYPE[lead.type] || TYPE.promo;
      $('#dpHeadline').innerHTML = `<div class="tk-meta"><b>${label}</b><time>${prettyDay(lead.date)}, ${prettyTime(lead.time)} CT</time></div>
        <h2 class="display">${dropName(lead, c)}</h2><p>${esc(dropText(lead))}</p>${dropLink(c, 'Grab this drop')}${sponsorTag(c)}`;
    } else $('#dpHeadline').hidden = true;
    const facts = () => { const s = streak(); $('#dpFacts').innerHTML = `<span>Resets in <b>${untilReset()}</b></span>${s ? `<span>${FLAME}<b>${s}</b> day streak</span>` : ''}`; };
    facts(); setInterval(facts, 30000);
    mountPicker(() => DATA.list.filter(c => c.dailyRating));
    let wasDone = null;
    const st = { f: 'all' };
    const render = () => {
      const done = claimsFor(dayKey());
      const all = DATA.list.filter(c => c.dailyRating).sort(featuredFirst((a, b) => ({ High: 3, Med: 2, Low: 1 }[b.dailyRating] - { High: 3, Med: 2, Low: 1 }[a.dailyRating]) || a.name.localeCompare(b.name)));
      const L = all.filter(c => st.f === 'all' || (st.f === 'left' && !done.includes(c.id)) || (st.f === 'High' && c.dailyRating === 'High'));
      const n = all.filter(c => done.includes(c.id)).length;
      $('#clCount').textContent = `${n} / ${all.length}`; $('#clBar').style.width = `${all.length ? n / all.length * 100 : 0}%`;
      const full = all.length > 0 && n === all.length;
      if (full && wasDone === false) toast('Clean sweep. Every daily claimed.');
      wasDone = full; $('#checklist').classList.toggle('full', full); facts();
      const blocked = restricted();
      $('#clList').innerHTML = L.map(c => { const d = done.includes(c.id); const b = blocked || restricted(c); return `<div class="cl${d ? ' done' : ''}${c.hasAffiliate ? ' feat' : ' no-aff'}">
        <input type="checkbox" ${d ? 'checked' : ''} data-tick="${esc(c.id)}" aria-label="Claimed ${esc(c.name)} today">${mono(c)}
        <div><div class="cl-name">${esc(c.name)}</div><div class="cl-amt">${esc(c.dailyAmt)}</div></div>
        ${b || c.linkDown ? '' : `<a class="pill sm ${c.hasAffiliate ? (d ? 'purple' : 'blue') : 'grey'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">${d ? 'Again' : 'Claim'}</a>`}</div>`; }).join('') || '<div class="empty">All done. Come back tomorrow, chump.</div>';
    };
    window.__rerender = render;
    $('#clList').addEventListener('change', e => { const t = e.target.closest('[data-tick]'); if (!t) return; t.checked ? markClaim(t.dataset.tick) : unmarkClaim(t.dataset.tick); render(); shell(); });
    $('#clFilter').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; st.f = b.dataset.f; $$('#clFilter .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
    render();
  };

  pages.school = () => {
    const read = new Set(store.get('cc_lessons', []));
    const paint = () => { $$('.lesson').forEach(l => l.classList.toggle('read', read.has(l.id)));
      $('#schoolCount').textContent = `${read.size} of 8 lessons done`; $('#schoolBar').style.width = `${read.size / 8 * 100}%`; };
    $$('.lesson').forEach(l => l.addEventListener('toggle', () => { if (l.open) { read.add(l.id); store.set('cc_lessons', [...read]); paint(); } }));
    paint();
    const answers = {};
    $$('.quiz .q').forEach(q => q.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || q.dataset.done) return; q.dataset.done = 1;
      const ok = b.dataset.ok === '1'; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $('button[data-ok="1"]', q).classList.add('right');
      answers[q.dataset.q] = ok;
      if (Object.keys(answers).length === $$('.quiz .q').length) {
        const score = Object.values(answers).filter(Boolean).length; const box = $('#badge');
        box.innerHTML = score === $$('.quiz .q').length ? `<div class="display grad-lime" style="font-size:28px">Certified Not-a-Chump</div><p class="sub">Perfect score. Badge saved to your profile.</p>`
          : `<div class="display grad-gold" style="font-size:24px">${score} / ${$$('.quiz .q').length}</div><p class="sub">Not bad. Reread the lessons and run it back.</p><button class="ghost" onclick="location.reload()">Try again</button>`;
        box.classList.add('show'); if (score === $$('.quiz .q').length) store.set('cc_badge', true);
      }
    }));
  };

  /* Bonus pages are static. Hide the claim button when the visitor's saved state is restricted. */
  pages.bonuslinks = () => {
    if (!restricted()) return;
    for (const box of $$('[data-claim-box]')) box.innerHTML = '<span class="tag lo">Not in your state</span>';
  };

  pages.bonus = () => {
    const box = $('[data-claim-box]');
    if (box && restricted()) box.innerHTML = '<span class="tag lo">Not in your state</span>';
  };

  function mountBackToTop() {
    let btn = $('.to-top');
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'to-top';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Back to top');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
      btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
      document.body.append(btn);
      const onScroll = () => btn.classList.toggle('show', window.scrollY > 280);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* ---------- boot ---------- */
  load().then(() => {
    try { shell(); } catch (err) { try { console.error(err); } catch {} }
    try { pages[document.body.dataset.page]?.(); } catch (err) {
      try { console.error(err); } catch {}
      const box = document.getElementById('clist');
      if (box && !box.querySelector('.cc-row')) box.innerHTML = '<div class="empty">The site list could not load. Pull down to refresh.</div>';
    }
  }).catch(err => {
    try { console.error(err); } catch {}
    const box = document.getElementById('clist');
    if (box) box.innerHTML = '<div class="empty">The site list could not load. Pull down to refresh.</div>';
  });
})();
