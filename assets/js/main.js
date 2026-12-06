(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function cssVar(name) {
    return getComputedStyle(root).getPropertyValue(name).trim();
  }

  /* ---------- Year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Theme ---------- */
  var themeListeners = [];
  var themeBtn = document.getElementById('theme-toggle');
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#07080f' : '#f7f4ee');
    try { localStorage.setItem('theme', t); } catch (e) {}
    themeListeners.forEach(function (fn) { fn(); });
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  /* ---------- Nav: scrolled state, mobile menu, scroll-spy ---------- */
  var nav = document.querySelector('.nav');
  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var menuBtn = document.getElementById('menu-toggle');
  var links = document.getElementById('nav-links');
  function closeMenu() {
    links.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
  }
  if (menuBtn && links) {
    menuBtn.addEventListener('click', function () {
      var open = links.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__links a'));
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) spy.observe(s);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Toast & copy email ---------- */
  var toast = document.getElementById('toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }
  var copyBtn = document.getElementById('copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      var done = function () { showToast('Email copied to clipboard'); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(done, function () { window.prompt('Copy my email:', email); });
      } else {
        window.prompt('Copy my email:', email);
      }
    });
  }

  /* ---------- Lightbox ---------- */
  var lb = document.getElementById('lightbox');
  if (lb && typeof lb.showModal === 'function') {
    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('.lightbox__cap');
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a.zoom');
      if (!a) return;
      e.preventDefault();
      lbImg.src = a.getAttribute('href');
      var cap = a.getAttribute('data-caption') || '';
      lbImg.alt = cap;
      lbCap.textContent = cap;
      lb.showModal();
    });
    lb.querySelector('.lightbox__close').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  }

  /* ---------- Starfield ---------- */
  (function starfield() {
    var c = document.getElementById('sky');
    if (!c) return;
    var ctx = c.getContext('2d');
    var stars = [], w = 0, h = 0, dpr = 1, raf = null, visible = true;

    function seed() {
      var rect = c.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(420, (w * h) / 3600));
      stars = [];
      for (var i = 0; i < n; i++) {
        var big = Math.random() < 0.06;
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: big ? 0.9 + Math.random() * 0.9 : 0.3 + Math.random() * 0.7,
          a: 0.25 + Math.random() * 0.65,
          tw: 0.4 + Math.random() * 1.6,
          ph: Math.random() * Math.PI * 2,
          warm: Math.random() < 0.18
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = reduceMotion ? s.a : s.a * (0.65 + 0.35 * Math.sin(t * 0.001 * s.tw + s.ph));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.warm ? '#f8d9a8' : '#e9e6ff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop(t) {
      draw(t);
      if (visible && !reduceMotion) raf = requestAnimationFrame(loop);
    }

    seed();
    draw(0);
    if (!reduceMotion) raf = requestAnimationFrame(loop);

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { seed(); draw(performance.now()); }, 150);
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible && !reduceMotion && !raf) raf = requestAnimationFrame(loop);
        if (!visible && raf) { cancelAnimationFrame(raf); raf = null; }
      }).observe(c);
    }
  })();

  /* ---------- Live 2D Ising model (checkerboard Metropolis) ---------- */
  (function ising() {
    var canvas = document.getElementById('ising-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var L = canvas.width, N = L * L;
    var spins = new Int8Array(N);
    var img = ctx.createImageData(L, L);
    var slider = document.getElementById('s-temp');
    var oT = document.getElementById('o-temp'), oM = document.getElementById('o-mag'), oE = document.getElementById('o-en');
    var playBtn = document.getElementById('sim-play');
    var T = +slider.value, running = !reduceMotion, visible = false, raf = null;
    var a4 = 0, a8 = 0;

    function setT(v) {
      T = v;
      a4 = Math.exp(-4 / T); a8 = Math.exp(-8 / T);
      oT.textContent = T.toFixed(2);
      var pc = (T - slider.min) / (slider.max - slider.min) * 100;
      slider.style.setProperty('--p', pc + '%');
    }
    function randomise() { for (var i = 0; i < N; i++) spins[i] = Math.random() < 0.5 ? 1 : -1; draw(); }
    function cold() { for (var i = 0; i < N; i++) spins[i] = 1; draw(); }

    function sweep() {
      for (var parity = 0; parity < 2; parity++) {
        for (var y = 0; y < L; y++) {
          var up = ((y + L - 1) % L) * L, down = ((y + 1) % L) * L, row = y * L;
          for (var x = (y + parity) & 1; x < L; x += 2) {
            var i = row + x;
            var nn = spins[up + x] + spins[down + x] + spins[row + (x + 1) % L] + spins[row + (x + L - 1) % L];
            var de = 2 * spins[i] * nn;
            if (de <= 0 || (de === 4 && Math.random() < a4) || (de === 8 && Math.random() < a8)) spins[i] = -spins[i];
          }
        }
      }
    }

    function colours() {
      var dark = root.getAttribute('data-theme') === 'dark';
      return dark ? [[244, 183, 96], [17, 19, 34]] : [[181, 101, 29], [247, 244, 238]];
    }

    function draw() {
      var c = colours(), d = img.data, m = 0, e = 0;
      for (var i = 0; i < N; i++) {
        var s = spins[i], col = s > 0 ? c[0] : c[1], k = 4 * i;
        d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
        m += s;
        var x = i % L, y = (i - x) / L;
        e -= s * (spins[y * L + (x + 1) % L] + spins[((y + 1) % L) * L + x]);
      }
      ctx.putImageData(img, 0, 0);
      oM.textContent = (m / N).toFixed(2);
      oE.textContent = (e / N).toFixed(2);
    }

    function loop() {
      if (running && visible) {
        sweep(); sweep();
        draw();
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    }
    function kick() { if (!raf && running && visible) raf = requestAnimationFrame(loop); }

    slider.addEventListener('input', function () { setT(+slider.value); });
    document.getElementById('sim-hot').addEventListener('click', randomise);
    document.getElementById('sim-cold').addEventListener('click', cold);
    document.getElementById('sim-tc').addEventListener('click', function () { slider.value = 2.269; setT(2.269); });
    playBtn.addEventListener('click', function () {
      running = !running;
      playBtn.textContent = running ? 'Pause' : 'Play';
      kick();
    });
    playBtn.textContent = running ? 'Pause' : 'Play';
    themeListeners.push(draw);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(canvas);
    } else {
      visible = true;
    }
    setT(T);
    randomise();
    kick();
  })();
})();
