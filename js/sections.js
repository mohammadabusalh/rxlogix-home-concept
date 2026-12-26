(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var all = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };
  var root = document.documentElement;
  var query = new URLSearchParams(location.search);
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var ja = root.lang === 'ja';
  function tr(en, jp) { return ja ? jp : en; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  $('year').textContent = new Date().getFullYear();

  /* ---------- links that point inside the closed module list open it first ---------- */
  function openTarget() { if (location.hash === '#modules') $('modules').open = true; }
  all('a[href="#modules"]').forEach(function (a) { a.addEventListener('click', function () { $('modules').open = true; }); });
  window.addEventListener('hashchange', openTarget); openTarget();

  /* ---------- pages that are not built yet: the link says so instead of opening an error ---------- */
  var soon = $('soon'), soonId = 0;
  function hush() { clearTimeout(soonId); soon.classList.remove('on'); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (/^(#|https?:|mailto:)/.test(a.getAttribute('href')) || a.matches('.logo, [hreflang]')) return;
    e.preventDefault();
    var name = (a.querySelector('.product, strong') || a).textContent.trim();
    hush(); soon.textContent = '';
    var b = document.createElement('strong'); b.textContent = name;
    var s = document.createElement('span'); s.textContent = tr('This page comes in the next phase.', 'このページは次のフェーズで公開予定です。');
    setTimeout(function () { soon.appendChild(b); soon.appendChild(s); soon.classList.add('on'); }, 40);
    soonId = setTimeout(hush, 6000);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hush(); });

  /* ---------- approved content only ---------- */
  var preview = query.get('preview') === '1', today = new Date().toISOString().slice(0, 10);
  all('[data-gate]').forEach(function (box) {
    var records = ((window.HOME_CONTENT || {})[box.dataset.gate] || []).filter(function (r) {
      return preview || (r.approved === true && r.expires >= today);
    });
    if (!records.length) return;
    var list = box.querySelector('ul');
    records.forEach(function (r) {
      var li = document.createElement('li');
      [['strong', r.title], ['span', r.text]].forEach(function (x) { var e = document.createElement(x[0]); e.textContent = x[1]; li.appendChild(e); });
      if (!r.approved) { var d = document.createElement('em'); d.textContent = 'Draft, awaiting approval'; li.appendChild(d); }
      var a = document.createElement('a'); a.className = 'more'; a.href = r.link; a.textContent = r.linkText; li.appendChild(a);
      list.appendChild(li);
    });
    box.hidden = false;
  });

  var still = function () { return !root.classList.contains('film-on'); };

  /* ---------- documents, domains, the review and the demo sentence play once, when they are in view ---------- */
  var theCase = $('case');
  if ('IntersectionObserver' in window) {
    [[$('tasks'), .2], [theCase, .45], [document.querySelector('.domain-grid'), .25], [$('ask'), .25]].forEach(function (x) {
      // enough of it is visible, or a jump already carried its top past the screen
      new IntersectionObserver(function (e, io) {
        var n = e[e.length - 1];
        if (n.isIntersecting && (n.intersectionRatio >= x[1] || n.boundingClientRect.top < 0)) { x[0].classList.add('in'); io.disconnect(); }
      }, { threshold: [0, x[1]] }).observe(x[0]);
    });
  } else { $('tasks').classList.add('in'); theCase.classList.add('in'); document.querySelector('.domain-grid').classList.add('in'); $('ask').classList.add('in'); }

  /* ---------- photos: the band settles as it arrives, the talk opens from a pellet ---------- */
  var band = $('band'), bandImg = band.querySelector('img'), talk = $('talk');
  function photos() {
    if (still()) { bandImg.style.transform = ''; talk.style.removeProperty('--open'); return; }
    var vh = innerHeight, b = band.getBoundingClientRect(), t = talk.getBoundingClientRect();
    if (b.top < vh && b.bottom > 0) bandImg.style.transform = 'scale(' + (1.12 - .12 * clamp((vh - b.top) / (vh * .5 + b.height * .5))).toFixed(4) + ')';
    if (t.top < vh * 1.2 && t.bottom > 0) { var k = clamp((vh - t.top) / (vh * .3 + t.height * .5)); talk.style.setProperty('--open', (7 + 78 * k * k * (3 - 2 * k)).toFixed(2) + '%'); }
  }
  window.addEventListener('resize', photos); photos();
  window.addEventListener('scroll', photos, { passive: true });

  /* ---------- demo request ---------- */
  var form = $('demoForm'), send = $('demoSend'), status = $('demoStatus'), busy = false, key = null;
  var RULES = {
    name: function (v) { return v.length > 1 ? '' : tr('Enter your full name.', '氏名をご記入ください。'); },
    organization: function (v) { return v ? '' : tr('Enter your organization.', '会社名をご記入ください。'); },
    country: function (v) { return v ? '' : tr('Enter your country.', '国をご記入ください。'); },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : v ? tr('Check the email. It should look like name@company.com.', 'メールアドレスをご確認ください。例：name@company.co.jp') : tr('Enter your work email.', '勤務先のメールアドレスをご記入ください。'); }
  };
  var ORDER = [].map.call(form.elements, function (el) { return el.name; }).filter(function (n) { return RULES[n]; });
  function check(name) {
    var input = form.elements[name], text = RULES[name](input.value.trim());
    $('e-' + name).textContent = text;
    if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !text;
  }
  Object.keys(RULES).forEach(function (n) {
    form.elements[n].addEventListener('input', function () { if (this.getAttribute('aria-invalid') && check(n) && !form.querySelector('[aria-invalid]')) say(''); });
  });
  var wanted = (query.get('product') || '').toLowerCase();
  [].forEach.call(form.elements.product.options, function (o) { if (wanted && o.text.toLowerCase().replace(/[^a-z]/g, '') === wanted.replace(/[^a-z]/g, '')) o.selected = true; });

  // blanks grow with the answer; browsers without field-sizing get the width from a measured copy
  if (!(window.CSS && CSS.supports('field-sizing', 'content'))) {
    var pen = document.createElement('canvas').getContext('2d');
    var fit = function (el) {
      var c = getComputedStyle(el), size = parseFloat(c.fontSize), pick = el.tagName === 'SELECT';
      pen.font = '700 ' + size + 'px ' + c.fontFamily;
      var t = pick ? el.options[el.selectedIndex].text : el.value;
      el.style.width = innerWidth < 700 ? '' : Math.ceil(pen.measureText(t).width + size * (pick ? 1.1 : .3)) + 'px';
    };
    var fitAll = function () { all('.slot input, .slot select').forEach(fit); };
    form.addEventListener('input', function (e) { if (e.target.closest('.slot')) fit(e.target); });
    window.addEventListener('resize', fitAll); if (document.fonts) document.fonts.ready.then(fitAll); fitAll();
  }

  function say(text) { status.textContent = text; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var wrong = ORDER.filter(function (n) { return !check(n); });
    if (wrong.length) {  // focus goes to the first one, in the reading order of the language
      say(tr(wrong.length === 1 ? 'One field needs attention.' : wrong.length + ' fields need attention.', wrong.length + '件の項目をご確認ください。')); form.elements[wrong[0]].focus(); return; }
    if (!form.dataset.endpoint) { say(tr('This preview is not connected to a server, so your request was not sent.', 'このプレビューはサーバーに接続していないため、送信されていません。')); return; }
    busy = true; send.disabled = true; say(tr('Sending your request.', '送信しています。'));
    key = key || (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random());  // one key per request, kept for Retry
    var data = { source: location.pathname, consent: form.elements.consent.checked, sentAt: new Date().toISOString() };
    ['name', 'email', 'organization', 'country', 'product'].forEach(function (n) { data[n] = form.elements[n].value.trim(); });
    query.forEach(function (v, k) { if (/^utm_/.test(k)) data[k] = v; });
    fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (r) {
        if (!r.reference) throw 0;
        $('receiptRef').textContent = r.reference; form.hidden = true; $('receipt').hidden = false; $('receipt').focus();
      })
      .catch(function () { say(tr('Your request was not saved. Your answers are still here, so you can try again.', '保存できませんでした。入力内容は残っていますので、もう一度お試しください。')); send.textContent = tr('Retry', '再送信'); })
      .then(function () { busy = false; send.disabled = false; });
  });

  /* ---------- cookie choices ---------- */
  var cookies = $('cookies');
  function cookieState() {
    var v = store.get('rx-statistics');
    $('cookieState').textContent = v === 'granted' ? tr('Your choice: statistics allowed.', '現在の選択：統計を許可') : v === 'denied' ? tr('Your choice: statistics rejected.', '現在の選択：統計を拒否') : tr('You have not chosen yet, so statistics stay off.', 'まだ選択されていないため、統計は無効です。');
  }
  $('cookieOpen').addEventListener('click', function () { cookieState(); cookies.showModal(); });
  all('[data-cookie]').forEach(function (b) {
    b.addEventListener('click', function () { if (b.dataset.cookie) { store.set('rx-statistics', b.dataset.cookie); cookieState(); } else cookies.close(); });
  });
  cookies.addEventListener('close', function () { $('cookieOpen').focus({ preventScroll: true }); });
})();
