/* Chump Change — shared app logic. Reads the same data/*.json files the nightly 1 AM job updates. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = new URL('.', document.currentScript.src);
  const TZ = 'America/Chicago';
  const TG = 'https://t.me/chumpchange_win';
  const BREVO = 'https://e62230fb.sibforms.com/v2/serve/MUIFANHfSfizc7D9NFluEH9bFm5YSnXITM5FRcqjB9JdY8ki7xVSRFh3FGB6RMDr4cEyXQ3T0xU-sfXHdj-wSQYSJ3otkeS76JOMXbZxzI1zhUhx7SQHSzrRo8zdcLSb8VOLTqw9JXjVkhfG7ncu473vAl3vzsq6Yg9Qe8Rf70VQfnLGcqhK_zRKJs_KoAwIxwCmhHb4GKE1gujlHQ==';

  /* ---------- storage (safe) ---------- */
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { mem[k] = v; } }
  };

  /* ---------- dates in Central ---------- */
  const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const prevDay = k => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
  const prettyDay = k => { const t = dayKey(); if (k === t) return 'Today'; if (k === prevDay(t)) return 'Yesterday';
    return new Date(k + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  const prettyTime = hm => { const [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`; };

  /* ---------- data ---------- */
  const getJSON = u => fetch(u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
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
  async function load() {
    if (DATA) return DATA;
    const [casinos, daily, meta, states, drops, spotlight, site, excludes, health] = await Promise.all(
      ['casinos', 'daily', 'casinos-meta', 'states', 'drops', 'spotlight', 'site', 'excludes', 'link-health'].map(n => getJSON(new URL(`data/${n}.json`, BASE).href)));
    const dmap = Object.fromEntries((daily?.casinos || []).map(c => [c.id, c]));
    const added = meta?.added || {};
    const ex = excludedSets(excludes);
    const list = (casinos || []).filter(c => c && c.id && !c.closedToNew && !ex.ids.has(c.id) && !ex.names.has(normName(c.id)) && !ex.names.has(normName(c.n))).map(c => {
      const d = dmap[c.id] || {};
      const rating = d.daily || c.daily || null;
      const aff = String(c.affiliate || '').trim();
      const official = String(c.url || '').trim();
      const affDead = urlDead(health, aff);
      const officialDead = urlDead(health, official);
      let link = official, sponsored = false, linkDown = false;
      if (aff && !affDead) { link = aff; sponsored = true; }
      else if (official && !officialDead) { link = official; sponsored = false; }
      else { link = aff || official; linkDown = true; }
      return {
        ...c,
        name: c.n || c.id,
        signup: c.w && c.w !== '-' ? c.w : (c.sc ? `${c.sc} SC` : 'See site'),
        sc: Number(d.sc ?? c.sc ?? 0) || 0,
        dailyRating: rating && rating !== 'None' ? rating : null,
        dailyAmt: d.dailyAmt || (rating && rating !== 'None' ? `${rating} daily freebie` : null),
        dailySc: Number(d.dailySc || 0),
        link, sponsored, linkDown,
        added: added[c.id] || null,
      };
    });
    mountGoat(site);
    DATA = { list, byId: Object.fromEntries(list.map(c => [c.id, c])), daily, states: states || { restricted: [] }, drops: drops?.items || [], spotlight, updated: daily?.updated };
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
  const profile = () => store.get('cc_profile', null);
  const claimsFor = k => store.get('cc_claims_' + k, []);
  function markClaim(id) {
    const k = dayKey(); const c = claimsFor(k);
    if (!c.includes(id)) { c.push(id); store.set('cc_claims_' + k, c); }
    bumpStreak(); return c;
  }
  function unmarkClaim(id) { const k = dayKey(); store.set('cc_claims_' + k, claimsFor(k).filter(x => x !== id)); }
  function bumpStreak() {
    const s = store.get('cc_streak', { n: 0, last: null }); const t = dayKey();
    if (s.last === t) return s;
    s.n = s.last === prevDay(t) ? s.n + 1 : 1; s.last = t; s.best = Math.max(s.best || 0, s.n);
    store.set('cc_streak', s); return s;
  }
  const streak = () => { const s = store.get('cc_streak', { n: 0, last: null }); const t = dayKey();
    return (s.last === t || s.last === prevDay(t)) ? s.n : 0; };
  const rankFor = n => n >= 30 ? 'High Roller Chump' : n >= 14 ? 'Coin Collector' : n >= 7 ? 'Street Smart' : n >= 3 ? 'Hustler' : 'Rookie';
  const restricted = () => { const p = profile(); return p && DATA && DATA.states.restricted?.includes(p.state); };

  /* ---------- visuals ---------- */
  const COLORS = ['#ff3fb4', '#2d8cff', '#8b3dff', '#ff7a00', '#14b86a', '#e0306b', '#0fb5c9', '#c9a100', '#6b46ff', '#ff4d4d'];
  const monoColor = id => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const a = COLORS[h % COLORS.length], b = COLORS[(h >> 4) % COLORS.length]; return `linear-gradient(135deg,${a},${b === a ? '#22094a' : b})`; };
  const initials = n => n.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const mono = c => `<span class="mono" style="background:${monoColor(c.id)}" aria-hidden="true">${esc(initials(c.name))}</span>`;
  const ratingTag = r => r ? `<span class="tag ${r === 'High' ? 'hi' : r === 'Med' ? 'med' : 'lo'}">${r === 'Med' ? 'Medium' : esc(r)} daily</span>` : '';
  const isNew = c => c.isNew || (c.added && (Date.now() - new Date(c.added + 'T12:00:00Z')) < 14 * 864e5);
  /* A pin of 1 sits first. Blank pins keep the affiliate-first order. */
  const pinRank = c => { const n = Number(c && c.pin); return Number.isFinite(n) && n > 0 ? n : 1000; };
  const featuredFirst = extra => (a, b) => pinRank(a) - pinRank(b) || (b.sponsored - a.sponsored) || extra(a, b);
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
    const nav = [['index.html', 'home', 'Home'], ['school.html', 'school', 'School'], ['casinos.html', 'casinos', 'Casinos'], ['drops.html', 'drops', 'Drops']];
    const cur = k => page === k ? ' aria-current="page"' : '';
    $('#top').innerHTML = `<div class="wrap">
      <a class="brand" href="index.html" aria-label="Chump Change home"><img src="assets/chimp-head.jpg" alt="" width="40" height="40"><b><span class="c1">CHUMP</span><span class="c2">CHANGE</span></b></a>
      <nav class="topnav" aria-label="Main">${nav.map(([h, k, l]) => `<a href="${h}"${cur(k)}>${l}</a>`).join('')}</nav>
      <a class="me-chip" href="index.html#profile">${p ? `<span class="flame">${FLAME}${s}</span>${esc(p.name)}` : 'Create profile'}</a></div>`;
    $('#bot').innerHTML = `
      <a href="index.html"${cur('home')}>${ICONS.home}<span>Home</span></a>
      <a href="school.html"${cur('school')}>${ICONS.school}<span>School</span></a>
      <a class="mid" href="drops.html" aria-label="Today's drops"><img src="assets/chimp-head.jpg" alt=""><span>Drops</span></a>
      <a href="casinos.html"${cur('casinos')}>${ICONS.casinos}<span>Casinos</span></a>
      <a href="index.html#profile"${page === 'profile' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/></svg><span>Me</span></a>`;
    $('#foot').innerHTML = `<div class="wrap">
      <div><b>Chump Change</b> is an independent directory of free sweepstakes casino offers. We're not a casino and never handle your money or coins. Many links are affiliate or invite links marked <b>Sponsored</b>; we may earn a commission at no cost to you. It never changes the bonus you get.</div>
      <div><b>18+ (21+ where required). No purchase necessary. Void where prohibited.</b> Sweepstakes casinos are not available in ${esc((DATA?.states.restricted || []).join(', '))}, and rules change often. Always read each casino's sweepstakes rules.</div>
      <div>Play for fun, not for rent money. Need help? Call or text <b>1-800-GAMBLER</b>.</div>
      <div class="row"><a class="tg" href="${TG}" target="_blank" rel="noopener">Join the Telegram for drops</a> · <a href="partner.html">Legal &amp; partners</a> · <a href="privacy.html">Privacy</a> · <a href="mailto:cassie@chumpchange.win">cassie@chumpchange.win</a></div>
      <div>Bonuses checked nightly at 1 AM Central${DATA?.updated ? ` · last check ${esc(DATA.updated)}` : ''}. © 2026 Chump Change</div></div>`;
    const tk = $('#ticker');
    if (tk && DATA) {
      const items = DATA.list.filter(c => c.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 12)
        .map(c => `<span><b>${esc(c.signup)}</b>${esc(c.name)} free no-deposit</span>`).join('');
      tk.innerHTML = `<div class="ticker-track" aria-hidden="true">${items}${items}</div><span class="sr-only">Top free no-deposit offers scroll here.</span>`;
    }
  }

  /* ---------- casino card ---------- */
  function casinoCard(c, opts = {}) {
    const blocked = restricted();
    return `<article class="cc${c.sponsored ? ' feat' : ''}">
      ${mono(c)}
      <div><h3>${esc(c.name)} ${isNew(c) ? '<span class="tag new">New</span>' : ''}</h3>
        <div class="meta">${c.sponsored ? '<span class="tag sp">Sponsored</span>' : ''}${ratingTag(c.dailyRating)}${c.speed ? `<span class="tag lo">${esc(c.speed)} payout</span>` : ''}</div></div>
      <div class="bon"><div><small>Start-up bonus</small><b>${esc(c.signup)}</b></div><div><small>Daily bonus</small><b>${esc(c.dailyAmt || 'Check site')}</b></div></div>
      <div class="act"><span class="info">${c.cash && c.cash !== '-' ? `Cash out from ${esc(c.cash)}` : 'Free to join'}</span>
        ${blocked ? '<span class="tag lo">Not in your state</span>' : c.linkDown ? '<span class="tag lo">Link down</span>' : `<a class="pill sm ${c.sponsored ? 'orange' : 'blue'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">Claim</a>`}</div>
      ${opts.more ? `<details class="more"><summary>More about ${esc(c.name)}</summary><dl>
        ${c.note ? `<dt>Note</dt><dd>${esc(c.note)}</dd>` : ''}${c.parent ? `<dt>Owner</dt><dd>${esc(c.parent)}</dd>` : ''}
        ${c.gift && c.gift !== '-' ? `<dt>Gift cards</dt><dd>from ${esc(c.gift)}</dd>` : ''}${c.crypto && c.crypto !== '-' ? `<dt>Crypto</dt><dd>from ${esc(c.crypto)}</dd>` : ''}
        ${c.vip ? `<dt>VIP</dt><dd>${esc(c.vip)}</dd>` : ''}</dl></details>` : ''}
    </article>`;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-claim]'); if (!a) return;
    trackClick(a.dataset.claim, document.body.dataset.page); markClaim(a.dataset.claim); toast('Nice. Marked as claimed today.');
    if (window.__rerender) setTimeout(window.__rerender, 50);
  });

  /* ---------- feed (timeline) ---------- */
  const TYPE = { spins: ['Free spins', 't-spins'], daily: ['Daily bonus', 't-daily'], nodeposit: ['No deposit', 't-nodeposit'], promo: ['Promo', 't-promo'], new: ['New casino', 't-new'] };
  function feedHTML(limit) {
    const items = [...DATA.drops].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, limit || 999);
    if (!items.length) return '<div class="empty">No drops posted yet today. The 1 AM check posts the first batch.</div>';
    let last = ''; let out = '';
    for (const d of items) {
      if (d.date !== last) { out += `<div class="day-sep">${prettyDay(d.date)}</div>`; last = d.date; }
      const c = DATA.byId[d.casino]; const [label, cls] = TYPE[d.type] || TYPE.promo;
      out += `<div class="post ${cls}"><img src="assets/chimp-head.jpg" alt="" width="44" height="44">
        <div><div class="who"><b>Chump Bot</b><span class="tag ${d.type === 'spins' ? 'new' : 'sp'}">${label}</span><time>${prettyTime(d.time)} CT</time></div>
        <div class="msg"><h4>${esc(c ? c.name : d.title || 'Drop')}</h4><p>${esc(d.text)}</p>
        ${c && !restricted() && !c.linkDown ? `<a class="pill sm ${c.sponsored ? 'orange' : 'blue'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">Grab it</a>` : ''}</div></div></div>`;
    }
    return out;
  }

  /* ---------- pages ---------- */
  const pages = {};

  pages.home = () => {
    const L = DATA.list; const nd = L.filter(c => c.sc > 0); const daily = L.filter(c => c.dailyRating);
    const totalSc = nd.reduce((a, c) => a + c.sc, 0);
    $('#stats').innerHTML = `<div class="stat"><b>${L.length}</b><span>casinos</span></div><div class="stat"><b>${Math.round(totalSc)}</b><span>free SC at signup</span></div><div class="stat"><b>${daily.length}</b><span>daily bonuses</span></div>`;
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
        <p class="sub">Free. Track your daily streak, tick off bonuses, and get drop alerts by email.</p>
        <form id="profForm" novalidate>
          <div class="field"><label for="pfName">Nickname</label><input id="pfName" maxlength="24" placeholder="BigChump" autocomplete="nickname" required></div>
          <div class="field"><label for="pfEmail">Email</label><input id="pfEmail" type="email" placeholder="you@email.com" autocomplete="email" required></div>
          <div class="field"><label for="pfState">Your state</label><select id="pfState" required><option value="">Choose your state</option>${opts.map(s => `<option>${s}</option>`).join('')}</select></div>
          <label class="check"><input type="checkbox" id="pfAge" required> I'm 18+ (21+ where required) and I'll play for fun.</label>
          <div class="err" id="pfErr" role="alert"></div>
          <button class="pill lime block" type="submit">Create my free profile</button>
          <p class="fine">We'll email daily drops. Unsubscribe anytime. Your streak saves on this device.</p>
        </form>`;
      $('#profForm').addEventListener('submit', e => {
        e.preventDefault();
        const name = $('#pfName').value.trim(), email = $('#pfEmail').value.trim(), state = $('#pfState').value, age = $('#pfAge').checked;
        const err = !name ? 'Pick a nickname.' : !/^\S+@\S+\.\S+$/.test(email) ? 'That email looks off.' : !state ? 'Choose your state so we only show casinos that work for you.' : !age ? 'You need to be 18+ (21+ where required).' : '';
        $('#pfErr').textContent = err; if (err) return;
        store.set('cc_profile', { name, email, state, created: dayKey() });
        const fd = new FormData(); fd.append('EMAIL', email); fd.append('FIRSTNAME', name); fd.append('email_address_check', ''); fd.append('locale', 'en');
        fetch(BREVO, { method: 'POST', body: fd, mode: 'no-cors' }).catch(() => {});
        shell(); renderProfile(); toast(`Welcome to the crew, ${name}.`);
      });
      return;
    }
    const s = streak(); const today = claimsFor(dayKey()).length; const dailyN = DATA.list.filter(c => c.dailyRating).length;
    const lessons = store.get('cc_lessons', []).length; const blocked = restricted();
    const next = s >= 30 ? 30 : s >= 14 ? 30 : s >= 7 ? 14 : s >= 3 ? 7 : 3;
    box.innerHTML = `<div class="prof-head"><img class="avatar" src="assets/chimp-head.jpg" alt="">
        <div><h3>${esc(p.name)}</h3><span class="rank">${rankFor(s)}</span><div class="sub" style="font-size:13px;margin-top:4px">${esc(p.state)} · member since ${esc(p.created)}</div></div></div>
      <div class="stats"><div class="stat"><b>${FLAME}${s}</b><span>day streak</span></div><div class="stat"><b>${today}</b><span>claimed today</span></div><div class="stat"><b>${lessons}/8</b><span>lessons</span></div></div>
      <div style="margin-top:14px;font-size:14px;font-weight:700">Next rank at a ${next}-day streak</div><div class="bar"><i style="width:${Math.min(100, s / next * 100)}%"></i></div>
      ${blocked ? `<div class="warn">Heads up: sweepstakes casinos are banned in ${esc(p.state)}, so claim buttons are turned off for you. You can still learn in Rookie School.</div>` : ''}
      <div class="row" style="margin-top:16px"><a class="pill orange sm" href="drops.html">Claim today's ${dailyN} daily bonuses</a><button class="ghost" id="pfEdit" type="button">Edit</button></div>`;
    $("#pfEdit").onclick = () => { store.set("cc_profile", null); shell(); renderProfile(); };
  }


  pages.casinos = () => {
    const state = { q: '', f: new URLSearchParams(location.search).get('f') || 'all', sort: 'best' };
    const chips = [['all', 'All casinos'], ['nodeposit', 'No-deposit bonus'], ['daily', 'Daily bonus'], ['high', 'Best daily'], ['new', 'New'], ['sponsored', 'Chump picks']];
    $('#chips').innerHTML = chips.map(([k, l]) => `<button class="chip" data-f="${k}" aria-pressed="${state.f === k}">${l}</button>`).join('');
    const render = () => {
      let L = DATA.list.filter(c => {
        if (state.q && !c.name.toLowerCase().includes(state.q)) return false;
        return state.f === 'all' || (state.f === 'nodeposit' && c.sc > 0) || (state.f === 'daily' && c.dailyRating) || (state.f === 'high' && c.dailyRating === 'High') || (state.f === 'new' && isNew(c)) || (state.f === 'sponsored' && c.sponsored);
      });
      const rv = r => ({ High: 3, Med: 2, Low: 1 }[r] || 0);
      L.sort(state.sort === 'sc' ? (a, b) => b.sc - a.sc : state.sort === 'daily' ? (a, b) => rv(b.dailyRating) - rv(a.dailyRating) || b.sc - a.sc : state.sort === 'az' ? (a, b) => a.name.localeCompare(b.name)
        : featuredFirst((a, b) => rv(b.dailyRating) - rv(a.dailyRating) || b.sc - a.sc));
      $('#count').textContent = `Showing ${L.length} of ${DATA.list.length} sweepstakes casinos`;
      $('#clist').innerHTML = L.length ? L.map(c => casinoCard(c, { more: true })).join('') : '<div class="empty">No casinos match that. Try another filter.</div>';
    };
    $('#q').addEventListener('input', e => { state.q = e.target.value.trim().toLowerCase(); render(); });
    $('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
    $('#chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; state.f = b.dataset.f; $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
    render();
  };

  pages.drops = () => {
    $('#feed').innerHTML = feedHTML();
    const st = { f: 'all' };
    const render = () => {
      const done = claimsFor(dayKey());
      const all = DATA.list.filter(c => c.dailyRating).sort(featuredFirst((a, b) => ({ High: 3, Med: 2, Low: 1 }[b.dailyRating] - { High: 3, Med: 2, Low: 1 }[a.dailyRating]) || a.name.localeCompare(b.name)));
      const L = all.filter(c => st.f === 'all' || (st.f === 'left' && !done.includes(c.id)) || (st.f === 'High' && c.dailyRating === 'High'));
      const n = all.filter(c => done.includes(c.id)).length;
      $('#clCount').textContent = `${n} / ${all.length}`; $('#clBar').style.width = `${all.length ? n / all.length * 100 : 0}%`;
      const blocked = restricted();
      $('#clList').innerHTML = L.map(c => { const d = done.includes(c.id); return `<div class="cl${d ? ' done' : ''}">
        <input type="checkbox" ${d ? 'checked' : ''} data-tick="${esc(c.id)}" aria-label="Claimed ${esc(c.name)} today">${mono(c)}
        <div><div class="cl-name">${esc(c.name)}</div><div class="cl-amt">${esc(c.dailyAmt)}</div></div>
        ${blocked || c.linkDown ? '' : `<a class="pill sm ${d ? 'purple' : 'lime'}" href="${esc(c.link)}" target="_blank" rel="${c.sponsored ? 'sponsored ' : ''}noopener" data-claim="${esc(c.id)}">${d ? 'Again' : 'Claim'}</a>`}</div>`; }).join('') || '<div class="empty">All done. Come back tomorrow, chump.</div>';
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

  /* ---------- boot ---------- */
  load().then(() => { shell(); pages[document.body.dataset.page]?.(); });
})();
