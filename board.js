/* Homepage live board.
   Reads CC.casinos (data/casinos.json after invite links and link health).
   Does not invent bonuses, ratings, or leaderboard rows. */
(() => {
  const root = document.getElementById('live-board');
  if (!root || !window.CC) return;

  const CATS = [
    { id: 'sweeps', label: 'Sweeps' },
    { id: 'sports', label: 'Sports' },
    { id: 'other', label: 'Other' },
    { id: 'rips', label: 'Rips' },
  ];
  const SORTS = [
    { id: 'tier', label: 'Tier' },
    { id: 'name', label: 'Name' },
    { id: 'newest', label: 'Newest' },
    { id: 'bonus', label: 'Bonus' },
  ];
  const TIERS = ['S', 'A', 'B', 'C', 'D'];
  const ICO_EXT = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path d="M14 5h5v5M19 5l-9 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 13.5V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICO_COPY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><rect x="8" y="8" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 16H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICO_SEARCH = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICO_SORT = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 6v12M8 6 5 9M8 6l3 3M16 18V6M16 18l-3-3M16 18l3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICO_FILTER = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 6h16l-6 7v5l-4-2v-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const ICO_SIMPLE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICO_DETAIL = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="4" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4" y="13" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="7" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const ICO_SPEED = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12l4-3M12 8v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICO_TIERS = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path d="M5 7h14M5 12h14M5 17h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICO_GIFT = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><rect x="4" y="11" width="16" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 11h16M12 11v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 11c-1.8 0-3.4-1.6-2.6-3.1C10.1 6.7 12 7 12 9.1 12 7 13.9 6.7 14.6 7.9 15.4 9.4 13.8 11 12 11z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  const ui = readUi();
  const state = {
    cat: catFromUrl(),
    sort: ui.sort,
    view: ui.view,
    tiers: new Set(),
    instant: false,
    q: '',
    open: null,
  };

  function readUi() {
    const saved = CC.store.get('cc_board_ui', {});
    const box = saved && typeof saved === 'object' ? saved : {};
    return {
      sort: SORTS.some(s => s.id === box.sort) ? box.sort : 'tier',
      view: box.view === 'simple' ? 'simple' : 'detailed',
    };
  }
  function saveUi() {
    CC.store.set('cc_board_ui', { sort: state.sort, view: state.view });
  }
  function catFromUrl() {
    const cat = new URLSearchParams(location.search).get('cat');
    return CATS.some(c => c.id === cat) ? cat : 'sweeps';
  }
  function catLabel(id) {
    return (CATS.find(c => c.id === id) || CATS[0]).label;
  }
  function categoryOf(c) {
    const raw = String(c.category || 'sweeps').trim().toLowerCase();
    return CATS.some(x => x.id === raw) ? raw : 'sweeps';
  }
  function tierLetter(c) {
    const t = String(c.t || '').toUpperCase();
    return TIERS.includes(t) ? t : '';
  }
  function filled(v) {
    return v != null && String(v).trim() !== '' && v !== '-' && v !== '—';
  }
  function safeHttp(url) {
    try {
      const u = new URL(String(url || ''), location.href);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
    } catch (e) { /* ignore bad urls */ }
    return '';
  }
  function safeLogo(src) {
    const s = String(src || '').trim();
    if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s;
    if (/^assets\/[a-z0-9][a-z0-9._/-]*\.(png|jpe?g|webp|gif|svg)$/i.test(s)) return s;
    return '';
  }
  function initials(name) {
    const parts = String(name || '?').replace(/\.us|Casino|Slots/gi, '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  function monoBg(id) {
    const colors = ['#6fe6ff', '#b6ff2e', '#ffc93a', '#ffb4f4', '#ffffff'];
    let h = 0;
    const s = String(id || '');
    for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
    return colors[h % colors.length];
  }
  function sortLabel() {
    return (SORTS.find(s => s.id === state.sort) || SORTS[0]).label;
  }
  function matches(c) {
    if (categoryOf(c) !== state.cat) return false;
    const tier = tierLetter(c);
    if (state.tiers.size && !state.tiers.has(tier)) return false;
    if (state.instant && c.speed !== 'Instant') return false;
    if (state.q) {
      const hay = [c.n, c.w, c.note, c.id, CC.offerPhrase(c)].join(' ').toLowerCase();
      if (!hay.includes(state.q)) return false;
    }
    return true;
  }
  function compare(a, b) {
    if (state.sort === 'name') return a.n.localeCompare(b.n, undefined, { sensitivity: 'base' });
    if (state.sort === 'newest') {
      const byDate = String(b.dateAdded || '').localeCompare(String(a.dateAdded || ''));
      return byDate || a.n.localeCompare(b.n, undefined, { sensitivity: 'base' });
    }
    if (state.sort === 'bonus') {
      const rank = c => (CC.offerKind(c) === 'free' ? Number(c.sc) || 0 : -1);
      return rank(b) - rank(a) || a.n.localeCompare(b.n, undefined, { sensitivity: 'base' });
    }
    const order = { S: 0, A: 1, B: 2, C: 3, D: 4 };
    const rank = c => (tierLetter(c) ? order[tierLetter(c)] : 9);
    return rank(a) - rank(b) || a.n.localeCompare(b.n, undefined, { sensitivity: 'base' });
  }
  function detailHTML(c) {
    const row = (dt, dd) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`;
    const bits = [];
    bits.push(row('Bonus', CC.esc(CC.offerPhrase(c))));
    bits.push(row('Note', c.note ? CC.esc(c.note) : '<span class="unverified">No note on file.</span>'));
    const speed = c.speed ? CC.esc(String(c.speed)) : 'Not on file';
    const instantNote = c.speed === 'Instant' ? 'Counts as instant redeem.' : 'Not counted as instant.';
    bits.push(row('Redeem speed', `${speed}. ${instantNote}`));
    bits.push(row('Category', CC.esc(catLabel(categoryOf(c)))));
    const tier = tierLetter(c);
    bits.push(row('Tier', tier ? CC.esc(tier) : '<span class="unverified">Not on file.</span>'));
    const mins = [];
    if (filled(c.cash)) mins.push(`Cash ${c.cash}`);
    if (filled(c.gift)) mins.push(`Gift card ${c.gift}`);
    if (filled(c.crypto)) mins.push(`Crypto ${c.crypto}`);
    if (mins.length) bits.push(row('Redeem minimum', CC.esc(mins.join(' · '))));
    if (c.redeem && typeof c.redeem === 'object') {
      const verified = [c.redeem.cash, c.redeem.gift, c.redeem.speed].filter(Boolean).join(' · ');
      if (verified) bits.push(row('Verified cashout', CC.esc(verified)));
    }
    if (typeof c.slow === 'number' && !Number.isNaN(c.slow)) {
      bits.push(row('Slow-report percent on file', `${CC.esc(String(c.slow))}%`));
    }
    if (c.dateAdded) {
      const when = CC.formatISO(c.dateAdded, { month: 'short', day: 'numeric', year: 'numeric' }) || c.dateAdded;
      bits.push(row('Added', CC.esc(when)));
    }
    const play = safeHttp(c.url);
    const official = safeHttp(c.officialUrl || '');
    let links = '';
    if (c.linkDown) links += '<p>The link on file is marked down.</p>';
    else if (c.aff) links += '<p>PLAY uses the Chump invite link and is sponsored.</p>';
    else links += '<p>No invite link on file. PLAY opens the casino site.</p>';
    if (official && official !== play) {
      links += `<p><a href="${CC.esc(official)}" target="_blank" rel="noopener">Official site</a></p>`;
    }
    (CC.AFFILIATES_EXTRA || []).forEach(extra => {
      if (!extra || extra.id !== c.id) return;
      const href = safeHttp(extra.url);
      if (!href) return;
      links += `<p><a href="${CC.esc(href)}" target="_blank" rel="noopener sponsored">${CC.esc(extra.label || 'Extra invite link')}</a></p>`;
    });
    return `<dl class="sg-facts">${bits.join('')}</dl>${links}`;
  }
  function rowHTML(c, i) {
    const id = CC.esc(c.id);
    const open = state.open === c.id;
    const tier = tierLetter(c);
    const play = safeHttp(c.url);
    const dead = !!(c.linkDown || !play);
    const logo = safeLogo(c.logo);
    const mark = initials(c.n);
    const bg = monoBg(c.id);
    const logoHTML = logo
      ? `<img class="sg-logo" src="${CC.esc(logo)}" alt="" width="36" height="36" data-mono="${CC.esc(mark)}" data-bg="${bg}">`
      : `<span class="sg-mono" style="background:${bg}">${CC.esc(mark)}</span>`;
    const playHTML = dead
      ? '<span class="sg-play is-down">Down</span>'
      : `<a class="sg-play" href="${CC.esc(play)}" target="_blank" rel="${CC.esc(CC.rel(c))}">Play ${ICO_EXT}</a>`;
    const copyHTML = dead
      ? `<button type="button" class="sg-copy" disabled aria-label="No play link on file for ${CC.esc(c.n)}">${ICO_COPY}</button>`
      : `<button type="button" class="sg-copy" data-copy="${CC.esc(play)}" aria-label="Copy play link for ${CC.esc(c.n)}">${ICO_COPY}</button>`;
    const tierClass = tier ? tier.toLowerCase() : 'na';
    const tierLabel = tier ? `Tier ${tier}` : 'No tier on file';
    return `<article class="sg-row" data-id="${id}">
      <div class="sg-h">
        <button type="button" class="sg-name${i % 2 ? ' alt' : ''}" aria-expanded="${open ? 'true' : 'false'}" aria-controls="sg-d-${id}">
          ${logoHTML}
          <span class="sg-n">${CC.esc(c.n)}</span>
          <span class="sg-chev" aria-hidden="true"></span>
        </button>
      </div>
      <div class="sg-side">
        <div class="sg-side-top">
          ${playHTML}
          ${copyHTML}
          <span class="sg-tier ${tierClass}" aria-label="${tierLabel}">${tier || '–'}</span>
        </div>
        <p class="sg-bonus">${CC.esc(CC.offerPhrase(c))}</p>
      </div>
      <div class="sg-detail" id="sg-d-${id}" ${open ? '' : 'hidden'}>${detailHTML(c)}</div>
    </article>`;
  }
  function statBlock(kicker, top, topClass, topLabel, bottom, bottomLabel) {
    return `<div class="sg-stat"><span class="k">${kicker}</span><p><b class="${topClass}">${top}</b><small>${topLabel}</small></p><p class="sub"><b>${bottom}</b><small>${bottomLabel}</small></p></div>`;
  }
  function paintShell() {
    const all = CC.casinos;
    const instant = all.filter(c => c.speed === 'Instant').length;
    const free = all.filter(c => CC.offerKind(c) === 'free').length;
    const highDaily = all.filter(c => c.daily === 'High').length;
    const tierS = all.filter(c => c.t === 'S').length;
    const tierA = all.filter(c => c.t === 'A').length;
    const today = CC.chicagoLabel({ month: 'short', day: 'numeric' });
    const tierBoxes = TIERS.map(t => `<label><input type="checkbox" name="tier" value="${t}"> ${t}</label>`).join('');
    const catRadios = CATS.map(c => `<label><input type="radio" name="cat" value="${c.id}" ${c.id === state.cat ? 'checked' : ''}> ${c.label}</label>`).join('');
    const sortButtons = SORTS.map(s => `<button type="button" role="menuitemradio" data-sort="${s.id}" aria-checked="${s.id === state.sort ? 'true' : 'false'}">${s.label}</button>`).join('');
    root.classList.toggle('is-simple', state.view === 'simple');
    root.innerHTML = `
      <div class="sg-top">
        <div class="sg-actions">
          <button type="button" class="sg-act" id="sgActSpeed">${ICO_SPEED}<span>Redeem speed</span><small>Instant on file</small></button>
          <button type="button" class="sg-act" id="sgActTiers">${ICO_TIERS}<span>Tiers</span><small>Sort S to D</small></button>
          <a class="sg-act gold" href="drops.html">${ICO_GIFT}<span>Get freebies</span><small>Daily drops</small></a>
        </div>
        <p class="sg-honest">Tiers and redeem speed are the values saved in the casino file. Public ratings are not collected.</p>
        <div class="sg-stats" aria-label="Counts from the casino file">
          ${statBlock('Casinos', instant, 'sky', 'instant', all.length, 'total')}
          ${statBlock('Free bonuses', free, 'lime', 'free SC', highDaily, 'high daily')}
          ${statBlock('Tiers', tierS, 'gold', 'tier S', tierA, 'tier A')}
        </div>
        <div class="sg-carousel" id="sgCarousel" tabindex="0" aria-roledescription="carousel" aria-label="Check-in and invite notes">
          <article class="sg-card" id="sgCardCheck">
            <div class="sg-card-top">
              <p class="sg-kicker">On this device</p>
              <span class="sg-today">${CC.esc(today)}</span>
            </div>
            <p class="sg-card-title">Claim today's check-in</p>
            <p class="sg-streak"><b id="sgStreakNum">0</b> <span id="sgStreakWord">day streak</span></p>
            <button type="button" class="sg-check" id="sgCheckBtn">Check in</button>
            <p class="sg-fine">Saved in this browser. Missing a Central-time day resets it. Not a prize, and nobody else can see it.</p>
          </article>
          <article class="sg-card" id="sgCardInvite">
            <p class="sg-kicker">No public board</p>
            <p class="sg-card-title">Invite links stay on each casino</p>
            <p class="sg-fine">When a casino has an invite link on file, PLAY uses it and the link is marked sponsored. This page has no shared point total.</p>
            <details class="tell-more">
              <summary>What would need a server</summary>
              <ul>
                <li>A streak leaderboard needs accounts, a display name, and the check-in day stored off this phone.</li>
                <li>Redeem ratings need one vote per person, then a public average. Those votes are not collected here.</li>
                <li>Referral points come from each casino's own report. This site cannot see that report.</li>
              </ul>
            </details>
            <a class="sg-textlink" href="https://t.me/chumpchange_win" target="_blank" rel="noopener">Telegram drops</a>
          </article>
        </div>
        <div class="sg-dots" id="sgDots">
          <button type="button" aria-label="Show check-in card" aria-selected="true" data-dot="0"></button>
          <button type="button" aria-label="Show invite card" aria-selected="false" data-dot="1"></button>
        </div>
      </div>
      <div class="sg-live" id="sgLive">
        <div class="sg-livehead">
          <p class="sg-live-title" id="sgHeading"><span class="pulse-dot" aria-hidden="true"></span> Live board</p>
          <p class="sg-count" id="sgCount"></p>
        </div>
        <p class="sg-source">Counts come from the casino file. Not a community feed.</p>
        <div class="sg-tools">
          <div class="sg-popwrap">
            <button type="button" class="sg-tool" id="sgSortBtn" aria-expanded="false" aria-haspopup="true" aria-controls="sgSortPop">${ICO_SORT}<span>Sort</span></button>
            <div class="sg-pop" id="sgSortPop" role="menu" hidden>${sortButtons}</div>
          </div>
          <div class="sg-popwrap">
            <button type="button" class="sg-tool" id="sgFilterBtn" aria-expanded="false" aria-haspopup="true" aria-controls="sgFilterPop">${ICO_FILTER}<span>Filter</span></button>
            <form class="sg-pop" id="sgFilterPop" hidden>
              <fieldset>
                <legend>Tier</legend>
                ${tierBoxes}
              </fieldset>
              <fieldset>
                <legend>Category</legend>
                ${catRadios}
              </fieldset>
              <label><input type="checkbox" name="instant" ${state.instant ? 'checked' : ''}> Instant redeem</label>
              <p class="sg-pop-note">Instant means the speed on file is Instant. Fast stays in the full list.</p>
              <button type="button" id="sgClear">Clear filters</button>
            </form>
          </div>
          <label class="sg-q">
            ${ICO_SEARCH}
            <span class="sr-only">Search casinos</span>
            <input id="sgQ" type="search" placeholder="Search casinos" autocomplete="off" enterkeyhint="search">
          </label>
          <div class="sg-views" role="radiogroup" aria-label="Row detail">
            <button type="button" role="radio" data-view="simple" aria-checked="${state.view === 'simple' ? 'true' : 'false'}">${ICO_SIMPLE}<span>Simple</span></button>
            <button type="button" role="radio" data-view="detailed" aria-checked="${state.view === 'detailed' ? 'true' : 'false'}">${ICO_DETAIL}<span>Detailed</span></button>
          </div>
        </div>
        <div class="sg-head" id="sgHead">
          <span>Name</span>
          <span class="sg-head-right"><span class="sg-col-signup">Signup</span><span>Tier</span></span>
        </div>
        <div id="sgRows"></div>
        <p class="sg-empty" id="sgEmpty" hidden></p>
        <p id="sgStatus" class="sr-only" aria-live="polite"></p>
        <p class="sg-more"><a href="casinos.html">Full directory and Chump Scores</a></p>
      </div>`;
  }
  function paintCheckin() {
    const st = CC.checkinState();
    const num = document.getElementById('sgStreakNum');
    const word = document.getElementById('sgStreakWord');
    const btn = document.getElementById('sgCheckBtn');
    if (num) num.textContent = String(st.streak);
    if (word) word.textContent = st.streak === 1 ? 'day streak' : 'day streak';
    if (btn) {
      btn.disabled = !!st.claimed;
      btn.textContent = st.claimed ? 'Checked in today' : 'Check in';
    }
  }
  function paintRows(focusId) {
    const all = CC.casinos;
    const tabCount = all.filter(c => categoryOf(c) === state.cat).length;
    const shown = all.filter(matches).sort(compare);
    const rows = document.getElementById('sgRows');
    const empty = document.getElementById('sgEmpty');
    const head = document.getElementById('sgHead');
    const count = document.getElementById('sgCount');
    const status = document.getElementById('sgStatus');
    const filterBtn = document.getElementById('sgFilterBtn');
    const sortBtn = document.getElementById('sgSortBtn');
    if (!rows) return;
    rows.innerHTML = shown.map(rowHTML).join('');
    rows.querySelectorAll('img.sg-logo').forEach(img => {
      img.addEventListener('error', () => {
        const span = document.createElement('span');
        span.className = 'sg-mono';
        span.style.background = img.dataset.bg || '#6fe6ff';
        span.textContent = img.dataset.mono || '?';
        img.replaceWith(span);
      });
    });
    if (count) count.textContent = `${shown.length}/${tabCount} ${catLabel(state.cat).toLowerCase()}`;
    if (head) head.hidden = shown.length === 0;
    if (empty) {
      empty.hidden = shown.length > 0;
      if (!all.length) {
        empty.innerHTML = 'Casino file did not load. <a href="casinos.html">Open the directory</a>.';
      } else if (!tabCount) {
        empty.textContent = `No ${catLabel(state.cat).toLowerCase()} casinos on file yet. Add "category": "${state.cat}" on a casino in data/casinos.json.`;
      } else {
        empty.innerHTML = 'Nothing matches. <button type="button" id="sgEmptyClear">Clear search and filters</button>';
      }
    }
    if (filterBtn) {
      filterBtn.classList.toggle('is-on', state.instant || state.tiers.size > 0);
      filterBtn.setAttribute('aria-label', (state.instant || state.tiers.size) ? 'Filter, filters on' : 'Filter');
    }
    if (sortBtn) sortBtn.setAttribute('aria-label', `Sort by ${sortLabel()}`);
    document.querySelectorAll('#sgSortPop [data-sort]').forEach(btn => {
      btn.setAttribute('aria-checked', btn.dataset.sort === state.sort ? 'true' : 'false');
    });
    if (status) {
      let extra = '';
      if (state.instant) extra += ' Instant redeem only.';
      if (state.tiers.size) extra += ` Tiers ${[...state.tiers].join(', ')}.`;
      if (state.q) extra += ' Search applied.';
      status.textContent = all.length
        ? `${shown.length} of ${tabCount} ${catLabel(state.cat).toLowerCase()} casinos. Sorted by ${sortLabel()}.${extra}`
        : 'Casino file did not load.';
    }
    if (focusId) {
      const again = rows.querySelector(`[data-id="${CSS.escape(focusId)}"] .sg-name`);
      if (again) again.focus();
    }
  }
  function closePops() {
    const sortPop = document.getElementById('sgSortPop');
    const filterPop = document.getElementById('sgFilterPop');
    if (sortPop) sortPop.hidden = true;
    if (filterPop) filterPop.hidden = true;
    document.getElementById('sgSortBtn')?.setAttribute('aria-expanded', 'false');
    document.getElementById('sgFilterBtn')?.setAttribute('aria-expanded', 'false');
  }
  function togglePop(which) {
    const sortPop = document.getElementById('sgSortPop');
    const filterPop = document.getElementById('sgFilterPop');
    const openSort = which === 'sort' && sortPop.hidden;
    const openFilter = which === 'filter' && filterPop.hidden;
    sortPop.hidden = !openSort;
    filterPop.hidden = !openFilter;
    document.getElementById('sgSortBtn').setAttribute('aria-expanded', openSort ? 'true' : 'false');
    document.getElementById('sgFilterBtn').setAttribute('aria-expanded', openFilter ? 'true' : 'false');
    if (openSort) (sortPop.querySelector('[aria-checked="true"]') || sortPop.querySelector('button'))?.focus();
    if (openFilter) filterPop.querySelector('input')?.focus();
  }
  function setView(view) {
    state.view = view === 'simple' ? 'simple' : 'detailed';
    root.classList.toggle('is-simple', state.view === 'simple');
    root.querySelectorAll('[data-view]').forEach(btn => {
      btn.setAttribute('aria-checked', btn.dataset.view === state.view ? 'true' : 'false');
    });
    saveUi();
  }
  function setCat(cat, opts = {}) {
    if (!CATS.some(c => c.id === cat)) cat = 'sweeps';
    state.cat = cat;
    state.open = null;
    const url = new URL(location.href);
    const current = url.searchParams.get('cat');
    if (cat === 'sweeps') url.searchParams.delete('cat');
    else url.searchParams.set('cat', cat);
    const next = url.pathname + url.search + url.hash;
    const now = location.pathname + location.search + location.hash;
    if (!opts.skipHistory && next !== now) {
      const hist = opts.replace ? 'replaceState' : 'pushState';
      history[hist]({ cat }, '', next);
    }
    const radio = root.querySelector(`input[name="cat"][value="${cat}"]`);
    if (radio) radio.checked = true;
    if (CC.syncTabs) CC.syncTabs(cat);
    paintRows();
    if (opts.scroll) document.getElementById('sgLive')?.scrollIntoView({ behavior: CC.reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function clearFilters() {
    state.tiers.clear();
    state.instant = false;
    state.q = '';
    const q = document.getElementById('sgQ');
    if (q) q.value = '';
    root.querySelectorAll('input[name="tier"]').forEach(el => { el.checked = false; });
    const inst = root.querySelector('input[name="instant"]');
    if (inst) inst.checked = false;
    paintRows();
  }
  function scrollCard(index) {
    const carousel = document.getElementById('sgCarousel');
    const card = carousel?.querySelectorAll('.sg-card')[index];
    if (!carousel || !card) return;
    carousel.scrollTo({ left: card.offsetLeft, behavior: CC.reduce ? 'auto' : 'smooth' });
  }
  function syncDots() {
    const carousel = document.getElementById('sgCarousel');
    const dots = [...document.querySelectorAll('#sgDots button')];
    if (!carousel || !dots.length) return;
    const cards = [...carousel.querySelectorAll('.sg-card')];
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - carousel.scrollLeft);
      if (dist < bestDist) { best = i; bestDist = dist; }
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-selected', i === best ? 'true' : 'false'));
  }
  function copyWithField(url) {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  async function copyText(url) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch (e) { ok = false; }
    if (!ok) ok = copyWithField(url);
    CC.toast(ok ? 'Play link copied' : 'Could not copy that link');
  }
  function bind() {
    document.getElementById('sgActSpeed')?.addEventListener('click', () => {
      state.instant = true;
      const inst = root.querySelector('input[name="instant"]');
      if (inst) inst.checked = true;
      paintRows();
      document.getElementById('sgLive')?.scrollIntoView({ behavior: CC.reduce ? 'auto' : 'smooth', block: 'start' });
    });
    document.getElementById('sgActTiers')?.addEventListener('click', () => {
      state.sort = 'tier';
      saveUi();
      paintRows();
      document.getElementById('sgLive')?.scrollIntoView({ behavior: CC.reduce ? 'auto' : 'smooth', block: 'start' });
    });
    document.getElementById('sgCheckBtn')?.addEventListener('click', () => {
      const st = CC.claimCheckin();
      paintCheckin();
      if (st.fresh) CC.toast(`Checked in. ${st.streak} day streak, on this device only.`);
    });
    document.getElementById('sgSortBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      togglePop('sort');
    });
    document.getElementById('sgFilterBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      togglePop('filter');
    });
    document.getElementById('sgSortPop')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-sort]');
      if (!btn) return;
      state.sort = btn.dataset.sort;
      saveUi();
      closePops();
      paintRows();
      document.getElementById('sgSortBtn')?.focus();
    });
    document.getElementById('sgFilterPop')?.addEventListener('change', e => {
      const t = e.target;
      if (t.name === 'tier') {
        state.tiers = new Set([...root.querySelectorAll('input[name="tier"]:checked')].map(el => el.value));
        paintRows();
      } else if (t.name === 'instant') {
        state.instant = t.checked;
        paintRows();
      } else if (t.name === 'cat') {
        setCat(t.value);
      }
    });
    document.getElementById('sgFilterPop')?.addEventListener('submit', e => e.preventDefault());
    document.getElementById('sgClear')?.addEventListener('click', () => {
      clearFilters();
      closePops();
    });
    document.getElementById('sgQ')?.addEventListener('input', e => {
      state.q = e.target.value.trim().toLowerCase();
      paintRows();
    });
    document.getElementById('sgQ')?.addEventListener('focus', e => e.target.closest('.sg-q')?.classList.add('open'));
    document.getElementById('sgQ')?.addEventListener('blur', e => {
      if (!e.target.value) e.target.closest('.sg-q')?.classList.remove('open');
    });
    root.querySelector('.sg-views')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-view]');
      if (btn) setView(btn.dataset.view);
    });
    root.querySelector('.sg-views')?.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      e.preventDefault();
      setView(state.view === 'simple' ? 'detailed' : 'simple');
      root.querySelector(`[data-view="${state.view}"]`)?.focus();
    });
    document.getElementById('sgRows')?.addEventListener('click', e => {
      const nameBtn = e.target.closest('.sg-name');
      if (nameBtn) {
        const row = nameBtn.closest('.sg-row');
        const id = row?.dataset.id || '';
        state.open = state.open === id ? null : id;
        paintRows(id);
        return;
      }
      const copyBtn = e.target.closest('.sg-copy');
      if (copyBtn && copyBtn.dataset.copy) copyText(copyBtn.dataset.copy);
    });
    document.getElementById('sgEmpty')?.addEventListener('click', e => {
      if (e.target.closest('#sgEmptyClear')) clearFilters();
    });
    document.getElementById('sgCarousel')?.addEventListener('scroll', () => syncDots(), { passive: true });
    document.getElementById('sgCarousel')?.addEventListener('keydown', e => {
      if (e.target.id !== 'sgCarousel') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollCard(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); scrollCard(0); }
    });
    document.getElementById('sgDots')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-dot]');
      if (!btn) return;
      scrollCard(Number(btn.dataset.dot) || 0);
    });
    document.querySelector('nav.tabs')?.addEventListener('click', e => {
      const a = e.target.closest('a[data-tab]');
      if (!a || document.body.dataset.page !== 'home') return;
      if (!CATS.some(c => c.id === a.dataset.tab)) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      setCat(a.dataset.tab, { scroll: true });
    });
    document.addEventListener('click', e => {
      if (e.target.closest('.sg-pop') || e.target.closest('#sgSortBtn') || e.target.closest('#sgFilterBtn')) return;
      closePops();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closePops();
    });
    window.addEventListener('popstate', () => {
      setCat(catFromUrl(), { skipHistory: true });
    });
  }
  function init() {
    const asked = new URLSearchParams(location.search).get('cat');
    paintShell();
    bind();
    paintCheckin();
    paintRows();
    if (CC.syncTabs) CC.syncTabs(state.cat);
    if (asked && !CATS.some(c => c.id === asked)) setCat('sweeps', { replace: true });
  }
  document.addEventListener('cc-chrome', init);
})();
