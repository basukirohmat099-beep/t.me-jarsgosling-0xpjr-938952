/* ==========================================================
   Yuko Engineers – Intro, pilih lagu, dan pemutar musik
   Alur: loading sampai 100% -> disuruh pilih 1 dari 2 lagu
         -> lagu diputar dari folder "lagu/" -> website terbuka.
   ----------------------------------------------------------
   GANTI LAGU: taruh file di folder lagu/ lalu ubah daftar
   LAGU di bawah (judul dan nama file).
   ========================================================== */
(function () {
  var LAGU = [
    { judul: 'Lagu 1', file: 'lagu/lagu.mp3',  warna: 'var(--yellow)' },
    { judul: 'Lagu 2', file: 'lagu/lagu2.mp3', warna: 'var(--pink)' }
  ];
  var VOLUME = 0.8;

  var K_LAGU = 'yuko-lagu', K_WAKTU = 'yuko-waktu', K_MAIN = 'yuko-main';
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GLYPHS = '!<>-_\\/[]{}=+*^?#%$&01';

  function simpan(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function baca(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, cls, inner) { var n = document.createElement(tag); if (cls) n.className = cls; if (inner != null) n.innerHTML = inner; return n; }

  /* scramble kecil untuk teks status */
  function scramble(node, text, dur) {
    if (reduce) { node.textContent = text; return; }
    var t0 = performance.now(), dur2 = dur || 700;
    (function f(now) {
      var t = now - t0, out = '', done = 0;
      for (var i = 0; i < text.length; i++) {
        var from = (i / text.length) * dur2 * 0.5, to = from + dur2 * 0.5;
        if (text[i] === ' ' || t >= to) { out += text[i]; done++; }
        else if (t >= from) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        else out += '\u00A0';
      }
      node.textContent = out;
      if (done < text.length) requestAnimationFrame(f); else node.textContent = text;
    })(t0);
  }

  /* ---------- Ikon ---------- */
  var IKON = {
    main:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    jeda:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    ganti: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l9-7zM16 5h3v14h-3z"/></svg>',
    suara: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="g" d="M16.5 8.5c1.6 1.8 1.6 5.2 0 7"/></svg>',
    bisu:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="g" d="M16 9l5 6M21 9l-5 6"/></svg>'
  };

  /* ==========================================================
     AUDIO
     ========================================================== */
  var audio = new Audio();
  audio.loop = true; audio.preload = 'auto'; audio.volume = 0;
  var idx = 0, bisu = false, pemutar = null, sedangMain = false, fadeId = null;

  function fadeKe(v, ms) {
    cancelAnimationFrame(fadeId);
    if (reduce || !ms) { audio.volume = v; return; }
    var v0 = audio.volume, t0 = performance.now();
    (function f(now) {
      var p = Math.min((now - t0) / ms, 1);
      audio.volume = Math.max(0, Math.min(1, v0 + (v - v0) * p));
      if (p < 1) fadeId = requestAnimationFrame(f);
    })(t0);
  }

  function muatLagu(i, waktu) {
    idx = i;
    audio.src = LAGU[i].file;
    if (waktu) {
      audio.addEventListener('loadedmetadata', function set() {
        audio.removeEventListener('loadedmetadata', set);
        try { audio.currentTime = waktu; } catch (e) {}
      });
    }
    simpan(K_LAGU, String(i));
    perbaruiUI();
  }

  function putar() {
    var p = audio.play();
    if (p && p.then) {
      return p.then(function () { sedangMain = true; simpan(K_MAIN, '1'); fadeKe(bisu ? 0 : VOLUME, 1500); perbaruiUI(); return true; })
              .catch(function () { sedangMain = false; perbaruiUI(); return false; });
    }
    sedangMain = true; perbaruiUI(); return Promise.resolve(true);
  }
  function jeda() {
    fadeKe(0, 400);
    setTimeout(function () { audio.pause(); }, 420);
    sedangMain = false; simpan(K_MAIN, '0'); perbaruiUI();
  }

  audio.addEventListener('error', function () {
    sedangMain = false; perbaruiUI();
    toast('File lagu tidak ditemukan. Taruh di folder lagu/ (' + LAGU[idx].file + ')');
  });

  /* simpan posisi supaya lagu lanjut di halaman lain */
  var lastSave = 0;
  audio.addEventListener('timeupdate', function () {
    var n = Date.now(); if (n - lastSave < 1000) return; lastSave = n;
    simpan(K_WAKTU, String(audio.currentTime));
  });
  window.addEventListener('pagehide', function () { simpan(K_WAKTU, String(audio.currentTime)); });

  /* ==========================================================
     PEMUTAR MINI
     ========================================================== */
  function toast(teks) {
    if (!pemutar) return;
    var t = $('.toast', pemutar); if (!t) return;
    t.textContent = teks; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 4500);
  }
  function $(s, r) { return (r || document).querySelector(s); }

  function perbaruiUI() {
    if (!pemutar) return;
    $('.pj', pemutar).textContent = LAGU[idx].judul;
    $('.piringan', pemutar).classList.toggle('putar', sedangMain);
    $('.piringan', pemutar).style.setProperty('--c', LAGU[idx].warna);
    var bMain = $('[data-aksi="main"]', pemutar);
    bMain.innerHTML = sedangMain ? IKON.jeda : IKON.main;
    bMain.setAttribute('aria-label', sedangMain ? 'Jeda musik' : 'Putar musik');
    var bBisu = $('[data-aksi="bisu"]', pemutar);
    bBisu.innerHTML = bisu ? IKON.bisu : IKON.suara;
    bBisu.setAttribute('aria-label', bisu ? 'Nyalakan suara' : 'Bisukan');
    $('.ket', pemutar).textContent = sedangMain ? 'Sedang diputar' : 'Musik dijeda';
  }

  function bangunPemutar() {
    if (pemutar) return;
    pemutar = el('div', 'pemutar card',
      '<div class="piringan mini" aria-hidden="true"></div>' +
      '<div class="info"><small class="ket">Musik</small><b class="pj"></b></div>' +
      '<button type="button" class="ib" data-aksi="main"></button>' +
      '<button type="button" class="ib" data-aksi="ganti" aria-label="Ganti lagu">' + IKON.ganti + '</button>' +
      '<button type="button" class="ib" data-aksi="bisu"></button>' +
      '<div class="toast" role="status"></div>');
    document.body.appendChild(pemutar);
    pemutar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-aksi]'); if (!b) return;
      var a = b.dataset.aksi;
      if (a === 'main') { sedangMain ? jeda() : putar(); }
      if (a === 'ganti') {
        var lanjut = (idx + 1) % LAGU.length, adaMain = sedangMain;
        fadeKe(0, 250);
        setTimeout(function () { muatLagu(lanjut, 0); putar(); }, 260);
      }
      if (a === 'bisu') { bisu = !bisu; fadeKe(bisu ? 0 : VOLUME, 300); perbaruiUI(); }
    });
    perbaruiUI();
  }

  /* ==========================================================
     INTRO (loading -> pilih lagu)
     ========================================================== */
  var PESAN = [
    [0, 'Memanaskan mesin...'], [20, 'Merakit JavaScript...'], [45, 'Mewarnai CSS...'],
    [70, 'Memberi makan Python...'], [92, 'Hampir siap!']
  ];

  function selesaiIntro(intro) {
    bangunPemutar();
    pemutar.classList.add('masuk');
    intro.classList.add('keluar');
    var beres = false;
    function akhir() {
      if (beres) return; beres = true;
      intro.remove(); html.classList.remove('intro-aktif');
      window.dispatchEvent(new Event('intro-selesai'));
    }
    intro.addEventListener('transitionend', function (e) { if (e.target === intro) akhir(); });
    setTimeout(akhir, reduce ? 50 : 1300);
  }

  function bangunIntro() {
    var intro = el('div', '', '');
    intro.id = 'intro';
    intro.setAttribute('role', 'dialog'); intro.setAttribute('aria-modal', 'true'); intro.setAttribute('aria-label', 'Pembuka website');
    intro.innerHTML =
      '<div class="intro-isi">' +
        '<section class="fase fase-muat on" aria-live="polite">' +
          '<span class="lang l-js intro-logo">Y</span>' +
          '<div class="persen"><span id="persen">0</span><small>%</small></div>' +
          '<div class="bar bar-besar"><i id="isi-bar"></i></div>' +
          '<p class="status-muat" id="status-muat">Memanaskan mesin...</p>' +
          '<div class="loncat" aria-hidden="true">' +
            '<span class="lang l-js">JS</span><span class="lang l-css">CSS</span><span class="lang l-py">PY</span><span class="lang l-ts">TS</span><span class="lang l-html">H</span>' +
          '</div>' +
        '</section>' +
        '<section class="fase fase-pilih">' +
          '<div class="kotak-pilih card">' +
            '<div class="lencana">Siap 100%</div>' +
            '<h2 id="judul-pilih">Mau diiringi musik?</h2>' +
            '<p>Pilih satu lagu untuk menemani kamu menjelajah website ini.</p>' +
            '<div class="lagu-grid" id="lagu-grid"></div>' +
            '<button type="button" class="btn kecil putih" id="tanpa">Lanjut tanpa musik</button>' +
          '</div>' +
        '</section>' +
      '</div>';
    document.body.appendChild(intro);

    /* kartu lagu */
    var grid = $('#lagu-grid', intro);
    LAGU.forEach(function (l, i) {
      var b = el('button', 'lagu-pilih card', 
        '<span class="piringan" style="--c:' + l.warna + '" aria-hidden="true"></span>' +
        '<span class="lagu-info"><b>' + l.judul + '</b><small>' + l.file + '</small></span>' +
        '<span class="btn kecil mint" aria-hidden="true">Putar ' + IKON.main + '</span>' +
        '<span class="hilang-info">File belum ada di folder lagu/</span>');
      b.type = 'button'; b.style.setProperty('--c', l.warna); b.dataset.i = i;
      grid.appendChild(b);
    });

    /* cek ketersediaan file (juga dihitung sebagai bagian loading) */
    var probes = LAGU.map(function (l, i) {
      return new Promise(function (res) {
        var a = new Audio(); a.preload = 'metadata';
        var t = setTimeout(res, 4000);
        a.addEventListener('loadedmetadata', function () { clearTimeout(t); res(); });
        a.addEventListener('error', function () { clearTimeout(t); grid.children[i].classList.add('hilang'); res(); });
        a.src = l.file;
      });
    });
    var fontsOk = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 3500); })]) : Promise.resolve();
    var loadOk = new Promise(function (r) { if (document.readyState === 'complete') r(); else window.addEventListener('load', r); });
    var siap = false;
    Promise.all([fontsOk, loadOk].concat(probes)).then(function () { siap = true; });

    /* animasi persen */
    var p = 0, t0 = performance.now(), pesanIdx = -1;
    var elPersen = $('#persen', intro), elBar = $('#isi-bar', intro), elStatus = $('#status-muat', intro);
    (function frame(now) {
      var dt = Math.min(now - t0, 60); t0 = now;
      var batas = siap ? 100 : 92;
      var laju = 0.028 * (0.6 + Math.random() * 0.8); // sekitar 3,5 detik sampai 100%
      if (reduce) laju *= 2;
      p = Math.min(batas, p + dt * laju);
      var n = Math.floor(p);
      elPersen.textContent = n; elBar.style.width = p + '%';
      for (var m = PESAN.length - 1; m >= 0; m--) {
        if (n >= PESAN[m][0]) { if (m !== pesanIdx) { pesanIdx = m; scramble(elStatus, PESAN[m][1], 600); } break; }
      }
      if (p < 100) requestAnimationFrame(frame);
      else { elPersen.textContent = '100'; setTimeout(tampilPilih, 550); }
    })(t0);

    function tampilPilih() {
      $('.fase-muat', intro).classList.remove('on');
      var f = $('.fase-pilih', intro); f.classList.add('on');
      scramble($('#judul-pilih', intro), 'Mau diiringi musik?', 900);
      var first = grid.firstElementChild; if (first) first.focus({ preventScroll: true });
    }

    /* pilih lagu = klik pengguna -> boleh langsung memutar */
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.lagu-pilih'); if (!b) return;
      var i = parseInt(b.dataset.i, 10);
      muatLagu(i, 0);
      b.classList.add('dipilih');
      putar().then(function (ok) {
        if (!ok) { setTimeout(function () { toast('Lagu belum bisa diputar. Cek file di folder lagu/.'); }, 600); }
      });
      selesaiIntro(intro);
    });
    $('#tanpa', intro).addEventListener('click', function () {
      simpan(K_LAGU, 'none'); simpan(K_MAIN, '0');
      muatLagu(0, 0); simpan(K_LAGU, 'none');
      selesaiIntro(intro);
    });
  }

  /* ==========================================================
     MULAI
     ========================================================== */
  function mulai() {
    var tersimpan = baca(K_LAGU);
    if (tersimpan !== null && !window.__introAktif) {
      // Sudah memilih di halaman lain: lanjutkan lagu
      var i = tersimpan === 'none' ? 0 : (parseInt(tersimpan, 10) || 0);
      if (i >= LAGU.length) i = 0;
      bangunPemutar();
      muatLagu(i, parseFloat(baca(K_WAKTU)) || 0);
      if (tersimpan !== 'none') simpan(K_LAGU, String(i)); else simpan(K_LAGU, 'none');
      if (baca(K_MAIN) === '1') {
        putar().then(function (ok) {
          if (ok) return;
          toast('Ketuk di mana saja untuk lanjut musik');
          var lanjut = function () { putar(); };
          document.addEventListener('pointerdown', lanjut, { once: true });
          document.addEventListener('keydown', lanjut, { once: true });
        });
      }
      return;
    }
    bangunIntro();
  }

  if (document.body) mulai();
  else document.addEventListener('DOMContentLoaded', mulai);
})();
