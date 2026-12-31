(function () {
  'use strict';

  var $ = function (sel) { return document.querySelector(sel); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero lenses ---------- */
  var modes = [
    { id: 'physics', label: 'Physics', bg: '#f1c04b', line: 'I fit models to the universe and report the error bars, even the embarrassing ones. Supernovae, CMS dimuons, dark-matter halos, Ising spins.' },
    { id: 'ai', label: 'AI and data', bg: '#b5dad2', line: 'I train models and then check whether they learned anything, or just memorised the test set. Spoiler: check twice.' },
    { id: 'films', label: 'Films', bg: '#f4c7cc', line: '2,049 films logged on Letterboxd, 298 of them with half a star. My bio there says “that nerd”. The evidence agrees.' }
  ];
  var mode = 'films';
  var small = window.matchMedia('(max-width: 760px)').matches ? '-sm' : '';
  function showSky(id) { // one tint of the black hole per lens, loaded the first time it is picked
    var sky = $('#sky'), el = sky.querySelector('[data-id="' + id + '"]');
    function on() { sky.querySelectorAll('i').forEach(function (n) { n.classList.toggle('on', n.dataset.id === mode); }); }
    if (el) return on();
    var src = 'assets/img/bg/hero-' + id + small + '.webp', img = new Image();
    el = document.createElement('i'); el.dataset.id = id; el.style.backgroundImage = 'url(' + src + ')'; sky.appendChild(el);
    img.onload = function () { requestAnimationFrame(on); }; img.src = src;
  }
  function renderModes() {
    var cur = modes.filter(function (m) { return m.id === mode; })[0];
    showSky(cur.id);
    $('#modeLine').textContent = cur.line;
    $('#modes').innerHTML = modes.map(function (m) {
      return '<button class="chip" type="button" data-id="' + m.id + '" aria-pressed="' + (m.id === mode) + '">' + esc(m.label) + '</button>';
    }).join('');
  }
  $('#modes').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    mode = b.dataset.id; renderModes();
  });

  /* ---------- hot takes ---------- */
  var takes = [
    { bg: '#f4c7cc', text: 'Primer did time travel on about $7,000. Every film since has a budget problem, not a physics problem.' },
    { bg: '#f1c04b', text: 'p = 0.049 is not a discovery. It is a mood.' },
    { bg: '#b5dad2', text: 'Studio Ghibli is cheaper than therapy and the goldfish is better.' },
    { bg: '#a8c9df', text: 'If your model scores 99%, your test set leaked. Go check.' },
    { bg: '#f4a3b0', text: 'Every Wes Anderson film is a dollhouse with a sad dad inside, and I will watch all of them.' },
    { bg: '#e7d3f2', text: 'Rounding π to 3 is the real dark energy.' },
    { bg: '#f1c04b', text: 'Half of all “AI products” are a for-loop around someone else’s API.' },
    { bg: '#b5dad2', text: 'Paint Drying deserves its five stars. Nothing has ever been more honest about its runtime.' }
  ];
  var take = 0, votes = {};
  function renderTake() {
    var t = takes[take], v = votes[take];
    $('#take').style.background = t.bg;
    $('#takeCount').textContent = 'take ' + (take + 1) + ' of ' + takes.length;
    $('#takeText').textContent = '“' + t.text + '”';
    $('#takeVerdict').textContent = v === 'agree' ? 'Noted. Excellent taste, working prior.' : v === 'fight' ? 'Bold. Bring data. I will bring a bootstrap interval.' : 'No verdict yet. Pick a side.';
    var vals = Object.keys(votes).map(function (k) { return votes[k]; });
    $('#agreeN').textContent = vals.filter(function (x) { return x === 'agree'; }).length;
    $('#fightN').textContent = vals.filter(function (x) { return x === 'fight'; }).length;
  }
  $('#agree').addEventListener('click', function () { votes[take] = 'agree'; renderTake(); });
  $('#fight').addEventListener('click', function () { votes[take] = 'fight'; renderTake(); });
  $('#nextTake').addEventListener('click', function () { take = (take + 1) % takes.length; renderTake(); });

  /* ---------- projects ---------- */
  var tints = { code: '#e7d3f2', data: '#f4a3b0', physics: '#f1c04b', finance: '#a8c9df' };
  var projects = [
    { g: 'code', genre: 'CHESS', title: 'Flag Fall: who pays for the lag?', img: 'flagfall', href: 'https://github.com/abhinav343/flag-fall', page: 'https://abhinav343.github.io/flag-fall/', plot: 'A live chess server in Go. On a slow connection the clock charges you for time you never had, so I replayed 2,181 real Lichess games under four clock rules.', ending: 'With 300 ms of lag and no help, 40% of players in 1-minute games lost on time wrongly. A small allowance cut that to 0.1%', review: 'The villain was the Wi-Fi all along.' },
    { g: 'code', genre: 'SPACE ALERTS', title: 'Burst Relay: pull the plug', img: 'burstrelay', href: 'https://github.com/abhinav343/burst-relay', page: 'https://abhinav343.github.io/burst-relay/', plot: 'NASA announces gamma-ray bursts as messages. A Go service that stores each one before passing it on, killed 90 times next to three simpler readers.', ending: 'It lost none of 1,944 made-up alerts. The usual timed commits lost 37. A simpler reader also lost none', review: 'Dies 90 times. Delivers every message anyway.' },
    { g: 'data', genre: 'ACCESSIBILITY', title: 'Step-Free Odds: will every elevator work?', img: 'stepfree', href: 'https://github.com/abhinav343/step-free-odds', page: 'https://abhinav343.github.io/step-free-odds/', plot: 'If you can’t use stairs, one dead elevator ends the trip. Eleven years of New York subway elevator records, turned into odds for 1,060 round trips.', ending: 'From December 2023 to September 2026 the official figure implied 89% of round trips would work. 71% did', review: 'The hero had a plan. The elevator had other plans.' },
    { g: 'data', genre: 'PAYMENTS', title: 'Why UPI’s decline rate doubled', img: 'upi', href: 'https://github.com/abhinav343/upi-autopay-declines', page: 'https://abhinav343.github.io/upi-autopay-declines/', plot: 'Nearly five years of NPCI data in SQL and Power BI, with automatic debits separated from the payments people make themselves.', ending: '4.6% → 11.2% in three years. Without AutoPay, 4.3% → 4.0%', review: 'The butler did it. The butler is AutoPay.' },
    { g: 'data', genre: 'RETAIL', title: 'Write down when it sold out', img: 'soldout', href: 'https://github.com/abhinav343/sold-out-demand', page: 'https://abhinav343.github.io/sold-out-demand/', plot: 'An empty shelf records no sales, so the next order comes out too small. Real sales from 8,401 shelves, replayed to find the cheapest fix.', ending: 'Marking sold-out days cuts the cost of wrong orders by 7.8%. Overstocking to test demand didn’t pay', review: 'The main character came at 5 pm, found nothing and left.' },
    { g: 'data', genre: 'DEEP LEARNING', title: 'Galaxy Zoo, twelve years late', img: 'galaxyzoo', href: 'https://github.com/abhinav343/galaxy-zoo-challenge', plot: 'Volunteers described what they saw in pictures of galaxies. Four neural networks, trained from scratch in PyTorch, predict their answers from the image alone.', ending: 'Error 0.07480, against 0.07491 for the 2014 Kaggle winner. Too close to call it a win', review: 'Twelve years late to the premiere. Still got a good seat.' },
    { g: 'physics', genre: 'COSMOLOGY', title: 'Bayesian cosmology with Pantheon+', img: 'supernova', href: 'https://github.com/abhinav343/supernova-cosmology', plot: 'MCMC and nested sampling written from scratch, run on 1,590 Type Ia supernovae with full systematics.', ending: 'Ωm = 0.332 ± 0.018, w = −0.90 ± 0.15', review: 'The universe is accelerating. So is my laptop fan.' },
    { g: 'physics', genre: 'PARTICLE PHYSICS', title: 'Dimuon resonances in CMS open data', img: 'dimuon', href: 'https://github.com/abhinav343/cms-dimuon-resonances', plot: 'Unbinned likelihood fits from J/ψ to the Z, plus a search for a new narrow resonance.', ending: 'ΓZ = 2.19 ± 0.22 GeV. No new particle, global p = 0.74', review: 'A thriller where the monster never shows up. Realistic.' },
    { g: 'physics', genre: 'DARK MATTER', title: 'Dark-matter halos of 149 SPARC galaxies', img: 'sparc', href: 'https://github.com/abhinav343/sparc-dark-matter', plot: 'Bayesian NFW and cored halo fits to every rotation curve, nuisances marginalised.', ending: '71% of galaxies prefer cored halos, mostly dwarfs', review: 'Invisible lead actor. Still steals every scene.' },
    { g: 'physics', genre: 'STAT MECH', title: 'Critical phenomena in the 2D Ising model', img: 'ising', href: 'https://github.com/abhinav343/ising-critical-phenomena', plot: 'Metropolis and Wolff in numba, finite-size scaling up to 96 × 96, checked against Onsager.', ending: 'Tc = 2.2703 ± 0.0009 (exact 2.2692)', review: 'Onsager wrote the ending in 1944. I just confirmed it.' },
    { g: 'physics', genre: 'SWARMS', title: 'Critical, or Just Small?', img: 'midges', href: 'https://github.com/abhinav343/critical-or-small', plot: 'Midges in bigger swarms move alike over longer distances, which looks like a critical point. I simulated swarms without one to see if the line still rises.', ending: 'It rises in 92% of simulated tables, though as strongly as the real one in only 3%. The published data can’t settle it', review: 'Great ensemble cast. Nobody could tell me who was directing.' },
    { g: 'physics', genre: 'FLUIDS', title: 'LBM Flow Lab', img: 'lbm', href: 'https://github.com/abhinav343/lbm-flow-lab', plot: 'A tested 2D lattice-Boltzmann fluid solver in NumPy, checked against exact flows, then a vortex street behind a cylinder.', ending: 'Strouhal number extrapolates to 0.1675, within 1% of experiment', review: 'Vortex streets, no traffic.' },
    { g: 'finance', genre: 'STAT ARB', title: 'Pairs trading, done honestly', img: 'statarb', href: 'https://github.com/abhinav343/pairs-trading-statarb', plot: 'Cointegration with FDR control, Kalman hedge ratios, walk-forward backtest with no look-ahead.', ending: 'No detectable edge. A null result, reported on purpose', review: 'Finance bros hate this one simple trick: honesty.' },
    { g: 'finance', genre: 'RISK', title: 'Volatility models and VaR backtesting', img: 'volatility', href: 'https://github.com/abhinav343/volatility-risk-models', plot: 'GARCH family by maximum likelihood, 18 years of out-of-sample S&P 500 VaR and ES.', ending: 'Only filtered historical simulation passes every test (p = 0.07)', review: 'Markets react to bad news only. Relatable.' },
    { g: 'finance', genre: 'DERIVATIVES', title: 'Option pricing engine and Heston calibration', img: 'options', href: 'https://github.com/abhinav343/option-pricing-engine', plot: 'Black–Scholes, trees, Crank–Nicolson, quasi-Monte Carlo, Heston priced three ways.', ending: 'Sobol QMC about 500× more accurate than plain Monte Carlo', review: 'Random numbers, but make them less random.' }
  ];
  var genre = 'all', ratings = {};
  function renderProjects() {
    $('#genres').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.id === genre)); });
    $('#projects').innerHTML = projects.map(function (p, i) {
      if (genre !== 'all' && p.g !== genre) return '';
      var r = ratings[i] || 0, stars = '';
      for (var n = 1; n <= 5; n++) stars += '<button type="button" data-p="' + i + '" data-n="' + n + '" class="' + (n <= r ? 'on' : '') + '" aria-label="Rate ' + n + ' of 5">★</button>';
      return '<article class="card lift">' +
        '<div class="card__pic"><picture><source srcset="assets/img/projects/' + p.img + '.webp" type="image/webp"><img src="assets/img/projects/' + p.img + '.jpg" alt="Figure from ' + esc(p.title) + '" loading="lazy"></picture><span class="card__genre">' + p.genre + '</span></div>' +
        '<div class="card__body"><h3>' + esc(p.title) + '</h3><p class="card__plot">' + esc(p.plot) + '</p>' +
        '<p class="card__end" style="background:' + tints[p.g] + '">Ending: ' + esc(p.ending) + '</p>' +
        '<p class="card__review">“' + esc(p.review) + '”</p>' +
        '<div class="card__foot"><div class="stars" role="group" aria-label="Rate ' + esc(p.title) + '">' + stars + '</div>' +
        '<div class="card__links">' + (p.page ? '<a class="card__code" href="' + p.page + '" target="_blank" rel="noopener" aria-label="Live page: ' + esc(p.title) + '">Live →</a>' : '') +
        '<a class="card__code" href="' + p.href + '" target="_blank" rel="noopener">Code →</a></div></div></div></article>';
    }).join('');
  }
  $('#genres').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; genre = b.dataset.id; renderProjects(); });
  $('#projects').addEventListener('click', function (e) {
    var b = e.target.closest('.stars button'); if (!b) return;
    ratings[b.dataset.p] = +b.dataset.n; renderProjects();
  });

  /* ---------- gallery ---------- */
  var G = window.GALLERY || { sky: [], screen: [] };
  var lab = [
    { src: 'assets/img/m42.webp', caption: 'M42, the Orion Nebula. My own colour composite from raw CCD frames.' },
    { src: 'assets/img/projects/sparc.webp', caption: 'From the lab: rotation curves that refuse to fall off.' },
    { src: 'assets/img/projects/supernova.webp', caption: 'From the lab: 1,590 supernovae saying the universe is speeding up.' },
    { src: 'assets/img/projects/lbm.webp', caption: 'From the lab: a vortex street behind a cylinder.' },
    { src: 'assets/img/projects/ising.webp', caption: 'From the lab: Ising spins near the critical point.' },
    { src: 'assets/img/projects/dimuon.webp', caption: 'From the lab: every bump in the dimuon spectrum, named.' }
  ];
  var cards = [
    { t: 'The Grand Budapest Hotel', y: '2014', bg: '#f4c7cc' }, { t: 'Sing Street', y: '2016', bg: '#a8c9df' },
    { t: 'Dazed and Confused', y: '1993', bg: '#f1c04b' }, { t: 'A Clockwork Orange', y: '1971', bg: '#b5dad2' },
    { t: 'Primer', y: '2004', bg: '#e7d3f2' }, { t: 'Perfect Days', y: '2023', bg: '#f3e3c3' },
    { t: 'Inglourious Basterds', y: '2009', bg: '#f4a3b0' }, { t: 'Ponyo', y: '2008', bg: '#a8c9df' },
    { t: 'Ship of Theseus', y: '2012', bg: '#f1c04b' }, { t: 'Asteroid City', y: '2023', bg: '#f4c7cc' },
    { t: 'Whiplash', y: '2014', bg: '#b5dad2' }, { t: 'The Dark Knight', y: '2008', bg: '#e7d3f2' }
  ];
  function renderGallery() {
    var sky = (G.sky || []).concat(lab);
    $('#skyRoll').innerHTML = sky.map(function (s) {
      return '<figure class="shot"><img src="' + esc(s.src) + '" alt="' + esc(s.caption) + '" loading="lazy"><figcaption>' + esc(s.caption) + '</figcaption></figure>';
    }).join('');
    var prints = (G.posters || []).map(function (s) {
      var base = 'assets/img/posters/' + s.id;
      return '<button type="button" class="poster" data-big="' + base + '.webp" aria-label="Enlarge poster: ' + esc(s.caption) + '"><img src="' + base + '-sm.webp" width="480" height="720" alt="" decoding="async"><span>' + esc(s.caption) + '</span></button>';
    });
    var posters = (G.screen || []).map(function (s) {
      return '<button type="button" class="poster" data-big="' + esc(s.big || s.src) + '" aria-label="Enlarge poster: ' + esc(s.caption) + '"><img src="' + esc(s.src) + '" width="480" height="720" alt="" decoding="async"><span>' + esc(s.caption) + '</span></button>';
    });
    var shown = (G.screen || []).map(function (s) { return s.caption.replace(/ \(\d+\)$/, ''); });
    var typo = cards.filter(function (c) { return shown.indexOf(c.t) < 0; }).map(function (c) {
      return '<figure class="poster"><div class="poster__card" style="background:' + c.bg + '"><small>Five stars from me</small><hr><b>' + esc(c.t) + '</b><span>' + c.y + '</span></div><figcaption>' + esc(c.t) + '</figcaption></figure>';
    });
    $('#screenRoll').innerHTML = posters.concat(prints, typo).join('');
  }

  $('#screenRoll').addEventListener('click', function (e) {
    var b = e.target.closest('[data-big]'), d = $('#bigPoster'); if (!b || !d.showModal) return;
    var im = d.querySelector('img'); im.src = b.dataset.big; im.alt = b.getAttribute('aria-label').replace('Enlarge poster', 'Poster'); d.showModal();
  });
  $('#bigPoster').addEventListener('click', function (e) { if (e.target === this) this.close(); });

  /* ---------- the pasted posters drift a little as you scroll ---------- */
  if (!reduceMotion) (function () {
    var imgs = [].slice.call(document.querySelectorAll('.wall img')), busy = false;
    function drift() {
      busy = false; var h = window.innerHeight;
      imgs.forEach(function (im, i) {
        var r = im.parentNode.getBoundingClientRect(); if (r.bottom < -200 || r.top > h + 200) return;
        im.style.setProperty('--p', ((r.top - h * .2) * (i % 2 ? .05 : .09)).toFixed(1) + 'px');
      });
    }
    window.addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(drift); } }, { passive: true });
    drift();
  })();

  /* ---------- hero: stars wired as a network, passing signals downhill into the black hole ---------- */
  (function () {
    var cv = $('#net'), hero = $('#hero'), g = cv.getContext('2d'), W, H, nodes, pulses, seen = true, last = 0;
    function build() {
      W = hero.clientWidth; H = hero.clientHeight; var k = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
      var s = Math.max(1180, Math.min(1.5 * window.innerWidth, 2700)), cx = W / 2, cy = s * .287, seed = 343;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      nodes = []; pulses = [];
      for (var t = 0; t < 900 && nodes.length < 90; t++) {
        var x = rnd() * W, y = rnd() * H, dx = (x - cx) / (s * .255), dy = (y - cy) / (s * .235);
        if (dx * dx + dy * dy < 1 || Math.abs(y - cy) < s * .035) continue;       // keep the disc and the text clear
        if (nodes.some(function (n) { return Math.hypot(n.x - x, n.y - y) < 62; })) continue;
        nodes.push({ x: x, y: y, d: Math.hypot(x - cx, y - cy), r: 1.3 + rnd() * 2, lit: 0, to: [] });
      }
      nodes.forEach(function (n) {
        n.to = nodes.filter(function (m) { return m !== n && m.d < n.d && Math.hypot(m.x - n.x, m.y - n.y) < 170; })
          .sort(function (a, b) { return Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y); }).slice(0, 3);
      });
    }
    function fire(n) { if (n.to.length) pulses.push({ a: n, b: n.to[Math.floor(Math.random() * n.to.length)], t: 0 }); }
    function draw(now) {
      var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      g.clearRect(0, 0, W, H); g.lineWidth = 1; g.strokeStyle = 'rgba(251,243,228,.17)'; g.beginPath();
      nodes.forEach(function (n) { n.to.forEach(function (m) { g.moveTo(n.x, n.y); g.lineTo(m.x, m.y); }); }); g.stroke();
      pulses = pulses.filter(function (p) {
        p.t += dt * 1.1; var a = Math.max(0, p.t - .28), b = Math.min(1, p.t);
        g.strokeStyle = 'rgba(255,214,140,.85)'; g.lineWidth = 1.6; g.beginPath();
        g.moveTo(p.a.x + (p.b.x - p.a.x) * a, p.a.y + (p.b.y - p.a.y) * a); g.lineTo(p.a.x + (p.b.x - p.a.x) * b, p.a.y + (p.b.y - p.a.y) * b); g.stroke();
        if (p.t >= 1 && !p.done) { p.done = 1; p.b.lit = 1; fire(p.b); }
        return p.t < 1.28;
      });
      nodes.forEach(function (n) {
        n.lit = Math.max(0, n.lit - dt * 1.4);
        if (n.lit) { g.fillStyle = 'rgba(255,214,140,' + .3 * n.lit + ')'; g.beginPath(); g.arc(n.x, n.y, n.r + 8 * n.lit, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,240,214,' + (.62 + .38 * n.lit) + ')'; g.beginPath(); g.arc(n.x, n.y, n.r + n.lit, 0, 7); g.fill();
      });
      if (!reduceMotion && seen) { if (Math.random() < dt * 2.2 && nodes.length) fire(nodes[Math.floor(Math.random() * nodes.length)]); requestAnimationFrame(draw); }
    }
    build(); draw(0);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      var was = seen; seen = es[0].isIntersecting; if (seen && !was && !reduceMotion) { last = performance.now(); requestAnimationFrame(draw); }
    }).observe(hero);
    var w0 = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth === w0) return; w0 = window.innerWidth; build(); if (reduceMotion) draw(0); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); if (reduceMotion) draw(0); });
  })();

  /* ---------- favourites ---------- */
  var favs = [
    { title: 'Sing Street', year: '2016', img: 'sing-street', bg: '#a8c9df', line: 'Start a band to impress a girl. Peak strategy. Zero notes.' },
    { title: 'Dazed and Confused', year: '1993', bg: '#f1c04b', line: 'Nothing happens for 102 minutes and it is perfect. Like my weekends.' },
    { title: 'The Grand Budapest Hotel', year: '2014', img: 'grand-budapest', bg: '#fbf3e4', line: 'Symmetry, pastry and a lobby boy. The holy trinity.' },
    { title: 'A Clockwork Orange', year: '1971', bg: '#b5dad2', line: 'Watch it once, think about it forever, recommend it to nobody.' }
  ];
  var flipped = {};
  function renderFavs() {
    $('#favs').innerHTML = favs.map(function (f, i) {
      var on = !!flipped[i];
      var inner = on ? '<small>My review, abridged</small><q>' + esc(f.line) + '</q>'
                     : f.img ? '<img src="assets/img/gallery/screen/' + f.img + '.webp" alt="" width="1000" height="1500" loading="lazy">'
                     : '<small>A favourite</small><hr><b>' + esc(f.title) + '</b><span>' + f.year + '</span>';
      return '<button class="fav lift' + (f.img && !on ? ' fav--poster' : '') + '" type="button" data-i="' + i + '" aria-pressed="' + on + '" aria-label="' + esc(f.title) + ', tap to flip" style="background:' + f.bg + '">' + inner + '</button>';
    }).join('');
  }
  $('#favs').addEventListener('click', function (e) { var b = e.target.closest('.fav'); if (!b) return; var i = b.dataset.i; flipped[i] = !flipped[i]; renderFavs(); $('#favs').querySelector('[data-i="' + i + '"]').focus(); });

  /* ---------- review roulette (my real Letterboxd reviews) ---------- */
  var reviews = [
    { film: 'Primer (2004)', stars: '★★★★★', text: 'Two guys invent time travel and their immediate reactions are to play the stock market and punch a guy in the face.' },
    { film: 'Final Destination 2 (2003)', stars: '★★★½', text: 'think of all the insurance money' },
    { film: 'Ponyo (2008)', stars: '★★★★★', text: 'best goldfish everrr...' },
    { film: 'Challengers (2024)', stars: '★★★★½', text: 'Whiplash lite with a tinge of Saltburn' },
    { film: 'Paranormal Activity: The Ghost Dimension (2015)', stars: '★½', text: 'at least the couples are getting smarter' },
    { film: 'Whisper of the Heart (1995)', stars: '★★★★½', text: 'I envy moon.' },
    { film: 'Final Destination Bloodlines (2025)', stars: '★★★', text: 'this death guy seems kinda creative' },
    { film: 'The Founder (2016)', stars: '★★★★', text: 'a film about monologues and milkshake machine' },
    { film: 'My Neighbor Totoro (1988)', stars: '★★★★★', text: 'Studio ghibli = Therapy' },
    { film: 'Paranormal Activity: The Marked Ones (2014)', stars: '★★½', text: 'this doesn’t make sense, but then again none of them ever did' },
    { film: 'Shiva Baby (2020)', stars: '★★★★', text: 'perfect amounts of unhinged and chaotic' },
    { film: 'Handsome Devil (2016)', stars: '★★★★', text: 'I swear to god, at this time I have never watched a bad irish film.' },
    { film: 'Election (1999)', stars: '★★★★', text: 'promise, progress, peanut' },
    { film: 'A Quiet Place (2018)', stars: '★★★', text: 'speechless' },
    { film: 'The Apartment (1960)', stars: '★★★★★', text: 'this movie is great, everythingwise' }
  ];
  var rev = 0;
  function renderRev() {
    var r = reviews[rev];
    $('#revText').textContent = '“' + r.text + '”';
    $('#revFilm').innerHTML = esc(r.film) + ' <span>' + r.stars + '</span>';
    $('#revCount').textContent = (rev + 1) + ' of ' + reviews.length;
  }
  $('#spin').addEventListener('click', function () { rev = (rev + 1) % reviews.length; renderRev(); });

  /* ---------- recommended viewing ---------- */
  var moods = [
    { id: 'brain', label: 'Brain melters', bg: '#a8c9df', line: 'Films that need a whiteboard. I own one.', films: [
      ['Primer', '2004', '★★★★★', 'Time travel made for about the price of a used car. Bring a flowchart.'],
      ['Tenet', '2020', '★★★★★', 'Entropy runs backwards and so does the dialogue. I loved every second.'],
      ['The Prestige', '2006', '★★★★★', 'Are you watching closely? You were not. Nobody was.'],
      ['Eternal Sunshine of the Spotless Mind', '2004', '★★★★★', 'Memory deletion as a breakup strategy. Peer review pending.'] ] },
    { id: 'ghibli', label: 'Ghibli therapy', bg: '#b5dad2', line: 'Cheaper than therapy, better food.', films: [
      ['Ponyo', '2008', '★★★★★', 'Best goldfish ever. This is not up for debate.'],
      ['My Neighbor Totoro', '1988', '★★★★★', 'A giant fluffy forest spirit waits for the bus. Same, buddy.'],
      ['Howl’s Moving Castle', '2004', '★★★★★', 'A castle with legs and a wizard with hair problems.'],
      ['Whisper of the Heart', '1995', '★★★★½', 'A girl, a library card and a cat on a train. I envy moon.'] ] },
    { id: 'wes', label: 'Wes symmetry', bg: '#f4c7cc', line: 'Centred, pastel, and somebody has a sad dad.', films: [
      ['The Grand Budapest Hotel', '2014', '★★★★★', 'Symmetry, pastry and a lobby boy. The holy trinity.'],
      ['Asteroid City', '2023', '★★★★★', 'An alien shows up and the grief stays exactly where it was.'],
      ['Isle of Dogs', '2018', '★★★★★', 'Stop-motion dogs with better dialogue than most humans.'],
      ['The French Dispatch', '2021', '★★★★★', 'A magazine you can watch. Footnotes included.'] ] },
    { id: 'desi', label: 'Desi gems', bg: '#f1c04b', line: 'For when the half-star 90s rewatches wear off.', films: [
      ['Ship of Theseus', '2012', '★★★★★', 'A philosophy exam that somehow makes you cry.'],
      ['Gangs of Wasseypur', '2012', '★★★★★', 'Five hours, three generations, zero chill.'],
      ['Zindagi Na Milegi Dobara', '2011', '★★★★', 'Three friends, one road trip, several life crises in Spain.'] ] },
    { id: 'nerd', label: 'Nerd fuel', bg: '#e7d3f2', line: 'Physics-adjacent. Do not check the maths.', films: [
      ['Project Hail Mary', '2026', '★★★★★', 'A teacher saves the sun with lab skills and a rock friend.'],
      ['Dune: Part Two', '2024', '★★★★★', 'Sand, worms and a very loud foghorn of a score.'],
      ['Flow', '2024', '★★★★★', 'A cat, a flood, no dialogue. Still the best acting of the year.'],
      ['Your Name.', '2016', '★★★★★', 'A comet, a body swap and the most beautiful sky ever drawn.'] ] },
    { id: 'cry', label: 'Quietly wrecked', bg: '#f4a3b0', line: 'Films that leave you sitting through the credits.', films: [
      ['Perfect Days', '2023', '★★★★★', 'A man cleans toilets in Tokyo and is happier than all of us.'],
      ['The Apartment', '1960', '★★★★★', 'Great, everythingwise. My words, and I stand by them.'],
      ['Monster', '2023', '★★★★★', 'Same story three times. You are wrong about it twice.'],
      ['Sing Street', '2016', '★★★★★', 'Start a band to impress a girl. Peak strategy.'] ] }
  ];
  var mood = 'brain';
  function renderMoods() {
    var cur = moods.filter(function (m) { return m.id === mood; })[0];
    $('#moods').innerHTML = moods.map(function (m) {
      return '<button class="chip" type="button" data-id="' + m.id + '" aria-pressed="' + (m.id === mood) + '" style="background:' + m.bg + '">' + esc(m.label) + '</button>';
    }).join('');
    $('#moodLine').textContent = cur.line;
    $('#recs').innerHTML = cur.films.map(function (f) {
      return '<article class="rec lift" style="background:' + cur.bg + '"><span>' + f[1] + ' · <em>' + f[2] + '</em></span><h3>' + esc(f[0]) + '</h3><p>' + esc(f[3]) + '</p></article>';
    }).join('');
  }
  $('#moods').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; mood = b.dataset.id; renderMoods(); });

  /* ---------- physics shelf ---------- */
  var books = [
    ['Feynman Lectures', 'The Feynman Lectures on Physics', 'Richard Feynman, Robert Leighton, Matthew Sands', 'All levels · three volumes', '#a3243b', '#fbf3e4', 250, 'Three volumes of a man having more fun with physics than you are.', 'you want to understand why, not just how.'],
    ['Kleppner & Kolenkow', 'An Introduction to Mechanics', 'Daniel Kleppner, Robert Kolenkow', 'First year', '#f1c04b', '#2b1a2e', 220, 'Blocks on inclines, but emotionally devastating.', 'you think you already know mechanics.'],
    ['Taylor', 'Classical Mechanics', 'John R. Taylor', 'Undergraduate', '#b5dad2', '#2b1a2e', 205, 'The kind older sibling of Goldstein.', 'you want Lagrangians without tears.'],
    ['Goldstein', 'Classical Mechanics', 'Herbert Goldstein, Charles Poole, John Safko', 'Graduate', '#2b1a2e', '#fbf3e4', 255, 'Lagrangians until you start dreaming in them.', 'Taylor felt too kind.'],
    ['Griffiths E&M', 'Introduction to Electrodynamics', 'David J. Griffiths', 'Undergraduate', '#f4c7cc', '#2b1a2e', 235, 'Made a whole generation say del cross with confidence.', 'Maxwell keeps winning arguments with you.'],
    ['Griffiths QM', 'Introduction to Quantum Mechanics', 'David J. Griffiths, Darrell F. Schroeter', 'Undergraduate', '#a8c9df', '#2b1a2e', 225, 'Shut up and calculate, but politely, with footnotes.', 'you want the first honest look at a wavefunction.'],
    ['Sakurai', 'Modern Quantum Mechanics', 'J. J. Sakurai, Jim Napolitano', 'Graduate', '#5b2b74', '#fbf3e4', 245, 'Bra-ket boot camp. Starts with Stern–Gerlach and never lets go.', 'Griffiths QM felt like a warm-up.'],
    ['Schroeder', 'An Introduction to Thermal Physics', 'Daniel V. Schroeder', 'Undergraduate', '#f4a3b0', '#2b1a2e', 210, 'Entropy, explained before it wins.', 'stat mech has always felt like magic.'],
    ['Kittel', 'Introduction to Solid State Physics', 'Charles Kittel', 'Undergraduate', '#1f6b5c', '#fbf3e4', 230, 'Phonons, bands and Fermi surfaces. Crystals have feelings too.', 'you want to know why copper conducts and glass does not.'],
    ['Carroll GR', 'Spacetime and Geometry', 'Sean M. Carroll', 'Graduate', '#e7d3f2', '#2b1a2e', 240, 'General relativity without crying. Mostly.', 'you want curved spacetime with a friendly narrator.'],
    ['Carroll & Ostlie', 'An Introduction to Modern Astrophysics', 'Bradley W. Carroll, Dale A. Ostlie', 'Undergraduate', '#d99a2b', '#2b1a2e', 262, 'A doorstop that covers everything above your head.', 'you want one book for the whole sky.'],
    ['Bevington', 'Data Reduction and Error Analysis for the Physical Sciences', 'Philip R. Bevington, D. Keith Robinson', 'Every lab, forever', '#fbf3e4', '#2b1a2e', 215, 'Error bars: the origin story.', 'your plot has points but no uncertainties.']
  ];
  var book = 0;
  function renderShelf() {
    $('#shelf').innerHTML = books.map(function (b, i) {
      return '<button class="spine" type="button" data-i="' + i + '" aria-pressed="' + (i === book) + '" aria-label="' + esc(b[1] + ' by ' + b[2]) + '" style="height:' + b[6] + 'px;background:' + b[4] + ';color:' + b[5] + '"><span>' + esc(b[0]) + '</span></button>';
    }).join('');
    var b = books[book];
    $('#bookLevel').textContent = b[3];
    $('#bookTitle').textContent = b[1];
    $('#bookAuthor').textContent = b[2];
    $('#bookReview').textContent = '“' + b[7] + '”';
    $('#bookIf').textContent = 'Read it if: ' + b[8];
  }
  $('#shelf').addEventListener('click', function (e) { var b = e.target.closest('.spine'); if (!b) return; book = +b.dataset.i; renderShelf(); $('#shelf').querySelector('[data-i="' + book + '"]').focus(); });

  /* ---------- jukebox: four tiny original tunes, synthesised live ---------- */
  var tracks = [
    { id: 'lobby', side: 'SIDE A · 3/4 TIME', name: 'Lobby Boy Waltz', bg: '#f4c7cc', note: 'Pastel strings energy for a very symmetrical hotel.' },
    { id: 'horse', side: 'SIDE B · SLOW', name: 'Sad Horse Lounge', bg: '#a8c9df', note: 'A washed-up sitcom star stares at a pool. Jazz chords.' },
    { id: 'organ', side: 'SIDE C · DRONE', name: 'Tesseract Organ', bg: '#e7d3f2', note: 'Big organ chords for floating behind a bookshelf in 5D.' },
    { id: 'garage', side: 'SIDE D · FAST', name: 'Garage Band, Dublin', bg: '#f1c04b', note: 'Four chords and one loud boy trying to impress someone.' }
  ];
  var ctx = null, bus = null, timer = null, playing = null;
  function stopAudio() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (bus) { try { bus.disconnect(); } catch (e) {} bus = null; }
    playing = null; renderTracks();
  }
  function play(t) {
    stopAudio();
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    bus = ctx.createGain(); bus.gain.value = 0.18; bus.connect(ctx.destination);
    var out = bus, t0 = ctx.currentTime + 0.05;
    function f(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function note(m, at, dur, wave, vol, attack, release) {
      var o = ctx.createOscillator(), g = ctx.createGain(), s = t0 + at;
      o.type = wave; o.frequency.value = f(m);
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(vol, s + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur + release);
      o.connect(g); g.connect(out); o.start(s); o.stop(s + dur + release + 0.05);
    }
    var len = 0, beat, chords, tune;
    if (t === 'lobby') {
      beat = 0.4;
      chords = [[50, 62, 66, 69], [55, 59, 62, 67], [57, 61, 64, 69], [50, 62, 66, 69], [47, 59, 62, 66], [55, 59, 62, 67], [57, 61, 64, 67], [50, 62, 66, 69]];
      tune = [74, 78, 81, 79, 76, 74, 76, 73, 69, 71, 74, 78, 76, 73, 74, 0];
      chords.forEach(function (c, i) {
        var b = i * 3 * beat;
        note(c[0] - 12, b, beat * 0.9, 'triangle', 0.5, 0.01, 0.2);
        [1, 2].forEach(function (k) { note(c[1], b + k * beat, beat * 0.4, 'triangle', 0.25, 0.01, 0.1); note(c[2], b + k * beat, beat * 0.4, 'triangle', 0.25, 0.01, 0.1); });
        var m1 = tune[(i * 2) % tune.length], m2 = tune[(i * 2 + 1) % tune.length];
        if (m1) note(m1, b, beat * 1.8, 'sine', 0.35, 0.02, 0.3);
        if (m2) note(m2, b + 2 * beat, beat * 0.9, 'sine', 0.3, 0.02, 0.3);
      });
      len = chords.length * 3 * beat + 1;
    } else if (t === 'horse') {
      beat = 0.85;
      chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65], [57, 60, 64, 67], [50, 53, 57, 60], [52, 56, 59, 62], [57, 60, 64, 69]];
      tune = [76, 72, 71, 69, 74, 72, 76, 0, 77, 76, 74, 72, 71, 68, 69, 0];
      chords.forEach(function (c, i) {
        var b = i * 2 * beat;
        c.forEach(function (m, k) { note(m, b + k * 0.06, beat * 1.6, 'sine', 0.22, 0.01, 0.8); });
        note(c[0] - 12, b, beat * 1.8, 'sine', 0.35, 0.01, 0.6);
        if (tune[i * 2]) note(tune[i * 2], b + 0.1, beat * 0.9, 'triangle', 0.3, 0.005, 0.6);
        if (tune[i * 2 + 1]) note(tune[i * 2 + 1], b + beat, beat * 0.9, 'triangle', 0.26, 0.005, 0.6);
      });
      len = chords.length * 2 * beat + 2;
    } else if (t === 'organ') {
      var step = 2.4;
      chords = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [40, 55, 59, 64], [45, 57, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [45, 57, 64, 69]];
      chords.forEach(function (c, i) {
        var b = i * step;
        c.forEach(function (m) { note(m, b, step * 0.95, 'sine', 0.18, 0.4, 0.6); note(m + 12, b, step * 0.95, 'triangle', 0.06, 0.5, 0.6); });
        for (var k = 0; k < 8; k++) note(c[1 + (k % 3)] + 12, b + k * (step / 8), 0.12, 'sine', 0.08, 0.005, 0.15);
      });
      len = chords.length * step + 1.5;
    } else {
      beat = 0.21;
      var prog = [[55, 59, 62], [50, 54, 57], [52, 55, 59], [48, 52, 55]];
      var riff = [79, 79, 81, 83, 81, 79, 76, 78, 74, 74, 76, 78, 79, 78, 74, 0];
      for (var r = 0; r < 2; r++) prog.forEach(function (c, i) {
        var b = (r * 4 + i) * 8 * beat;
        for (var k = 0; k < 8; k++) {
          note(c[0] - 12, b + k * beat, beat * 0.7, 'square', 0.12, 0.005, 0.05);
          if (k % 2 === 0) c.forEach(function (m) { note(m, b + k * beat, beat * 0.5, 'sawtooth', 0.045, 0.005, 0.05); });
        }
        for (var q = 0; q < 4; q++) { var m = riff[(i * 4 + q) % riff.length]; if (m) note(m, b + q * 2 * beat, beat * 1.6, 'square', 0.09, 0.005, 0.08); }
      });
      len = 8 * 8 * beat + 0.8;
    }
    playing = t; renderTracks();
    timer = setTimeout(stopAudio, len * 1000);
  }
  function renderTracks() {
    $('#tracks').innerHTML = tracks.map(function (t) {
      var on = playing === t.id;
      return '<button class="track lift" type="button" data-id="' + t.id + '" aria-pressed="' + on + '" style="background:' + t.bg + '"><small>' + t.side + '</small><b>' + esc(t.name) + '</b><span>' + esc(t.note) + '</span><em>' + (on ? 'Playing… press to stop' : 'Press to play') + '</em></button>';
    }).join('');
    var cur = tracks.filter(function (t) { return t.id === playing; })[0];
    $('#now').innerHTML = cur
      ? (reduceMotion ? '' : '<div class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>') + '<p><strong>Now playing:</strong> ' + esc(cur.name) + '</p><button class="btn btn--sm" type="button" id="stop">Stop</button>'
      : '<p style="color:#5a4a5c">Turn your sound on and press a record.</p>';
  }
  $('#tracks').addEventListener('click', function (e) {
    var b = e.target.closest('.track'); if (!b) return;
    if (playing === b.dataset.id) stopAudio(); else play(b.dataset.id);
  });
  $('#now').addEventListener('click', function (e) { if (e.target.id === 'stop') stopAudio(); });

  /* ---------- confidence dial ---------- */
  function renderDial() {
    var sg = parseFloat($('#sigma').value);
    $('#sigmaLabel').textContent = sg.toFixed(1) + 'σ';
    $('#sigmaVerdict').textContent = sg < 1 ? 'Claim: “my code works”. Status: works on my machine.' :
      sg < 2 ? 'Claim: “this film is underrated”. Status: one friend agrees.' :
      sg < 3 ? 'Claim: “I can explain the ending of Primer”. Status: please bring a flowchart.' :
      sg < 5 ? 'Claim: “it’s evidence”. Status: looks real, still not a press release.' :
      'Claim: “discovery”. Status: 5σ. Now we can tweet about it.';
  }
  $('#sigma').addEventListener('input', renderDial);

  renderModes(); renderTake(); renderProjects(); renderGallery(); renderFavs(); renderRev();
  renderMoods(); renderShelf(); renderTracks(); renderDial();
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- visitor ticket ---------- */
  // Stays hidden unless a counter address is set and it answers with a number.
  var ticket = $('#ticket'), counter = ticket && ticket.dataset.counter;
  if (counter && window.fetch) {
    fetch(counter, { method: 'POST', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !(d.count > 0)) return;
        $('#ticketCount').textContent = String(d.count).padStart(4, '0');
        ticket.hidden = false;
      })
      .catch(function () {});
  }
})();
