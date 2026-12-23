// Taiyou Glass · website prototype. Nothing on this site sends data anywhere.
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
      var n = document.querySelectorAll('.tbc, .ph, .cert').length;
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
    });
  });

  if (toggle) {
    setReview(store('taiyou-review') === '1' || /[?&]review=1/.test(q));
    toggle.addEventListener('click', function () {
      var on = !document.body.classList.contains('review');
      store('taiyou-review', on ? '1' : '0'); setReview(on);
    });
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

  // Request-a-quote form: builds a plain-text brief on the visitor's own device.
  var form = document.getElementById('rfq');
  if (!form) return;
  var out = document.getElementById('draft'), copy = document.getElementById('copy'), status = document.getElementById('rfq-status');
  var pre = new URLSearchParams(location.search).get('category');
  if (pre && form.elements.category) {
    Array.prototype.forEach.call(form.elements.category.options, function (o) { if (o.value === pre) form.elements.category.value = pre; });
  }
  function val(n) { var el = form.elements[n]; return el && el.value ? String(el.value).trim() : ''; }
  // The request text stays in English because the sales contact reads English.
  function build() {
    var services = Array.prototype.filter.call(form.querySelectorAll('input[name=service]:checked'), Boolean).map(function (c) { return c.value; });
    var rows = [
      ['Company', val('company')], ['Contact', val('name')], ['Email', val('email')],
      ['Business type', val('type')], ['Ship-to', val('destination')],
      ['Product category', val('category')], ['Project type', services.join(', ')],
      ['Capacity / size', val('size')], ['Estimated first order', val('quantity')],
      ['Target in-warehouse date', val('date')], ['Testing or compliance needs', val('compliance')],
      ['Details', val('message')]
    ].filter(function (r) { return r[1]; });
    return 'Request for quotation · Taiyou Glass\n\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n';
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var text = build();
    out.textContent = text;
    copy.hidden = false;
    if (INBOX) {
      status.textContent = L('Your email app should open with this request. If it does not, copy the text below and send it to') + ' ' + INBOX + '.';
      location.href = 'mailto:' + INBOX + '?subject=' + encodeURIComponent('RFQ · ' + (val('category') || 'Glassware') + ' · ' + val('company')) + '&body=' + encodeURIComponent(text);
    } else {
      status.textContent = L('Prototype: nothing was sent. This is the request a buyer would email once the sales inbox is connected.');
    }
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  copy.addEventListener('click', function () {
    var done = function () { copy.textContent = L('Copied'); setTimeout(function () { copy.textContent = L('Copy request'); }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.textContent).then(done, function () {});
  });
})();
