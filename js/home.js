(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var BASE = document.currentScript.src.replace(/js\/home\.js.*$/, '');  // the Japanese page sits one folder down

  /* ---------- menus: one open at a time, Escape closes and restores focus ---------- */
  var header = $('header'), nav = $('nav'), burger = $('burger');
  var menuBtns = [].slice.call(document.querySelectorAll('.menu-btn'));
  var desktop = window.matchMedia('(min-width: 1080px)');

  function closeMenus(except) {
    menuBtns.forEach(function (b) { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  }
  function setNav(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      closeMenus();
      b.setAttribute('aria-expanded', String(open));
    });
  });
  burger.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = menuBtns.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
    if (open) { closeMenus(); open.focus(); }
    else if (nav.classList.contains('open')) { setNav(false); burger.focus(); }
  });
  document.addEventListener('click', function (e) { if (!header.contains(e.target)) closeMenus(); });
  header.addEventListener('focusout', function (e) {
    if (!e.relatedTarget || header.contains(e.relatedTarget)) return;
    closeMenus();
    if (nav.classList.contains('open')) setNav(false);
  });
  desktop.addEventListener('change', function () { closeMenus(); setNav(false); });

  /* ---------- film on demand (HOM-02) ---------- */
  var player = $('player'), film = $('filmPlayer'), playerError = $('playerError');
  $('watch').addEventListener('click', function () {
    if (!film.getAttribute('src')) film.src = BASE + 'assets/hero/web/film-wide.mp4';
    player.showModal();
  });
  $('closePlayer').addEventListener('click', function () { player.close(); });
  player.addEventListener('click', function (e) { if (e.target === player) player.close(); });
  player.addEventListener('close', function () { film.pause(); $('watch').focus({ preventScroll: true }); });
  film.addEventListener('error', function () { playerError.hidden = false; });
  film.addEventListener('loadeddata', function () { playerError.hidden = true; });

  /* ---------- scroll film ---------- */
  var hero = $('hero'), stage = hero.querySelector('.stage');
  var video = $('scrub'), standin = $('standin'), person = $('person');
  var copy = $('copy'), landing = $('landing');
  var beats = [].slice.call(document.querySelectorAll('.beat'));
  var wide = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var DIR = BASE + 'assets/hero/web/';

  // scroll progress -> film time (s). The pour (11.3-12.9 s) is crossed quickly.
  var MAP = [[0, 0], [.24, 0], [.45, 5.0], [.66, 10.1], [.71, 11.3], [.755, 12.9], [.9, 15.05], [1, 15.05]];
  var STILLS = [[0, 'k2-isolated'], [.33, 'k3-closeup'], [.52, 'k4-open'], [.74, 'k5-signal']];

  // p: where the page is. sp: where the film is, easing after it. Every effect is a
  // pure function of sp, so scrolling back plays the same scene in reverse.
  var p = 0, sp = 0, raf = 0, last = 0, ready = false, loadId = 0, stillName = 'k2-isolated';

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ramp(v, a, b) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }
  function out3(t) { return 1 - Math.pow(1 - t, 3); }
  function timeAt(v) {
    for (var i = 1; i < MAP.length; i++) {
      if (v <= MAP[i][0]) {
        var a = MAP[i - 1], b = MAP[i];
        return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]);
      }
    }
    return MAP[MAP.length - 1][1];
  }
  // repeatable random numbers: the same burst on every visit
  function random(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }
  function still() {
    var name = STILLS[0][1];
    STILLS.forEach(function (s) { if (sp >= s[0]) name = s[1]; });
    if (name === stillName) return;
    stillName = name;
    standin.src = DIR + name + (wide.matches ? '-1280' : '-sq') + '.webp';
  }

  /* ---------- type: each line moves the way it reads ---------- */
  var rnd = random(77);
  beats.forEach(function (b) {
    var line = b.querySelector('p'), text = line.textContent, type = b.dataset.type;
    b.parts = []; b.line = line; b.text = text;
    if (type === 'focus') return;
    var sr = document.createElement('span'), vis = document.createElement('span');
    sr.className = 'sr'; sr.textContent = text; vis.setAttribute('aria-hidden', 'true');
    text.split(' ').forEach(function (word, i) {
      if (i) vis.appendChild(document.createTextNode(' '));
      var w = document.createElement('span'); w.className = 'w'; vis.appendChild(w);
      (type === 'scatter' ? word.split('') : [word]).forEach(function (ch) {
        var c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c);
        b.parts.push({ el: c, a: rnd() * 6.283, d: .5 + rnd(), r: (rnd() - .5) * 150, k: rnd() });
      });
    });
    line.textContent = ''; line.appendChild(sr); line.appendChild(vis);
  });
  function paintBeat(b) {
    var f = +b.dataset.from, t = +b.dataset.to, type = b.dataset.type;
    var visible = sp > f - .05 && sp < t + .07;
    b.style.opacity = visible ? 1 : 0;
    if (!visible) return;
    if (type === 'rise') {                             // One medicine: one clean move
      b.parts.forEach(function (c, i) {
        var a = out3(clamp((sp - f + .04 - i * .018) / .07)), o = ramp(sp, t + i * .008, t + .035 + i * .008);
        c.el.style.transform = 'translate3d(0,' + (118 * (1 - a) - 118 * o).toFixed(2) + '%,0)';
      });
    } else if (type === 'scatter') {                   // Many reports: pieces that gather, then leave with the pellets
      b.parts.forEach(function (c) {
        var a = 1 - out3(clamp((sp - f + .04 - c.k * .02) / .075)), o = ramp(sp, t + c.k * .015, t + .05 + c.k * .015);
        var x = Math.cos(c.a) * c.d * 2.4 * a + (3 + 4 * c.d) * o, y = Math.sin(c.a) * c.d * 2 * a + (c.k - .3) * 2 * o;
        c.el.style.transform = 'translate3d(' + x.toFixed(3) + 'em,' + y.toFixed(3) + 'em,0) rotate(' + (c.r * a + c.r * .6 * o).toFixed(1) + 'deg)';
        c.el.style.opacity = ((1 - a) * (1 - o)).toFixed(3);
      });
    } else {                                           // One clear signal: a focus pull
      var a = ramp(sp, f - .05, f + .035);
      b.style.opacity = a;
      b.line.style.filter = a < 1 ? 'blur(' + (22 * (1 - a)).toFixed(1) + 'px)' : 'none';
      b.line.style.transform = 'scale(' + (1 + .14 * (1 - a)).toFixed(4) + ')';
      b.line.style.transformOrigin = '0 50%';
    }
  }

  /* ---------- the word: its letters leave, its capsule stays ---------- */
  var words = [].slice.call(document.querySelectorAll('.line, .lede'));
  var glyphs = [].slice.call(document.querySelectorAll('.word path')).map(function (el, i) {
    // 0-2: "med" leaves to the left, 3-8: "cines." to the right; the outer letters go first
    return i < 3 ? { el: el, dir: -1, wait: i * .01, far: 2700 } : { el: el, dir: 1, wait: (8 - i) * .007, far: 3300 };
  });
  // a band of light runs through the word in a loop, only while the word is on screen
  var flows = [].slice.call(document.querySelectorAll('.word svg')), flowing = null;
  function flow(on) {
    if (on === flowing) return;
    flows.forEach(function (svg) {
      if (flowing === null && on) svg.querySelector('animateTransform').beginElement();
      if (on) svg.unpauseAnimations(); else svg.pauseAnimations();
    });
    if (on || flowing !== null) flowing = on;
  }
  function paintWord() {
    flow(sp < .2);
    glyphs.forEach(function (g) {
      var u = clamp((sp - .025 - g.wait) / .13), e = u * u;
      g.el.style.transform = u ? 'translate(' + (g.dir * g.far * e).toFixed(0) + 'px,' + (-90 * Math.sin(u * 3.14)).toFixed(0) + 'px) rotate(' + (g.dir * 38 * e).toFixed(1) + 'deg)' : '';
      g.el.style.visibility = u === 1 ? 'hidden' : '';
    });
  }

  /* ---------- pellets: they leave the capsule, pass the lens, then come back as one ---------- */
  var canvas = $('pellets'), ctx = canvas.getContext('2d'), sprites = [], swarm = [], box = null;
  var pellet = new Image();
  pellet.onload = function () {                        // sharp, soft and far-out-of-focus copies, blurred once
    [0, 5, 12].forEach(function (blur) {
      var c = document.createElement('canvas'), pad = blur * 3; c.width = c.height = 128 + pad * 2;
      var x = c.getContext('2d'); if (blur) x.filter = 'blur(' + blur + 'px)';
      x.drawImage(pellet, pad, pad, 128, 128);
      sprites.push({ img: c, k: c.width / 128 });
    });
    paint();
  };
  function measure() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5), w = stage.clientWidth, h = stage.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    var film = hero.querySelector('.film'), fw = film.offsetWidth, fh = film.offsetHeight;
    var x0 = w - fw, y0 = h - fh, wd = wide.matches;
    box = { w: w, h: h, dpr: dpr, fh: fh, x: x0 + fw * (wd ? .489 : .5), y: y0 + fh * .5, ex: x0 + fw * (wd ? .68 : .495), ey: y0 + fh * .5 };
    // the capsule: where the word holds it, and where the film holds it (centre and height)
    var word = hero.querySelector('.word'), em = parseFloat(getComputedStyle(word).fontSize);
    box.wide = wd;
    box.from = { x: word.offsetLeft + em * (1.987 + .1433), y: word.offsetTop + em * (.8 - .38), h: em * .76 };
    box.to = { x: x0 + fw * (wd ? .488 : .2564), y: y0 + fh * .428, h: fh * .3167 };
    var r = random(4211), n = wd ? 64 : 38; swarm = [];
    for (var i = 0; i < n; i++) {
      var a = r() * 6.283;
      swarm.push({ a: a, d: .25 + r() * .95, z: .35 + Math.pow(r(), 1.6) * .75, s: r() * .06, b: a + 1.1 + r() * .9, back: r() < .62, e: r() * .05, rad: 1.1 + r() * .7 });
    }
    swarm.sort(function (m, k) { return m.z - k.z; });
  }
  function drawPellet(x, y, size, alpha) {
    if (alpha <= .01 || x < -size || y < -size || x > box.w + size || y > box.h + size) return;
    var big = size / box.fh, sp1 = sprites[big > .2 ? 2 : big > .1 ? 1 : 0], q = size * sp1.k;
    ctx.globalAlpha = alpha; ctx.drawImage(sp1.img, x - q / 2, y - q / 2, q, q);
  }
  var drawn = false;
  function paintPellets() {
    if (sprites.length < 3 || !box) return;
    var active = sp > .5 && sp < .915;
    if (!active && !drawn) return;
    ctx.setTransform(box.dpr, 0, 0, box.dpr, 0, 0); ctx.clearRect(0, 0, box.w, box.h);
    drawn = active;
    if (!active) return;
    var base = box.fh * .05;
    swarm.forEach(function (m) {
      var u = clamp((sp - .505 - m.s) / .16);           // toward the camera
      if (u > 0 && u < 1) {
        var persp = 1 / (1 - Math.min(u * m.z * 1.05, .93)), d = m.d * u * box.fh * .5 * persp;
        drawPellet(box.x + shift + Math.cos(m.a) * d, box.y + Math.sin(m.a) * d * .85, base * persp, clamp(u * 9) * clamp((1 - u) * 5));
      }
      var g = clamp((sp - .725 - m.e) / .13);           // and back, as one
      if (m.back && g > 0 && g < 1) {
        var k = 1 - (g * g * (3 - 2 * g)), sw = m.b + k * 1.5, D = box.fh * (.2 + k * m.rad);
        drawPellet(box.ex + shift + Math.cos(sw) * D * (box.w > box.h ? 1.25 : .9), box.ey + Math.sin(sw) * D, base * (1 + k * k * 2.4 * m.z), clamp(g * 6) * clamp((1 - g) * 6));
      }
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- one frame of the film ---------- */
  var glint = $('glint'), rings = [].slice.call($('rings').children), filmEl = hero.querySelector('.film'), personEl = hero.querySelector('.person');
  // wide screens: the capsule stands left of the middle, between the two words of the first two lines,
  // and is back on the film's own path before the third
  var MIDDLE = .465, shift = 0;
  function paint() {
    // camera: push in on the capsule, ease back as it grows, a short kick when it opens
    var kick = ramp(sp, .5, .53) * (1 - ramp(sp, .53, .6));
    var zoom = 1 + .1 * ramp(sp, .02, .24) * (1 - ramp(sp, .26, .46)) + .045 * kick;
    if (!box) return;
    // the capsule glides from its place in the word to its place in the film; photo and film move as one
    var k = ramp(sp, box.wide ? .05 : .1, .21), A = box.from, B = box.to, x = A.x + (B.x - A.x) * k, y = A.y + (B.y - A.y) * k, h = (A.h + (B.h - A.h) * k) * zoom;
    shift = box.wide ? (MIDDLE * box.w - B.x + box.fh * .08) * k * (1 - ramp(sp, .67, .79)) : 0; x += shift;
    filmEl.style.transform = k < 1 || zoom !== 1 || shift ? 'translate3d(' + (x - B.x).toFixed(2) + 'px,' + (y - B.y).toFixed(2) + 'px,0) scale(' + (h / B.h).toFixed(5) + ')' : 'none';
    personEl.style.transform = 'translate3d(' + (x - A.x).toFixed(2) + 'px,' + (y - A.y).toFixed(2) + 'px,0) scale(' + (h / A.h).toFixed(5) + ')';
    // rack focus: the person softens, the medicine stays
    var fade = ramp(sp, .1, .2);
    person.style.opacity = 1 - fade;
    person.style.visibility = fade === 1 ? 'hidden' : '';
    person.style.filter = fade > 0 && fade < 1 && wide.matches ? 'blur(' + (12 * fade).toFixed(1) + 'px)' : 'none';

    paintWord();
    var out = ramp(sp, .02, .08);
    words.concat(copy).forEach(function (el) { el.style.opacity = 1 - out; });
    copy.inert = out > .5;

    var g = clamp((sp - .31) / .13);                    // light passes over the glass
    glint.style.opacity = g > 0 && g < 1 ? 1 : 0;
    glint.style.transform = 'translate3d(' + (300 + g * 800).toFixed(1) + '%,0,0) rotate(18deg)';

    beats.forEach(paintBeat);
    rings.forEach(function (c, i) {                     // the signal goes out; the widest ring stays inside the stage
      var t = clamp((sp - .865 - i * .022) / .08), e = out3(t);
      c.setAttribute('r', (24 + i * 5.5 - 6 * (1 - e)).toFixed(2));
      c.style.strokeDasharray = e === 1 ? 'none' : ''; c.style.strokeDashoffset = 1 - e; c.style.opacity = t ? .75 - i * .22 : 0;
    });
    var l = ramp(sp, .89, .95);
    landing.style.opacity = l; landing.style.transform = l < 1 ? 'translate3d(0,' + (20 * (1 - l)).toFixed(1) + 'px,0)' : 'none'; landing.inert = l < .5;
    paintPellets();
    if (!ready) still();
  }
  function tick(ts) {
    raf = 0;
    if (!root.classList.contains('film-on')) return;
    var dt = Math.min(Math.max(ts - last, 0), 64), gap = p - sp; last = ts;
    var moved = gap !== 0;
    sp = Math.abs(gap) < .0004 ? p : sp + gap * (1 - Math.exp(-dt / 95));
    if (moved) paint();
    var t = timeAt(sp);
    if (ready && !video.seeking && Math.abs(video.currentTime - t) > .015) video.currentTime = t;
    if (sp !== p || (ready && Math.abs(video.currentTime - t) > .03)) queue();
  }
  function queue() { if (!raf) raf = requestAnimationFrame(tick); }
  function onScroll() {
    if (!root.classList.contains('film-on')) return;
    var span = hero.offsetHeight - stage.offsetHeight;
    p = clamp((header.offsetHeight - hero.getBoundingClientRect().top) / span);
    if (!raf) last = performance.now();
    queue();
  }
  function onResize() { if (root.classList.contains('film-on')) { measure(); paint(); onScroll(); } }

  function loadFilm() {
    if (!root.classList.contains('film-on')) return;
    var id = ++loadId, url = DIR + (wide.matches ? 'film-wide.mp4' : 'film-square.mp4');
    ready = false; video.classList.remove('ready');
    // A blob keeps every seek local, whatever the server supports.
    fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) { return URL.createObjectURL(b); }, function () { return location.protocol === 'file:' ? url : null; })
      .then(function (src) {
        if (!src || id !== loadId) return;           // stills keep telling the story
        if (video.src.indexOf('blob:') === 0) URL.revokeObjectURL(video.src);
        video.src = src; video.load();
      });
  }
  video.addEventListener('loadeddata', function () {
    var t = timeAt(sp); ready = true;
    if (t < .02) reveal();
    else { video.addEventListener('seeked', reveal, { once: true }); video.currentTime = t; }
  });
  function reveal() { video.classList.add('ready'); onScroll(); }

  function stop() {                                  // back to the still layout
    root.classList.remove('film-on'); loadId++; flow(false);
    [copy, landing, person, personEl, filmEl].concat(words, glyphs.map(function (g) { return g.el; }), beats, beats.map(function (b) { return b.line; }))
      .forEach(function (el) { el.removeAttribute('style'); el.inert = false; });
    beats.forEach(function (b) { b.line.textContent = b.text; });
  }
  reduce.addEventListener('change', function () { if (reduce.matches) stop(); });
  wide.addEventListener('change', function () { stillName = ''; still(); loadFilm(); onResize(); });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  // iOS paints seeked frames only after the video has played once.
  window.addEventListener('touchstart', function () {
    if (video.src) { var q = video.play(); if (q) q.then(function () { video.pause(); queue(); }, function () {}); }
  }, { once: true, passive: true });

  var numbers = $('platform-numbers');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e, io) {
      if (e[0].isIntersecting) { numbers.classList.add('in'); setTimeout(function () { numbers.classList.add('settled'); }, 1200); io.disconnect(); }
    }, { threshold: .15 }).observe(numbers);
  } else numbers.classList.add('in', 'settled');

  // One panel open at a time: hover, keyboard focus or a first tap opens it; its link then works as usual.
  var leaves = [].slice.call(numbers.querySelectorAll('.leaf')), tapped = null, hoverId = 0;
  function openLeaf(leaf) { leaves.forEach(function (l) { l.classList.toggle('open', l === leaf); }); }
  leaves.forEach(function (leaf) {
    leaf.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse' && matchMedia('(min-width: 1000px)').matches) hoverId = setTimeout(openLeaf, 70, leaf);
    });
    leaf.addEventListener('pointerleave', function () { clearTimeout(hoverId); });
    leaf.addEventListener('pointerdown', function (e) {
      tapped = !leaf.classList.contains('open') && (e.pointerType !== 'mouse' || !matchMedia('(min-width: 1000px)').matches) ? leaf : null;
    });
    leaf.addEventListener('focusin', function () { if (tapped !== leaf) openLeaf(leaf); });
    leaf.addEventListener('click', function (e) {
      if (tapped !== leaf) return;
      tapped = null; e.preventDefault(); e.stopPropagation(); openLeaf(leaf);
      setTimeout(function () { leaf.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' }); }, reduce.matches ? 0 : 720);
    }, true);
  });

  if (root.classList.contains('film-on')) {
    measure(); onScroll(); sp = p; paint();
  }
  // DEL-07: the film waits until the page itself has finished loading.
  function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(function () {
    if (root.classList.contains('film-on')) pellet.src = DIR + 'pellet.webp';
    loadFilm();
  }); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);

  /* ---------- ?demo=1: Space plays or pauses, R rewinds, wheel or touch takes over ---------- */
  if (/[?&]demo=1\b/.test(location.search)) {
    var DEMO_SECONDS = 30, FILM_SHARE = .5, playing = false, from = 0, t0 = 0;
    var end = function () { return document.documentElement.scrollHeight - innerHeight; };
    var filmEnd = function () { return hero.offsetHeight - stage.offsetHeight; };
    var step = function (ts) {
      if (!playing) return;
      var k = clamp((ts - t0) / (DEMO_SECONDS * 1000) + from);
      scrollTo(0, k < FILM_SHARE ? filmEnd() * k / FILM_SHARE : filmEnd() + (end() - filmEnd()) * (k - FILM_SHARE) / (1 - FILM_SHARE));
      if (k < 1) requestAnimationFrame(step); else playing = false;
    };
    var pause = function () { playing = false; };
    document.addEventListener('keydown', function (e) {
      if (player.open || /INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY/.test(e.target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (playing) return pause();
        from = scrollY < filmEnd() ? scrollY / filmEnd() * FILM_SHARE : FILM_SHARE + (scrollY - filmEnd()) / (end() - filmEnd()) * (1 - FILM_SHARE);
        if (from > .999) from = 0;
        playing = true; requestAnimationFrame(function (ts) { t0 = ts; step(ts); });
      } else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) { pause(); scrollTo(0, 0); }
    });
    addEventListener('wheel', pause, { passive: true });
    addEventListener('touchstart', pause, { passive: true });
  }
})();
