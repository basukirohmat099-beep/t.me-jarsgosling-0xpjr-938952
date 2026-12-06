/* ==========================================================
   Yuko Engineers – script bersama (portofolio + dashboard)
   Efek: blur-in, scramble decode, count-up, tilt 3D,
   progress scroll, grafik, heatmap, checklist.
   Tanpa library. Aman untuk "reduced motion".
   ========================================================== */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GLYPHS = '!<>-_\\/[]{}=+*^?#%$&01';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- Scramble decode ---------- */
  function scramble(el, text, duration) {
    duration = duration || 1000;
    if (reduce) { el.textContent = text; return Promise.resolve(); }
    var start = performance.now();
    var jadwal = text.split('').map(function (ch, i) {
      var awal = (i / text.length) * duration * 0.5;
      return { ch: ch, from: awal, to: awal + duration * 0.5 };
    });
    return new Promise(function (selesai) {
      (function frame(now) {
        var t = now - start, hasil = '', beres = 0;
        jadwal.forEach(function (j) {
          if (j.ch === ' ') { hasil += ' '; beres++; }
          else if (t >= j.to) { hasil += j.ch; beres++; }
          else if (t >= j.from) { hasil += GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; }
          else { hasil += '\u00A0'; }
        });
        el.textContent = hasil;
        if (beres < jadwal.length) requestAnimationFrame(frame);
        else { el.textContent = text; selesai(); }
      })(start);
    });
  }

  /* ---------- Count-up ---------- */
  function countUp(el) {
    var target = parseFloat(el.dataset.count), dur = 1800;
    var node = el.firstChild;
    if (reduce) { node.nodeValue = String(target); return; }
    var start = performance.now();
    (function frame(now) {
      var p = Math.min((now - start) / dur, 1);
      node.nodeValue = String(Math.round(target * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  }

  /* ---------- Muncul saat di-scroll ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      io.unobserve(el);
      if (el.hasAttribute('data-blur')) el.classList.add('in');
      if (el.hasAttribute('data-scramble')) scramble(el, el.dataset.scramble, 1100);
      if (el.hasAttribute('data-count')) countUp(el);
      if (el.hasAttribute('data-bar')) el.style.width = el.dataset.bar + '%';
      if (el.hasAttribute('data-reveal')) el.classList.add('in');
      if (el.id === 'grafik') drawChart(currentSet);
    });
  }, { threshold: 0.3 });

  function mulai() {
  $$('[data-blur], [data-scramble], [data-count], [data-bar], [data-reveal], #grafik').forEach(function (el) {
    if (el.hasAttribute('data-scramble')) el.textContent = '\u00A0';
    if (el.hasAttribute('data-count')) el.insertBefore(document.createTextNode('0'), el.firstChild);
    io.observe(el);
  });

  /* ---------- Peran yang berganti (scramble) ---------- */
  var peranEl = $('#peran');
  if (peranEl) {
    var peran = ['Web Developer', 'JavaScript Engineer', 'Python Tinkerer', 'CSS Wizard'];
    var pi = 0;
    (function putar() {
      scramble(peranEl, peran[pi % peran.length], 900).then(function () { pi++; setTimeout(putar, 2400); });
    })();
  }

  }
  if (window.__introAktif) window.addEventListener('intro-selesai', mulai, { once: true });
  else mulai();

  /* ---------- Logo: acak ulang saat disentuh ---------- */
  var logo = $('.logo .nm');
  if (logo) {
    var asli = logo.textContent;
    logo.parentElement.addEventListener('mouseenter', function () { scramble(logo, asli, 600); });
  }

  /* ---------- Progress scroll (smooth) ---------- */
  var bar = $('#progress'), tick = false;
  function updateProgress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? window.scrollY / h : 0) + ')';
    tick = false;
  }
  if (bar) {
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(updateProgress); } }, { passive: true });
    updateProgress();
  }

  /* ---------- Tilt 3D pada foto ---------- */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    $$('.panggung').forEach(function (p) {
      var foto = $('.foto', p), base = foto.classList.contains('miring-kiri') ? -3 : 2.5;
      p.addEventListener('pointermove', function (e) {
        var r = p.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        foto.style.transform = 'perspective(900px) rotateX(' + (-y * 14).toFixed(2) + 'deg) rotateY(' + (x * 16).toFixed(2) + 'deg) rotate(' + base + 'deg)';
      });
      p.addEventListener('pointerleave', function () { foto.style.transform = ''; });
    });
  }

  /* ==========================================================
     DASHBOARD
     ========================================================== */
  var datasets = {
    minggu: { satuan: 'commit', cols: [['Sen', 12], ['Sel', 18], ['Rab', 9], ['Kam', 22], ['Jum', 16], ['Sab', 7], ['Min', 14]] },
    bulan:  { satuan: 'commit', cols: [['M1', 58], ['M2', 74], ['M3', 49], ['M4', 91], ['M5', 67], ['M6', 83], ['M7', 72]] },
    tahun:  { satuan: 'commit', cols: [['Mei', 210], ['Jun', 260], ['Jul', 190], ['Agu', 320], ['Sep', 280], ['Okt', 350], ['Nov', 300]] }
  };
  var currentSet = 'minggu';
  var warna = ['var(--yellow)', 'var(--pink)', 'var(--mint)', 'var(--blue)', 'var(--orange)', 'var(--violet)', 'var(--yellow)'];
  var chart = $('#grafik'), sumbu = $('#sumbu');

  function drawChart(key) {
    if (!chart) return;
    currentSet = key;
    var d = datasets[key], max = Math.max.apply(null, d.cols.map(function (c) { return c[1]; }));
    if (!chart.children.length) {
      d.cols.forEach(function (c, i) {
        var k = document.createElement('div'); k.className = 'kol';
        k.innerHTML = '<div class="batang" style="--c:' + warna[i] + '"></div>';
        chart.appendChild(k);
        var s = document.createElement('span'); sumbu.appendChild(s);
      });
    }
    d.cols.forEach(function (c, i) {
      var k = chart.children[i], h = Math.round((c[1] / max) * 92);
      k.dataset.v = c[1] + ' ' + d.satuan;
      k.style.setProperty('--h', h + '%');
      sumbu.children[i].textContent = c[0];
      requestAnimationFrame(function () { requestAnimationFrame(function () { k.firstChild.style.height = h + '%'; }); });
    });
  }
  $$('.seg button[data-set]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.seg button[data-set]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      drawChart(b.dataset.set);
    });
  });

  // Heatmap kontribusi (angka acak tetap, supaya hasilnya konsisten)
  var heat = $('#heat');
  if (heat) {
    var seed = 20261129;
    var rnd = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (var i = 0; i < 7 * 24; i++) {
      var s = document.createElement('span'), r = rnd(), lv = r < 0.28 ? 0 : r < 0.5 ? 1 : r < 0.72 ? 2 : r < 0.9 ? 3 : 4;
      if (lv) s.className = 'l' + lv;
      s.style.setProperty('--i', i);
      heat.appendChild(s);
    }
  }

  // Sapaan & tanggal
  var tgl = $('#tanggal'), sapa = $('#sapa');
  if (tgl) {
    var now = new Date(), jam = now.getHours();
    tgl.textContent = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 19 ? 'Selamat sore' : 'Selamat malam';
    if (sapa) sapa.dataset.scramble = salam + ', Yuko!';
  }

  // Checklist
  var todos = $$('.todo input'), info = $('#todo-info');
  function hitungTodo() {
    var n = todos.filter(function (t) { return t.checked; }).length;
    if (info) info.textContent = n + ' / ' + todos.length + ' selesai';
  }
  todos.forEach(function (t) { t.addEventListener('change', hitungTodo); });
  hitungTodo();

  // Scrollspy sidebar
  var links = $$('.side nav a[href^="#"]');
  if (links.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    links.forEach(function (a) { var t = $(a.getAttribute('href')); if (t) spy.observe(t); });
  }
})();
