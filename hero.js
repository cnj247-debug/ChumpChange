/* Chump Change homepage hero: chimp making it rain coins, motto, top sign-up offers, signup button, socials.
   Edit SOCIAL_LINKS to turn Discord / Facebook on. An empty URL renders nothing. */
(function () {
  var SOCIAL_LINKS = {
    telegram: 'https://t.me/chumpchange_win',
    discord: '',
    facebook: ''
  };

  // The 3 biggest free sign-up offers from sites with an affiliate link (ids from data/casinos.json).
  var HERO_OFFERS = ['fortunewins', 'luckparty', 'zula'];

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- falling coins ---------- */
  function coinSVG(id) {
    return '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<defs><radialGradient id="' + id + '" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff4b8"/><stop offset=".55" stop-color="#ffc72c"/><stop offset="1" stop-color="#d9820a"/></radialGradient></defs>' +
      '<circle cx="20" cy="20" r="18.5" fill="url(#' + id + ')" stroke="#b86b00" stroke-width="2"/>' +
      '<circle cx="20" cy="20" r="13.5" fill="none" stroke="#ffe58a" stroke-width="1.6" opacity=".8"/>' +
      '<text x="20" y="26.5" text-anchor="middle" font-family="Outfit,Arial,sans-serif" font-weight="800" font-size="19" fill="#9a5600">$</text></svg>';
  }
  function makeRain() {
    var box = $('#coinRain');
    if (!box) return;
    if (reduceMotion) {
      // Still coins, no motion.
      var spots = [[8, 30, 26, -15], [86, 26, 24, 12], [4, 62, 20, 20], [90, 60, 22, -10], [16, 8, 18, 8]];
      box.innerHTML = spots.map(function (s, i) {
        return '<span class="coin still" style="left:' + s[0] + '%;top:' + s[1] + '%;width:' + s[2] + 'px;transform:rotate(' + s[3] + 'deg)">' + coinSVG('cs' + i) + '</span>';
      }).join('');
      return;
    }
    var n = window.innerWidth < 700 ? 14 : 18;
    var html = '';
    for (var i = 0; i < n; i++) {
      // Start near one of the two hands, drift outward as they fall.
      var side = i % 2 === 0 ? 1 : -1;
      var left = side < 0 ? 8 + Math.random() * 26 : 64 + Math.random() * 26;
      var size = 16 + Math.round(Math.random() * 16);
      var dur = 2.8 + Math.random() * 2.2;
      var delay = -Math.random() * dur * 2; // negative delay: rain is already going on load
      var drift = Math.round(side * (6 + Math.random() * 26));
      var spin = Math.round((Math.random() < .5 ? -1 : 1) * (180 + Math.random() * 360));
      html += '<span class="coin" style="left:' + left.toFixed(1) + '%;width:' + size + 'px;--drift:' + drift + 'px;--spin:' + spin + 'deg;animation-duration:' + dur.toFixed(2) + 's;animation-delay:' + delay.toFixed(2) + 's">' +
        '<i style="animation-duration:' + (0.9 + Math.random() * 0.9).toFixed(2) + 's">' + coinSVG('cf' + i) + '</i></span>';
    }
    box.innerHTML = html;
    // Pause the animation while the hero is off screen or the tab is hidden.
    var stage = box.parentElement;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        box.classList.toggle('paused', !entries[0].isIntersecting);
      }).observe(stage);
    }
    document.addEventListener('visibilitychange', function () { box.classList.toggle('paused', document.hidden); });
  }

  /* ---------- top sign-up offers ---------- */
  function getJSON(url) { return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); }); }
  function renderOffers() {
    var box = $('#heroOffers');
    if (!box) return;
    Promise.all([getJSON('data/casinos.json'), getJSON('data/daily.json').catch(function () { return null; }), getJSON('data/link-health.json').catch(function () { return null; })])
      .then(function (res) {
        var casinos = Array.isArray(res[0]) ? res[0] : [];
        var dmap = {};
        ((res[1] && res[1].casinos) || []).forEach(function (d) { dmap[d.id] = d; });
        var health = res[2];
        var dead = function (u) { return !!(u && health && health.links && health.links[u] && health.links[u].status === 'dead'); };
        var byId = {};
        casinos.forEach(function (c) { byId[c.id] = c; });
        var cards = [];
        HERO_OFFERS.forEach(function (id) {
          var c = byId[id];
          if (!c || c.closedToNew) return;
          var aff = String(c.affiliate || '').trim();
          if (!aff || dead(aff)) return; // only show sites that pay us, and only working links
          var d = dmap[id] || {};
          // Same rule app.js uses for the sign-up offer text.
          var offer = (d.w && d.w !== '-') ? d.w : (c.w && c.w !== '-' ? c.w : (c.sc || d.sc ? (d.sc != null ? d.sc : c.sc) + ' SC' : 'See site'));
          cards.push({ id: id, name: c.n || id, offer: offer, link: aff });
        });
        if (!cards.length) { var sec = $('#heroOfferBlock'); if (sec) sec.hidden = true; return; }
        box.innerHTML = cards.map(function (o, i) {
          return '<li class="offer" style="--i:' + i + '">' +
            '<span class="offer-rank" aria-hidden="true">' + (i + 1) + '</span>' +
            '<div class="offer-txt"><b class="offer-name">' + esc(o.name) + '</b><span class="offer-amt"><small>Sign-up offer</small> ' + esc(o.offer).replace(/;\s*/g, ';<wbr> ') + '</span></div>' +
            '<a class="offer-btn" href="' + esc(o.link) + '" target="_blank" rel="sponsored nofollow noopener" data-claim="' + esc(o.id) + '" aria-label="Get the ' + esc(o.name) + ' sign-up offer (sponsored, opens in a new tab)">Get it</a>' +
            '</li>';
        }).join('');
        box.classList.add('ready');
      })
      .catch(function () { var sec = $('#heroOfferBlock'); if (sec) sec.hidden = true; });
  }

  /* ---------- socials ---------- */
  var ICONS = {
    telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13 1.4 11.5c-1-.3-1.1-1 .2-1.5L20.5 2.8c.9-.3 1.6.2 1.4 1.5z"/></svg>',
    discord: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.5 5.3A17 17 0 0 0 15.3 4l-.5 1a15.6 15.6 0 0 0-5.6 0l-.5-1a17 17 0 0 0-4.2 1.3C1.8 9.3 1.1 13.2 1.4 17a17 17 0 0 0 5.2 2.6l1-1.6a11 11 0 0 1-1.7-.8l.4-.3a12.2 12.2 0 0 0 10.4 0l.4.3a11 11 0 0 1-1.7.8l1 1.6a17 17 0 0 0 5.2-2.6c.4-4.4-.7-8.3-2.1-11.7zM8.5 14.7c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z"/></svg>'
  };
  var LABELS = { telegram: 'Telegram', discord: 'Discord', facebook: 'Facebook' };
  function renderSocials() {
    var box = $('#heroSocials');
    if (!box) return;
    var links = ['telegram', 'discord', 'facebook'].filter(function (k) { return /^https:\/\//.test(String(SOCIAL_LINKS[k] || '').trim()); });
    if (!links.length) { box.hidden = true; return; }
    box.innerHTML = '<span class="social-label">Check us out on</span>' + links.map(function (k) {
      return '<a class="social-btn s-' + k + '" href="' + esc(SOCIAL_LINKS[k].trim()) + '" target="_blank" rel="noopener" aria-label="Chump Change on ' + LABELS[k] + '">' + ICONS[k] + '<span>' + LABELS[k] + '</span></a>';
    }).join('');
  }

  /* ---------- "Sign up & become a chump" -> existing email signup (#profile) ---------- */
  function wireCTA() {
    var btn = $('#becomeChump');
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      var target = document.getElementById('profile');
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      var focusEl = document.getElementById('pfName') || target.querySelector('input,button,a');
      if (focusEl) setTimeout(function () { try { focusEl.focus({ preventScroll: true }); } catch (err) { focusEl.focus(); } }, reduceMotion ? 0 : 600);
      if (history.replaceState) history.replaceState(null, '', '#profile');
    });
  }

  makeRain();
  renderOffers();
  renderSocials();
  wireCTA();
})();
