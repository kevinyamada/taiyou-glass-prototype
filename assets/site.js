// Taiyou Glass · website prototype. Nothing on this site sends data anywhere.
(function () {
  'use strict';
  // Set by the release build only. Empty in the prototype: the form shows a draft instead of opening mail.
  var INBOX = '';

  var menu = document.querySelector('.menu'), nav = document.querySelector('.nav');
  if (menu && nav) menu.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });

  // Review mode highlights every statement, photo and document the factory still has to confirm.
  var toggle = document.getElementById('review-toggle');
  function store(v) { try { if (v === undefined) return localStorage.getItem('taiyou-review'); localStorage.setItem('taiyou-review', v); } catch (e) { return null; } }
  function setReview(on) {
    document.body.classList.toggle('review', on);
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(on));
      var n = document.querySelectorAll('.tbc, .ph, .cert').length;
      toggle.textContent = on ? 'Hide items to confirm (' + n + ' on this page)' : 'Highlight items to confirm';
    }
  }
  if (toggle) {
    setReview(store() === '1' || /[?&]review=1/.test(location.search));
    toggle.addEventListener('click', function () {
      var on = !document.body.classList.contains('review');
      store(on ? '1' : '0'); setReview(on);
    });
  }

  // Request-a-quote form: builds a plain-text brief on the visitor's own device.
  var form = document.getElementById('rfq');
  if (!form) return;
  var out = document.getElementById('draft'), copy = document.getElementById('copy'), status = document.getElementById('rfq-status');
  var pre = new URLSearchParams(location.search).get('category');
  if (pre && form.elements.category) {
    Array.prototype.forEach.call(form.elements.category.options, function (o) { if (o.value === pre) form.elements.category.value = pre; });
  }
  function val(n) { var el = form.elements[n]; return el && el.value ? String(el.value).trim() : ''; }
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
      status.textContent = 'Your email app should open with this request. If it does not, copy the text below and send it to ' + INBOX + '.';
      location.href = 'mailto:' + INBOX + '?subject=' + encodeURIComponent('RFQ · ' + (val('category') || 'Glassware') + ' · ' + val('company')) + '&body=' + encodeURIComponent(text);
    } else {
      status.textContent = 'Prototype: nothing was sent. This is the request a buyer would email once the sales inbox is connected.';
    }
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy request'; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.textContent).then(done, function () {});
  });
})();
