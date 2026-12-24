// Jinan Dior Glass · website prototype. Nothing on this site sends data anywhere.
(function () {
  'use strict';
  // Set by the release build only. Empty in the prototype: the form shows a draft instead of opening mail.
  var INBOX = '';

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  // ---- Language switch -------------------------------------------------------
  // English is the source. assets/zh.js holds Chinese text keyed by a hash of the English.
  // Anything without a Chinese entry stays in English. Run taiyouMissing() in the console to list gaps.
  var ZH = window.TAIYOU_ZH || {};
  var INLINE = { SPAN: 1, EM: 1, STRONG: 1, B: 1, I: 1, BR: 1, SMALL: 1, CODE: 1, SUP: 1, SUB: 1, A: 1 };
  var SKIP = { SCRIPT: 1, STYLE: 1, svg: 1, SVG: 1, PRE: 1 };
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  var units = [], lang = 'en', enTitle = document.title;
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function collect(el) {
    if (SKIP[el.nodeName] || el.hasAttribute('data-noi18n')) return;
    ATTRS.forEach(function (a) { if (el.hasAttribute(a)) units.push({ el: el, attr: a, en: el.getAttribute(a) }); });
    var direct = false, leaf = true, i, n;
    for (i = 0; i < el.childNodes.length; i++) {
      n = el.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue.trim()) direct = true;
      else if (n.nodeType === 1 && (!INLINE[n.nodeName] || n.hasAttribute('data-noi18n'))) leaf = false;
    }
    if (direct && leaf) { units.push({ el: el, en: el.innerHTML }); return; }
    for (i = 0; i < el.childNodes.length; i++) {
      n = el.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue.trim()) units.push({ node: n, en: n.nodeValue });
      else if (n.nodeType === 1) collect(n);
    }
  }
  function L(en) { if (lang !== 'zh') return en; var z = ZH[hash(norm(en))]; return z === undefined ? en : z; }
  function setLang(next) {
    lang = next === 'zh' ? 'zh' : 'en';
    units.forEach(function (u) {
      var text = L(u.en);
      if (u.attr) u.el.setAttribute(u.attr, text);
      else if (u.node) u.node.nodeValue = lang === 'zh' && text !== u.en ? text : u.en;
      else u.el.innerHTML = text;
    });
    document.title = L(enTitle);
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : pageLang;
    Array.prototype.forEach.call(document.querySelectorAll('.lang button'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
  }
  // Option values stay in English so the request text and ?category= links keep working.
  Array.prototype.forEach.call(document.querySelectorAll('option'), function (o) { o.setAttribute('value', o.value); });
  var pageLang = document.documentElement.lang;
  collect(document.body);
  window.taiyouMissing = function () {
    var seen = {}, out = [];
    units.concat([{ en: enTitle }]).forEach(function (u) {
      var k = norm(u.en), h = hash(k);
      if (!seen[h] && ZH[h] === undefined) { seen[h] = 1; out.push([h, k]); }
    });
    return out;
  };

  var menu = document.querySelector('.menu'), nav = document.querySelector('.nav');
  if (menu && nav) menu.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });

  // Review mode highlights every statement, photo and document the factory still has to confirm.
  var toggle = document.getElementById('review-toggle');
  function setReview(on) {
    document.body.classList.toggle('review', on);
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(on));
      var n = [].filter.call(document.querySelectorAll('.tbc, .ph, .cert'), function (el) { return !el.querySelector('.tbc'); }).length;
      toggle.textContent = on
        ? (lang === 'zh' ? '隐藏待确认内容（本页 ' + n + ' 项）' : 'Hide items to confirm (' + n + ' on this page)')
        : (lang === 'zh' ? '标出待确认内容' : 'Highlight items to confirm');
    }
  }

  var q = location.search;
  var startZh = /[?&]lang=zh/.test(q) || (!/[?&]lang=en/.test(q) && store('taiyou-lang') === 'zh');
  setLang(startZh ? 'zh' : 'en');
  document.documentElement.classList.remove('zh-pending');
  Array.prototype.forEach.call(document.querySelectorAll('.lang button'), function (b) {
    b.addEventListener('click', function () {
      var next = b.getAttribute('data-lang');
      store('taiyou-lang', next); setLang(next);
      setReview(document.body.classList.contains('review'));
      renderQuote();
    });
  });

  if (toggle) {
    setReview(store('taiyou-review') === '1' || /[?&]review=1/.test(q));
    toggle.addEventListener('click', function () {
      var on = !document.body.classList.contains('review');
      store('taiyou-review', on ? '1' : '0'); setReview(on);
    });
  }

  // ---- Motion: scroll reveals, count-up numbers, header, scroll-filled statement, hero light ----
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  function countUp(el) {
    var target = el.querySelector('.tbc') || el, text = target.textContent, m = /^(\d+)(.*)$/.exec(text.trim());
    if (!m) return;
    var end = +m[1], t0 = performance.now(), dur = 1300;
    (function tick(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      target.textContent = Math.round(end * e) + m[2];
      if (p < 1) requestAnimationFrame(tick); else target.textContent = text;
    })(t0);
  }
  // Line drawings sketch themselves in as their tile appears.
  function draw(tile, sel, base) {
    var delay = base || (parseInt(tile.style.getPropertyValue('--i'), 10) || 0) * 75 + 150;
    each(tile.querySelectorAll(sel || '.art svg path'), function (p) {
      if (p.classList.contains('still')) return;
      var len = p.getTotalLength ? p.getTotalLength() : 0; if (!len) return;
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.6,0,.2,1) ' + delay + 'ms';
      p.style.strokeDashoffset = 0;
      setTimeout(function () { p.removeAttribute('style'); }, delay + 1700);
    });
  }
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el); el.classList.add('in');
        var n = el.querySelector('[data-count]'); if (n) countUp(n);
        if (el.classList.contains('tile')) draw(el);
        // Drop the marker once the entrance has played so hover effects are not delayed.
        setTimeout(function () { el.removeAttribute('data-r'); }, 2600);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    each(document.querySelectorAll('main section > .wrap > h2, .split h2, .grid > *, .facts > *, .steps > *, .list li, .tl li, tr, .ph, .tags span, details, .form, aside, .chips, .after, .end .wrap'), function (el) {
      if (el.closest('.hero') || el.closest('dialog')) return;
      el.style.setProperty('--i', Math.min(Array.prototype.indexOf.call(el.parentNode.children, el), 8));
      el.setAttribute('data-r', el.classList.contains('ph') ? 'wipe' : '');
      io.observe(el);
    });
  }
  var endBtn = document.querySelector('.end .btn');
  if (endBtn && 'IntersectionObserver' in window) new IntersectionObserver(function (entries) {
    document.body.classList.toggle('at-end', entries[0].isIntersecting);
  }).observe(endBtn);
  // The big process list lights up the line nearest the middle of the screen.
  var big = document.querySelector('.big'), bigItems = big ? big.children : [];
  if (big && !reduce) big.classList.add('live');
  var heroFig = document.querySelector('.hero-fig');
  if (heroFig && !reduce) draw(heroFig, 'svg path, svg circle', 350);
  var heroArt = document.querySelector('.hero-art');
  var top = document.querySelector('.top'), fills = document.querySelectorAll('.statement .fill'), lastY = 0, ticking = false;
  var bar = document.createElement('i'); bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true');
  if (top) top.appendChild(bar);
  function onScroll() {
    ticking = false;
    var y = window.pageYOffset, vh = window.innerHeight, max = document.documentElement.scrollHeight - vh;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (top && !reduce) top.classList.toggle('away', y > lastY && y > 260 && !(nav && nav.classList.contains('open')));
    lastY = y;
    if (heroArt && !reduce) {
      var hr = heroArt.getBoundingClientRect();
      heroArt.style.setProperty('--z', Math.max(0, Math.min(1, (vh - hr.top) / (vh * 0.62))).toFixed(3));
      heroArt.style.setProperty('--sy', Math.min(y, 520).toFixed(0));
    }
    if (big && !reduce) {
      var best = 0, gap = 1e9;
      each(bigItems, function (li, i) {
        var r = li.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh * 0.5);
        if (d < gap) { gap = d; best = i; }
      });
      each(bigItems, function (li, i) { li.classList.toggle('on', i === best); });
    }
    each(fills, function (f) {
      var r = f.getBoundingClientRect(), p = (vh * 0.88 - r.top) / (vh * 0.5 + r.height);
      f.style.setProperty('--p', (reduce ? 100 : Math.max(0, Math.min(1, p)) * 100) + '%');
    });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  if (heroArt && !reduce && window.matchMedia('(hover: hover)').matches) {
    heroArt.addEventListener('pointermove', function (e) {
      var r = heroArt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, yy = (e.clientY - r.top) / r.height;
      heroArt.style.setProperty('--mx', x * 100 + '%'); heroArt.style.setProperty('--my', yy * 100 + '%');
      heroArt.style.setProperty('--px', (x - 0.5) * -14 + 'px'); heroArt.style.setProperty('--py', (yy - 0.5) * -10 + 'px');
    });
    heroArt.addEventListener('pointerleave', function () { heroArt.style.removeProperty('--px'); heroArt.style.removeProperty('--py'); });
  }

  // Product filter by glass type.
  var chips = document.querySelectorAll('.chips button'), cats = document.querySelectorAll('#cats > *');
  Array.prototype.forEach.call(chips, function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filter');
      Array.prototype.forEach.call(chips, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      Array.prototype.forEach.call(cats, function (el) { el.hidden = !!f && el.getAttribute('data-glass').indexOf(f) < 0; });
    });
  });

  // ---- Quote list and request form ------------------------------------------
  // A visitor adds products with the round button on a product, or clicks a product to open the
  // request form with it chosen. The list is kept on the visitor's own device. On every page but
  // Contact the form opens in a slide-over panel, so nobody has to leave the page they are on.
  var form = document.getElementById('rfq'), dlg = document.getElementById('quote');
  var picksEl = document.getElementById('picks'), addSel = document.getElementById('add-cat');
  var list = [];
  try { var saved = JSON.parse(store('taiyou-quote') || '[]'); if (Array.isArray(saved)) list = saved.filter(function (x) { return typeof x === 'string'; }).slice(0, 20); } catch (e) {}
  // Forget saved names that are no longer offered.
  if (addSel) list = list.filter(function (v) { return [].some.call(addSel.options, function (o) { return o.value === v; }); });
  function label(v) { var t = v; if (addSel) each(addSel.options, function (o) { if (o.value === v) t = o.textContent; }); return t; }
  function renderQuote() {
    store('taiyou-quote', JSON.stringify(list));
    document.body.classList.toggle('has-items', list.length > 0);
    each(document.querySelectorAll('.qn'), function (n) { n.textContent = list.length || ''; });
    each(document.querySelectorAll('[data-add]'), function (b) {
      var on = list.indexOf(b.getAttribute('data-add')) >= 0;
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', L(on ? 'Remove from quote' : 'Add to quote'));
      b.title = L(on ? 'Remove from quote' : 'Add to quote');
    });
    if (picksEl) {
      picksEl.textContent = '';
      list.forEach(function (v) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pick'; b.textContent = label(v);
        b.setAttribute('aria-label', L('Remove') + ' ' + label(v));
        b.addEventListener('click', function () { setItem(v, false); });
        picksEl.appendChild(b);
      });
    }
    if (addSel) each(addSel.options, function (o) { o.disabled = !!o.value && list.indexOf(o.value) >= 0; });
  }
  function setItem(v, on) {
    var i = list.indexOf(v);
    if (on === undefined) on = i < 0;
    if (on && i < 0) list.push(v);
    if (!on && i >= 0) list.splice(i, 1);
    renderQuote();
  }
  function bump() {
    each(document.querySelectorAll('.fab, .nav .btn'), function (b) {
      b.classList.remove('bump'); b.getBoundingClientRect(); b.classList.add('bump');
    });
  }
  function openQuote() {
    if (!dlg || !dlg.showModal) return false;
    if (!dlg.open) {
      dlg.showModal();
      var first = form && form.elements.email;
      if (first && window.matchMedia('(hover: hover) and (pointer: fine)').matches) first.focus();
    }
    return true;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var add = e.target.closest('[data-add]');
    if (add) { setItem(add.getAttribute('data-add')); bump(); return; }
    if (dlg && (e.target === dlg || e.target.closest('[data-close]'))) { dlg.close(); return; }
    var link = e.target.closest('a[href^="contact.html"]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var m = /[?&]category=([^&#]*)/.exec(link.getAttribute('href'));
    if (m) setItem(decodeURIComponent(m[1]), true);
    if (openQuote()) { e.preventDefault(); if (nav) nav.classList.remove('open'); }
  });
  if (addSel) addSel.addEventListener('change', function () { if (addSel.value) setItem(addSel.value, true); addSel.value = ''; });
  var pre = new URLSearchParams(location.search).get('category');
  if (pre && addSel) each(addSel.options, function (o) { if (o.value === pre) setItem(pre, true); });
  renderQuote();

  if (!form) return;
  var out = document.getElementById('draft'), copy = document.getElementById('copy'), status = document.getElementById('rfq-status');
  function val(n) { var el = form.elements[n]; return el && el.value ? String(el.value).trim() : ''; }
  // The request text stays in English because the sales contact reads English.
  function build() {
    var rows = [
      ['Request', val('service')], ['Products', list.join('; ')],
      ['Quantity', val('quantity')], ['Destination', val('destination')],
      ['Company', val('company')], ['Email', val('email')], ['Details', val('message')]
    ].filter(function (r) { return r[1]; });
    return 'Request for quotation · Jinan Dior Glass Product Co., Ltd.\n\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n';
  }
  // Each required field is checked when the visitor leaves it, and the message clears as they fix it.
  var needed = form.querySelectorAll('[data-err]');
  function check(el, show) {
    var ok = el.validity.valid, msg = el.parentNode.querySelector('.err');
    if (ok || show) el.setAttribute('aria-invalid', String(!ok));
    if (!ok && show && !msg) { msg = document.createElement('small'); msg.className = 'err'; el.parentNode.appendChild(msg); }
    if (msg) { if (ok) msg.remove(); else msg.textContent = L(el.getAttribute('data-err')); }
    return ok;
  }
  each(needed, function (el) {
    el.addEventListener('blur', function () { if (el.value) check(el, true); });
    el.addEventListener('input', function () { check(el, false); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    each(needed, function (el) { if (!check(el, true) && !bad) bad = el; });
    if (bad) { bad.focus(); return; }
    var text = build();
    out.textContent = text;
    copy.hidden = false;
    if (INBOX) {
      status.textContent = L('If your email app does not open, copy this and send it to') + ' ' + INBOX + '.';
      location.href = 'mailto:' + INBOX + '?subject=' + encodeURIComponent('RFQ · ' + (list[0] || 'Glassware') + ' · ' + val('company')) + '&body=' + encodeURIComponent(text);
    } else {
      status.textContent = L('Prototype. Nothing was sent.');
    }
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  copy.addEventListener('click', function () {
    var done = function () { copy.textContent = L('Copied'); setTimeout(function () { copy.textContent = L('Copy request'); }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.textContent).then(done, function () {});
  });
})();
