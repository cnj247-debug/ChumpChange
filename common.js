/* Chump Change shared: data, chrome, effects, account */
(() => {
  const STAKE = 'https://stake.us/?c=Chump';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  const casinos = [
    { id: 'stake', n: 'Stake.us', sc: 25, r: 5.0, t: 'S', daily: 'High', url: STAKE, note: 'Highest signup freeplay available right now.' },
    { id: 'zula', n: 'Zula Casino', sc: 10, r: 4.9, t: 'A', daily: 'High', url: 'https://www.zulacasino.com', note: 'Instant free credit on phone & email verify.' },
    { id: 'sportzino', n: 'Sportzino', sc: 7, r: 4.8, t: 'A', daily: 'High', url: 'https://sportzino.com', note: 'Sports picks & slots social sweepstakes.' },
    { id: 'wow', n: 'WOW Vegas', sc: 5, r: 4.8, t: 'A', daily: 'Med', url: 'https://www.wowvegas.com', note: '900+ slot games with free coin drops.' },
    { id: 'casinio', n: 'Casinio', sc: 4, r: 4.7, t: 'B', daily: 'Med', url: 'https://casinio.com' },
    { id: 'lonestar', n: 'LoneStar', sc: 2.5, r: 4.7, t: 'A', daily: 'High', url: 'https://lonestar.com' },
    { id: 'playfame', n: 'PlayFame', sc: 2.5, r: 4.7, t: 'A', daily: 'High', url: 'https://playfame.com' },
    { id: 'spree', n: 'Spree', sc: 2.5, r: 4.6, t: 'B', daily: 'High', url: 'https://spree.com' },
    { id: 'megabonanza', n: 'MegaBonanza', sc: 2.5, r: 4.7, t: 'B', daily: 'Med', url: 'https://megabonanza.com' },
    { id: 'jackpota', n: 'Jackpota', sc: 2.5, r: 4.6, t: 'B', daily: 'Med', url: 'https://jackpota.com' },
    { id: 'spinblitz', n: 'SpinBlitz', sc: 2.5, r: 4.6, t: 'A', daily: 'Med', url: 'https://spinblitz.com' },
    { id: 'pulsz', n: 'Pulsz', sc: 2.3, r: 4.8, t: 'A', daily: 'High', url: 'https://www.pulsz.com' },
    { id: 'crown', n: 'Crown Coins', sc: 2, r: 4.8, t: 'A', daily: 'High', url: 'https://crowncoinscasino.com' },
    { id: 'realprize', n: 'RealPrize', sc: 2, r: 4.7, t: 'A', daily: 'High', url: 'https://www.realprize.com' },
    { id: 'luckyland', n: 'LuckyLand Slots', sc: 2, r: 4.7, t: 'A', daily: 'Med', url: 'https://luckylandslots.com' },
    { id: 'chumba', n: 'Chumba Casino', sc: 2, r: 4.7, t: 'A', daily: 'Med', url: 'https://www.chumbacasino.com' },
  ];
  const maxSC = Math.max(...casinos.map(c => c.sc));
  const total = Math.round(casinos.reduce((s, c) => s + c.sc, 0) * 10) / 10;
  const fmt = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

  /* States where sweepstakes casinos are banned or restricted (verify regularly). */
  const RESTRICTED = ['CA', 'NY', 'CT', 'MT', 'NJ', 'NV', 'WA', 'ID', 'MI'];
  const WATCH = ['LA', 'WV', 'TN', 'MD', 'AZ', 'MN', 'KY', 'MS', 'DE', 'RI', 'VT', 'PA'];
  const STATES = 'AL,AK,AZ,AR,CA,CO,CT,DE,DC,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NH,NJ,NM,NY,NC,ND,OH,OK,OR,PA,RI,SC,SD,TN,TX,UT,VT,VA,WA,WV,WI,WY'.split(',');

  /* ---------- storage ---------- */
  const mem = {};
  const store = window.CC_STORE || {
    get(k, d) { return k in mem ? JSON.parse(mem[k]) : d; },
    set(k, v) { mem[k] = JSON.stringify(v); },
    del(k) { delete mem[k]; },
  };
  const user = () => store.get('cc_user', null);

  /* ---------- card ---------- */
  const hue = c => (casinos.indexOf(c) * 47 + 280) % 360;
  const mono = n => { const w = n.replace(/\.us|Casino|Slots/g, '').trim().split(/\s+/); return w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : w[0][0].toUpperCase() + w[0][1].toLowerCase(); };
  function card(c, i, opts = {}) {
    const stake = c.url === STAKE;
    const note = opts.note && c.note ? c.note : `${c.daily} daily freebie · Official site`;
    return `<article class="card ${c.t === 'S' ? 'tier-s' : ''}" style="--d:${Math.min(i, 8) * 60}ms">
      ${opts.rank ? `<span class="rank">${i + 1}</span>` : ''}
      ${opts.sticker && c.sc >= 5 ? '<span class="sticker hot">HOT</span>' : opts.sticker && c.daily === 'High' ? '<span class="sticker daily">DAILY $</span>' : ''}
      <div class="card-head"><div class="ch-l"><span class="mono" style="--h:${hue(c)}">${mono(c.n)}</span><h4>${c.n}</h4></div><span class="tier ${c.t.toLowerCase()}">TIER ${c.t}</span></div>
      <div class="stars">${'★'.repeat(Math.round(c.r))} ${c.r.toFixed(1)}</div>
      <div class="reward"><span class="amt">${fmt(c.sc)} SC</span><span class="lbl">free on signup</span></div>
      <p class="note">${note}</p>
      <div class="bar" aria-hidden="true"><i style="--w:${Math.max(8, (c.sc / maxSC) * 100)}%"></i></div>
      <a class="go ${stake ? 'orange' : ''}" href="${c.url}" target="_blank" rel="noopener${stake ? ' sponsored' : ''}">${stake ? 'Claim 25 SC ↗' : 'Launch Casino ↗'}</a>
    </article>`;
  }

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window && !reduce
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 })
    : null;
  function reveal() { $$('.card:not(.in), .rv:not(.in)').forEach(el => (io ? io.observe(el) : el.classList.add('in'))); }

  /* ---------- count up ---------- */
  function countUp(el, to = total, dur = 1400) {
    if (!el) return;
    const dec = Number.isInteger(to) ? 0 : 1;
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (to * e).toFixed(dec);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(to);
    };
    requestAnimationFrame(step);
  }
  function countOnView() {
    const els = $$('[data-count]');
    const go = el => countUp(el, parseFloat(el.dataset.count === 'total' ? total : el.dataset.count));
    if (!('IntersectionObserver' in window)) return els.forEach(go);
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { go(e.target); o.unobserve(e.target); } }), { threshold: 0.5 });
    els.forEach(el => o.observe(el));
  }

  /* ---------- shared chrome ---------- */
  function chrome() {
    const page = document.body.dataset.page;
    document.body.insertAdjacentHTML('afterbegin', `
      <canvas id="rain" aria-hidden="true"></canvas>
      <div class="glow g1" aria-hidden="true"></div><div class="glow g2" aria-hidden="true"></div>
      <header class="chimp-bar">
        <a class="cb-home" href="index.html" aria-label="Chump Change home">
          <span class="cb-chimp"><img src="assets/${page === 'broke' ? 'chimp-head-broke.jpg' : 'chimp-head.jpg'}" alt="" width="240" height="240"></span>
          <span class="cb-word"><span class="w1">CHUMP</span><span class="w2">CHANGE</span></span>
        </a>
        <span class="cb-say" aria-hidden="true">${page === 'broke' ? 'Pockets empty. Hustle full. 😢' : 'Yo, <b data-username="homie">homie</b> 🐵'}</span>
      </header>
      <div class="ticker" aria-label="Featured bonuses"><div class="ticker-track" id="ticker"></div></div>`);
    const tick = casinos.slice(0, 8).map(c => `<span>🔥 ${c.n} <b>${fmt(c.sc)} SC FREE</b></span>`).join('');
    $('#ticker').innerHTML = tick + tick;

    const tabs = [['home', 'index.html', '🏠', 'Home'], ['casinos', 'casinos.html', '🎰', 'Casinos'], ['learn', 'learn.html', '🎓', 'Rookie'], ['profile', 'profile.html', '👤', 'Profile'], ['broke', 'broke.html', '💥', 'Broke']];
    const idx = Math.max(0, tabs.findIndex(t => t[0] === page));
    document.body.insertAdjacentHTML('beforeend', `
      <footer class="fine-print">
        <div class="wrap">
          <div class="fp-top">
            <div class="fp-brand"><span class="w1">CHUMP</span><span class="w2">CHANGE</span><p>Turn chump change into dollar bills.</p></div>
            <nav class="fp-links" aria-label="Footer">
              <a href="index.html">Home</a><a href="casinos.html">All casinos</a><a href="learn.html">Rookie School</a><a href="profile.html">Profile</a>${page === 'home' ? '' : '<a href="broke.html">Broke Mode</a>'}<a href="index.html#join">Create account</a>
            </nav>
            <div class="fp-badges"><span>18+ / 21+</span><span>No purchase necessary</span><span>Play responsibly</span></div>
          </div>
          <div class="fp-cols">
            <section><h4>About Chump Change</h4><p>Chump Change is an independent directory of free social sweepstakes casino offers. We are not a casino, we do not offer gambling, and we never handle your money or coins. Play for fun with free virtual coins.</p></section>
            <section><h4>No purchase necessary</h4><p>Every casino listed offers free Sweeps Coins with no purchase necessary, including free alternative methods of entry such as mail-in requests. A purchase will not increase your chances of winning. Void where prohibited.</p></section>
            <section><h4>Affiliate disclosure</h4><p>Some links on this site are affiliate links, including our Stake.us link. If you sign up through them, we may earn a commission from the casino at no cost to you. This never changes the bonus you get. Rankings reflect our own opinion.</p></section>
            <section><h4>Eligibility &amp; locations</h4><p>You must be 18+ (21+ where required) and located in an eligible state. Sweepstakes casinos are banned or restricted in several states, including CA, NY, NJ, MI, WA, NV, ID, CT and MT, and rules change often. Always check each casino's terms and sweepstakes rules before registering.</p></section>
            <section><h4>Offers &amp; accuracy</h4><p>Bonus amounts, ratings and tiers are for information only and can change at any time without notice. The casino's own terms always apply. Sweeps Coin redemptions require identity verification and minimums set by each casino. Gold Coins have no cash value.</p></section>
            <section><h4>Play responsibly</h4><p>Sweepstakes games are entertainment, not a way to make money. Set limits, never spend money you need, and never chase losses. If gambling stops being fun, call or text <b>1-800-GAMBLER</b> or visit ncpgambling.org for free, confidential help.</p></section>
          </div>
          <p class="fp-legal">© <span id="yr"></span> Chump Change · chumpchange.win · All casino names and trademarks belong to their respective owners and are used for identification only. Chump Change is not affiliated with or endorsed by any casino listed unless stated.</p>
        </div>
      </footer>
      <nav class="tabs" aria-label="Main">
        <span class="tab-ind" style="transform:translateX(${idx * 100}%)" aria-hidden="true"></span>
        ${tabs.map(([k, href, ico, label]) => `<a href="${href}" class="${k === page ? 'active' : ''}" ${k === page ? 'aria-current="page"' : ''}><span class="ti">${ico}</span><span>${label}</span></a>`).join('')}
      </nav>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
      <canvas id="fx" aria-hidden="true"></canvas>`);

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
    $$('[data-username]').forEach(el => { el.textContent = u ? u.name : (el.dataset.username || 'homie'); });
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
    const pick = () => { const w = casinos.map(c => c.sc + 1); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return casinos[i]; } return casinos[0]; };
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
        const stake = c.url === STAKE;
        res.innerHTML = `<div class="win"><div class="w-t">${jackpot ? 'JACKPOT! ' : 'YOUR PICK: '}${c.n}</div>
          <div class="w-s">${fmt(c.sc)} SC free on signup · Tier ${c.t} · ★ ${c.r.toFixed(1)}</div>
          <a class="go ${stake ? 'orange' : ''}" href="${c.url}" target="_blank" rel="noopener${stake ? ' sponsored' : ''}">Claim at ${c.n} ↗</a></div>`;
        res.classList.add('show');
        const r = root.querySelector('.reels').getBoundingClientRect();
        if (jackpot) { burst(r.left + r.width / 2, r.top + r.height / 2, 90, true); burst(r.left + r.width / 2, r.top, 40); } else burst(r.left + r.width / 2, r.top + r.height / 2, 30);
      });
    }
    btn.addEventListener('click', spin); lever.addEventListener('click', spin);
  }

  /* ---------- boot ---------- */
  function boot() {
    chrome();
    fx = $('#fx'); fc = fx.getContext('2d'); sizeFx();
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(sizeFx, 150); });
    startRain(); tilt(); reveal(); countOnView();
    document.addEventListener('click', e => {
      const a = e.target.closest('.go, .big, .broke, .spin-btn, .cta');
      if (a) burst(e.clientX, e.clientY, a.classList.contains('go') ? 26 : 14);
    });
  }

  window.CC = { hue, mono, STAKE, casinos, total, fmt, card, reveal, countUp, toast, burst, party, slot, store, user, RESTRICTED, WATCH, STATES, reduce, $, $$ };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
