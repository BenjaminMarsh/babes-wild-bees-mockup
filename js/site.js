/* Babe's Wild Bees concept mockup: menu, search, shop filters, demo cart, gallery, forms.
   Product facts come from js/products.js. The cart lives in this browser only; nothing is sent anywhere.
   js/motion.js is optional: without it the same things happen, without moving. */
(function () {
  'use strict';
  var ROOT = document.body.getAttribute('data-root') || '';
  var D = window.BWB_DATA, ALL = window.BWB_PRODUCTS, M = window.BWBMotion || null;
  var KEY = 'bwb-demo-cart', SIX = 6, PAGE = 24;
  var byId = {};
  ALL.forEach(function (p) { byId[p.id] = p; });

  function $(sel, box) { return (box || document).querySelector(sel); }
  function $$(sel, box) { return Array.prototype.slice.call((box || document).querySelectorAll(sel)); }
  function make(tag, cls, text) { var el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; }
  function setNum(el, text, key) { if (M) { M.roll(el, String(text), key); } else { el.textContent = text; } }
  function money(n) { return '$' + n.toFixed(2); }
  function short(n) { return n % 1 ? money(n) : '$' + n; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function smooth() { return M && !M.calm() ? 'smooth' : 'instant'; }
  function thumb(p) { return ROOT + (p.i ? 'images/p/' + p.i + '-360.webp' : 'images/brand/favicon.svg'); }

  /* ----- cart: [{id, qty}], names and prices always read from the shop ----- */
  function readCart() {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    return (Array.isArray(raw) ? raw : []).filter(function (i) { return i && byId[i.id] && i.qty > 0; })
      .map(function (i) { return { id: i.id, qty: Math.min(99, Math.floor(i.qty)) }; });
  }
  function writeCart(items) { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* private mode */ } }
  function count(items) { return items.reduce(function (n, i) { return n + i.qty; }, 0); }
  function shipping(n) { return n === 0 ? 0 : D.ship[n <= SIX ? 0 : 1]; }
  function room(n) {
    if (n === 0) return 'Up to six products ship for one flat ' + money(D.ship[0]) + '.';
    if (n < SIX) return (SIX - n) + ' more can ship for the same ' + money(D.ship[0]) + '.';
    if (n === SIX) return 'That’s six, the most one ' + money(D.ship[0]) + ' rate covers.';
    return 'More than six products ship for ' + money(D.ship[1]) + ', however many you add.';
  }

  /* ----- the comb: six cells, because six products is what one flat rate covers ----- */
  function fillComb(el, items) {
    if (el.classList.contains('comb-full')) return;
    var units = [], cells = el.children, n = count(items);
    items.forEach(function (i) { for (var k = 0; k < i.qty && units.length < SIX; k += 1) units.push(i.id); });
    var before = el._units, fresh = 0;
    for (var c = 0; c < SIX; c += 1) {
      var cell = cells[c], id = units[c];
      cell.classList.remove('is-new');
      if (cell._id === id) continue;
      cell._id = id;
      cell.textContent = '';
      cell.classList.toggle('is-full', !!id);
      if (!id) continue;
      if (byId[id].i) { var img = make('img'); img.alt = ''; img.src = thumb(byId[id]); cell.appendChild(img); }
      if (before) { cell.style.setProperty('--d', fresh * 60 + 'ms'); void cell.offsetWidth; cell.classList.add('is-new'); fresh += 1; }
    }
    el._units = units;
    el.setAttribute('aria-label', 'Your order: ' + (n > SIX ? 'more than six products' : n + ' of 6 products'));
  }
  function paint() {
    var items = readCart(), n = count(items);
    $$('[data-cart-count]').forEach(function (el) { setNum(el, n); });
    $$('[data-cart-label]').forEach(function (el) { el.setAttribute('aria-label', 'Cart, ' + plural(n, 'item')); });
    $$('[data-comb]').forEach(function (el) { fillComb(el, items); });
    var line = $('[data-ship-line]');
    if (line && n) line.textContent = 'You have ' + plural(n, 'product') + ' in your cart. ' + room(n);
    var strip = $('[data-strip-title]');
    if (strip && n) { strip.textContent = plural(n, 'product') + ' in your cart.'; $('[data-strip-more]').textContent = room(n); }
    renderCart(items);
  }

  /* ----- "Added" panel ----- */
  var toast = $('[data-toast]'), toastTimer;
  function hideToast() { toast.classList.remove('is-on'); }
  function restToast() { clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, 6000); }
  function showToast(title, more) {
    $('[data-toast-text]').textContent = title;
    $('[data-toast-more]').textContent = more;
    toast.classList.add('is-on');
    restToast();
  }
  $('[data-toast-close]').addEventListener('click', hideToast);
  ['pointerenter', 'focusin'].forEach(function (t) { toast.addEventListener(t, function () { clearTimeout(toastTimer); }); });
  ['pointerleave', 'focusout'].forEach(function (t) { toast.addEventListener(t, restToast); });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add]');
    if (!btn || btn.disabled) return;
    var p = byId[btn.getAttribute('data-add')], input = $('[data-qty-input]');
    var qty = btn.hasAttribute('data-use-qty') && input ? Math.min(99, Math.max(1, parseInt(input.value, 10) || 1)) : 1;
    var items = readCart(), line = items.filter(function (i) { return i.id === p.id; })[0];
    if (line) { line.qty = Math.min(99, line.qty + qty); } else { items.push({ id: p.id, qty: qty }); }
    writeCart(items);
    function land() { paint(); showToast((qty > 1 ? qty + ' × ' : '') + p.n + ' added', room(count(readCart()))); }
    if (M) { M.added(btn); M.fly(btn, land); } else { land(); }
  });

  /* ----- quantity stepper on product pages ----- */
  document.addEventListener('click', function (e) {
    var step = e.target.closest('[data-qty-step]');
    if (!step) return;
    var input = step.parentNode.querySelector('input');
    input.value = Math.min(99, Math.max(1, (parseInt(input.value, 10) || 1) + parseInt(step.getAttribute('data-qty-step'), 10)));
  });

  /* ----- menu ----- */
  var menuBtn = $('[data-menu-btn]'), nav = $('#site-nav');
  function setMenu(open) { nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  menuBtn.addEventListener('click', function () { openSearch(false); setMenu(!nav.classList.contains('is-open')); });
  document.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !e.target.closest('.site-header')) setMenu(false); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  /* ----- search: words a shopper would use, spelling slips, prices and "milk-free" ----- */
  var SAME = { // what people type -> words the shop uses
    lotion: 'butter', moisturizer: 'butter', moisturiser: 'butter', cream: 'cream butter', exfoliant: 'scrub', exfoliating: 'scrub', exfoliator: 'scrub',
    christma: 'christmas winter', xmas: 'winter', holiday: 'winter', valentine: 'valentine', present: 'gift', guy: 'men unisex', man: 'men unisex', male: 'men unisex',
    dad: 'men unisex', beard: 'shaving', shave: 'shaving', wax: 'candle', facial: 'facial', face: 'facial face', oatmeal: 'oat oatmeal', hand: 'bar', autumn: 'fall', birthday: 'celebrate'
  };
  var SKIP = ' a an and any the for with of in to on my me some something is are that under not no free less than dollar buck fragrance ';
  function plain(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, '').replace(/[^a-z0-9$]+/g, ' ').trim(); }
  function stem(w) { if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y'; return w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w; }
  function words(s) { return plain(s).replace(/\$/g, '').split(' ').filter(Boolean).map(stem); }
  var vocab = null;
  function learn() {
    if (vocab) return;
    vocab = {};
    ALL.forEach(function (p) {
      p._name = words(p.n); p._kind = words(p.l + ' ' + D.types[p.t] + (p.t === 'facial' ? ' soap face' : ''));
      p._smell = words((p.o || '') + ' ' + (p.c || '') + ' ' + (p.f || '').split(' ').map(function (k) { return D.scents[k] || ''; }).join(' '));
      p._rest = words(p.w || '');
      p._name.concat(p._kind, p._smell, p._rest).forEach(function (w) { vocab[w] = 1; });
    });
  }
  function has(list, t) { return list.some(function (w) { return w === t || (t.length > 2 && w.indexOf(t) === 0) || (t.length > 3 && w.indexOf(t) > 0); }); }
  function worth(p, t) { return p._name.indexOf(t) >= 0 ? 12 : has(p._name, t) ? 9 : has(p._kind, t) ? 7 : has(p._smell, t) ? 5 : (p._rest.indexOf(t) >= 0 || (t.length > 3 && has(p._rest, t))) ? 2 : 0; }
  function near(a, b) { // edit distance, one swap counts as one slip
    var d = [], i, j;
    for (i = 0; i <= a.length; i += 1) { d[i] = [i]; for (j = 1; j <= b.length; j += 1) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 99) : j; }
    return d[a.length][b.length];
  }
  function respell(t) {
    var best = null, low = t.length > 7 ? 3 : 2;
    if (t.length < 4) return null;
    Object.keys(vocab).forEach(function (w) { if (Math.abs(w.length - t.length) < 3 && w[0] === t[0]) { var n = near(t, w); if (n < low) { low = n; best = w; } } });
    return best;
  }
  var ANSWERS = [
    [/\bvegan\b|plant based/, 'The shop hasn’t said which products are vegan. Some soaps use goat’s milk, honey, silk or beef tallow, so check each ingredients list.', 'Ask the shop', 'contact.html'],
    [/wedding|favou?r|bridal|bridesmaid|baby shower|wholesale|bulk/, 'Weddings, baby showers, parties and wholesale are by quote.', 'Ask about favors', 'favors.html'],
    [/\bship|deliver|postage/, 'Shipping is a flat rate: ' + money(D.ship[0]) + ' for up to six products.', 'Shipping costs', 'help.html#shipping'],
    [/return|refund|broken|damaged/, 'Looking for help with an order?', 'Returns and problems', 'help.html#returns']
  ];
  // Returns { score(product) or 0, hint: {text, link, href} }
  function ask(q) {
    learn();
    var s = ' ' + plain(q) + ' ', hint = null, m, max = null, noMilk = false, unscented = false;
    ANSWERS.forEach(function (a) { if (!hint && a[0].test(s)) hint = { text: a[1], link: a[2], href: a[3] }; });
    if (/ (dairy|milk) free | (no|without|non) (dairy|milk) | nondairy /.test(s)) { noMilk = true; s = s.replace(/ (dairy|milk) free | (no|without|non) (dairy|milk) | nondairy /g, ' '); hint = { text: 'These have an ingredients list with no goat’s milk, buttermilk or yogurt on it. If you have an allergy, check first.', link: 'Ask the shop', href: 'contact.html' }; }
    if (/ unscented | (fragrance|scent|perfume) free | no (scent|fragrance|perfume) /.test(s)) { unscented = true; s = s.replace(/ unscented | (fragrance|scent|perfume) free | no (scent|fragrance|perfume) /g, ' '); hint = { text: 'Both of these are described as unscented but list vanilla. If you need fragrance-free, check first.', link: 'Ask the shop', href: 'contact.html' }; }
    m = s.match(/ (?:under|below|less than|up to|max) \$? ?(\d+) /) || s.match(/ \$?(\d+) (?:dollars? |bucks? )?(?:or less|or under|and under|max) /) || s.match(/ \$(\d+) /);
    if (m) { max = +m[1]; s = s.replace(m[0], ' '); }
    var toks = s.replace(/\$/g, ' ').split(' ').filter(Boolean).map(stem).filter(function (t) { return SKIP.indexOf(' ' + t + ' ') < 0; });
    var gift = toks.some(function (t) { return t === 'gift' || t === 'present'; });
    if (gift && max !== null) toks = toks.filter(function (t) { return t !== 'gift' && t !== 'present'; });
    if (gift && max === null && !hint) hint = { text: 'Looking for something smaller than a gift box?', link: 'Gifts by price', href: 'gifts.html' };
    function run(list) {
      var out = {}, n = 0;
      ALL.forEach(function (p) {
        if ((max !== null && p.p > max) || (noMilk && p.m !== 'no') || (unscented && (p.f || '').indexOf('none') < 0)) return;
        var sum = 1;
        var ok = list.every(function (t) {
          var w = Math.max.apply(null, [worth(p, t)].concat((SAME[t] || '').split(' ').filter(Boolean).map(function (x) { var v = worth(p, stem(x)); return v >= 5 ? v * 0.8 : 0; })));
          sum += w; return w > 0;
        });
        if (ok) { out[p.id] = sum; n += 1; }
      });
      return { hits: out, n: n };
    }
    var got = run(toks);
    if (!got.n && toks.length) {
      var fixed = toks.map(function (t) { return vocab[t] || SAME[t] ? t : respell(t) || t; });
      if (fixed.join() !== toks.join()) { got = run(fixed); if (got.n && !hint) hint = { text: 'Showing results for “' + fixed.join(' ') + '”.' }; }
    }
    return { hits: got.hits, n: got.n, hint: hint };
  }
  function hintInto(el, hint) {
    el.textContent = '';
    if (!hint) return;
    el.appendChild(document.createTextNode(hint.text + (hint.link ? ' ' : '')));
    if (hint.link) { var a = make('a', '', hint.link); a.href = ROOT + hint.href; el.appendChild(a); }
  }

  /* ----- header search: the icon opens into a bar with suggestions ----- */
  var hs = $('[data-hsearch]'), hsBtn = $('button', hs), hsInput = $('input', hs), panel = make('div', 'suggest'), note = make('p'), menu = make('div'), on = -1;
  // The note is read out as it changes; only the choices are inside the list, as screen readers expect.
  panel.hidden = true; note.setAttribute('role', 'status');
  menu.id = 'suggest'; menu.setAttribute('role', 'listbox'); menu.setAttribute('aria-label', 'Suggestions');
  panel.appendChild(note); panel.appendChild(menu); hs.appendChild(panel);
  hsInput.setAttribute('role', 'combobox'); hsInput.setAttribute('aria-autocomplete', 'list'); hsInput.setAttribute('aria-controls', 'suggest'); hsInput.setAttribute('aria-expanded', 'false');
  function openSearch(open) {
    if (open) {
      setMenu(false);
      // Desktop: a set width. Phone: everything left of the button, over the shop's name.
      var space = hs.getBoundingClientRect().right - hs.parentNode.getBoundingClientRect().left;
      hs.style.setProperty('--open', (window.innerWidth > 1099 ? 380 : space) + 'px');
    }
    hs.classList.toggle('is-open', open);
    hsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { hsInput.focus(); suggest(); } else { showPanel(false); }
  }
  function showPanel(yes) { panel.hidden = !yes; hsInput.setAttribute('aria-expanded', yes && menu.children.length ? 'true' : 'false'); if (!yes) pick(-1); }
  function option(href, cls) { var a = make('a', cls); a.href = href; a.setAttribute('role', 'option'); a.id = 'sg-' + menu.children.length; a.tabIndex = -1; a.setAttribute('aria-selected', 'false'); menu.appendChild(a); return a; }
  function pick(i) {
    var opts = $$('[role="option"]', panel);
    on = opts.length ? (i + opts.length + 1) % (opts.length + 1) : -1;
    if (i < 0 && i !== -2) on = -1;
    if (on === opts.length) on = -1;
    opts.forEach(function (o, k) { o.setAttribute('aria-selected', k === on ? 'true' : 'false'); });
    if (on >= 0) { hsInput.setAttribute('aria-activedescendant', opts[on].id); opts[on].scrollIntoView({ block: 'nearest' }); } else { hsInput.removeAttribute('aria-activedescendant'); }
  }
  function suggest() {
    var q = hsInput.value.trim();
    menu.textContent = ''; on = -1; hsInput.removeAttribute('aria-activedescendant');
    if (!q) {
      hintInto(note, null);
      [['Soaps', 'shop.html?type=soap'], ['Candles', 'shop.html?type=candle'], ['Body butters, scrubs & baths', 'shop.html?type=care'], ['Gifts by price', 'gifts.html']].forEach(function (x) { option(ROOT + x[1], 'is-plain').textContent = x[0]; });
      showPanel(true); return;
    }
    var got = ask(q);
    hintInto(note, got.hint || (got.n ? null : { text: 'Nothing matches “' + q + '”. Try a scent like lavender, rose or balsam.' }));
    ALL.filter(function (p) { return got.hits[p.id]; }).sort(function (a, b) { return (a.out || 0) - (b.out || 0) || got.hits[b.id] - got.hits[a.id]; }).slice(0, got.hint ? 4 : 5).forEach(function (p) {
      var a = option(ROOT + 'product/' + p.id + '.html'), img = make('img'), mid = make('span', '', p.n);
      img.src = thumb(p); img.alt = '';
      mid.appendChild(make('small', '', p.l + (p.out ? ', sold out' : '')));
      a.appendChild(img); a.appendChild(mid); a.appendChild(make('b', '', short(p.p)));
    });
    if (got.n) option(ROOT + 'shop.html?q=' + encodeURIComponent(q), 'is-plain').textContent = got.n === 1 ? 'See it in the shop' : 'See all ' + got.n + ' results';
    showPanel(true);
  }
  hsInput.addEventListener('input', suggest);
  panel.addEventListener('mousedown', function (e) { e.preventDefault(); }); // keep typing focus, so a tap on a result isn't lost
  hs.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && hs.classList.contains('is-open')) { hsInput.value = ''; openSearch(false); hsBtn.focus(); }
    if (e.key === 'ArrowDown' && !panel.hidden) { e.preventDefault(); pick(on + 1); }
    if (e.key === 'ArrowUp' && !panel.hidden) { e.preventDefault(); pick(on < 0 ? $$('[role="option"]', panel).length - 1 : on === 0 ? -1 : on - 1); }
  });
  hs.addEventListener('submit', function (e) {
    if (!hs.classList.contains('is-open')) { e.preventDefault(); openSearch(true); return; }
    var chosen = $('[aria-selected="true"]', panel), q = hsInput.value.trim();
    if (chosen) { e.preventDefault(); location.href = chosen.href; return; }
    if (!q) { e.preventDefault(); openSearch(false); hsBtn.focus(); return; }
    if (!shop) return; // other pages: the form opens shop.html?q=…
    e.preventDefault();
    hsInput.value = ''; openSearch(false);
    shop.search(q);
  });
  hs.addEventListener('focusout', function (e) { if (!hs.contains(e.relatedTarget) && hs.classList.contains('is-open')) openSearch(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

  /* ----- shop page ----- */
  var shop = $('[data-shop-grid]') ? startShop() : null;
  function startShop() {
    var grid = $('[data-shop-grid]'), form = $('[data-filters]'), home = $('[data-filter-home]'), sheet = $('[data-filter-sheet]');
    var search = $('[data-search-input]'), sort = $('[data-sort]'), pills = $$('[data-type-pill]'), line = $('[data-shop-hint]');
    var cards = {}, state;
    $$('[data-card]', grid).forEach(function (c) { cards[c.getAttribute('data-id')] = c; });
    var url = new URLSearchParams(location.search);
    function list(k) { return (url.get(k) || '').split(',').filter(Boolean); }
    function empty() { return { type: [], max: '', scent: [], made: [], collection: [], stock: false, q: '', sort: 'featured', show: PAGE }; }
    state = empty();
    list('type').forEach(function (t) { state.type = state.type.concat(D.groups[t] || (D.types[t] ? [t] : [])); });
    ['scent', 'made', 'collection'].forEach(function (k) { state[k] = list(k); });
    if (+url.get('max') > 0) state.max = String(+url.get('max'));
    state.stock = url.get('stock') === '1'; state.q = url.get('q') || '';
    if ($('option[value="' + (url.get('sort') || '').replace(/[^a-z-]/g, '') + '"]', sort)) state.sort = url.get('sort') || 'featured';
    state.show = Math.max(PAGE, Math.min(ALL.length, +url.get('show') || PAGE));

    var found = null;
    var tests = {
      type: function (p) { return !state.type.length || state.type.indexOf(p.t) >= 0; },
      max: function (p) { return !state.max || p.p <= +state.max; },
      scent: function (p) { return !state.scent.length || (p.f || '').split(' ').some(function (f) { return state.scent.indexOf(f) >= 0; }); },
      made: function (p) { return state.made.indexOf('nomilk') < 0 || p.m === 'no'; },
      collection: function (p) { return !state.collection.length || state.collection.indexOf(p.c) >= 0; },
      stock: function (p) { return !state.stock || !p.out; },
      q: function (p) { return !found || !!found.hits[p.id]; }
    };
    function passes(p, skip) { return Object.keys(tests).every(function (k) { return k === skip || tests[k](p); }); }
    function same(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) >= 0; }); }
    function typeName(t) { return same(t, D.groups.soap) ? 'Soaps' : same(t, D.groups.care) ? 'Body care' : t.length === 1 ? D.types[t[0]] : ''; }
    function title() {
      if (state.q) return 'Results for “' + state.q + '”';
      if (typeName(state.type)) return typeName(state.type);
      if (state.type.length) return 'Shop';
      if (state.collection.length === 1) return state.collection[0];
      if (state.scent.length === 1) return D.scents[state.scent[0]] || 'Shop';
      if (state.max) return '$' + state.max + ' or less';
      return 'Everything in the shop';
    }

    function apply(tapped) {
      found = state.q.trim() ? ask(state.q) : null;
      var hits = ALL.filter(function (p) { return passes(p); });
      var by = { 'price-asc': function (a, b) { return a.p - b.p; }, 'price-desc': function (a, b) { return b.p - a.p; }, name: function (a, b) { return a.n.localeCompare(b.n); } }[state.sort];
      if (by) hits.sort(by); else if (found) hits.sort(function (a, b) { return (a.out || 0) - (b.out || 0) || found.hits[b.id] - found.hits[a.id]; });
      var shown = hits.slice(0, state.show), keep = {};
      shown.forEach(function (p) { keep[p.id] = 1; });
      hits.concat(ALL.filter(function (p) { return hits.indexOf(p) < 0; })).forEach(function (p) { var c = cards[p.id]; c.hidden = !keep[p.id]; grid.appendChild(c); });
      if (M && tapped) M.stagger(shown.map(function (p) { return cards[p.id]; }));
      setNum($('[data-result-count]'), plural(hits.length, 'product'));
      $('[data-shop-title]').textContent = title();
      $('[data-empty]').hidden = hits.length !== 0;
      var hint = found && found.hint;
      if (!hint && state.made.length) hint = { text: 'Only products with a published ingredients list can show here. If you have an allergy, check first.', link: 'Ask the shop', href: 'contact.html' };
      if (!hint && state.scent.indexOf('none') >= 0) hint = { text: 'Both are described as unscented but list vanilla. If you need fragrance-free, check first.', link: 'Ask the shop', href: 'contact.html' };
      hintInto(line, hint); line.hidden = !hint;
      var left = hits.length - shown.length;
      $('[data-more-row]').hidden = left <= 0;
      $('[data-more-line]').textContent = 'Showing ' + shown.length + ' of ' + hits.length;
      $('[data-more]').textContent = 'Show ' + Math.min(PAGE, left) + ' more';
      $('[data-sheet-done]').textContent = hits.length ? 'Show ' + plural(hits.length, 'product') : 'No products match';

      // Controls follow the state, wherever it was changed.
      pills.forEach(function (b) { var t = b.getAttribute('data-type-pill'); b.setAttribute('aria-pressed', (t === 'all' ? !state.type.length : state.type.indexOf(t) >= 0) ? 'true' : 'false'); });
      $$('input[type="checkbox"][name], input[type="radio"]', form).forEach(function (i) {
        if (i.name === 'stock') { i.checked = state.stock; return; }
        i.checked = i.type === 'radio' ? i.value === state.max : state[i.name].indexOf(i.value) >= 0;
        var n = ALL.filter(function (p) {
          return passes(p, i.name) && (i.name === 'type' ? p.t === i.value : i.name === 'max' ? !i.value || p.p <= +i.value : i.name === 'scent' ? (p.f || '').split(' ').indexOf(i.value) >= 0 : i.name === 'made' ? p.m === 'no' : p.c === i.value);
        }).length;
        $('[data-n]', i.parentNode).textContent = n;
        i.parentNode.classList.toggle('is-none', n === 0);
      });
      if (document.activeElement !== search) search.value = state.q;
      sort.value = state.sort;
      chips();
      $('[data-shop-line]').hidden = !!(state.q || state.type.length || rowsOn());
      var next = new URLSearchParams();
      if (state.type.length) next.set('type', same(state.type, D.groups.soap) ? 'soap' : same(state.type, D.groups.care) ? 'care' : state.type.join(','));
      ['collection', 'scent', 'made'].forEach(function (k) { if (state[k].length) next.set(k, state[k].join(',')); });
      if (state.max) next.set('max', state.max);
      if (state.stock) next.set('stock', '1');
      if (state.q) next.set('q', state.q);
      if (state.sort !== 'featured') next.set('sort', state.sort);
      if (state.show > PAGE) next.set('show', state.show);
      try { history.replaceState(null, '', location.pathname + (next.toString() ? '?' + next : '')); } catch (e) { /* file:// in some browsers */ }
      $$('#site-nav a').forEach(function (a) {
        var want = same(state.type, D.groups.soap) ? 'type=soap' : same(state.type, ['candle']) ? 'type=candle' : same(state.type, D.groups.care) ? 'type=care' : 'shop.html';
        if (a.getAttribute('href').slice(-want.length) === want) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    }
    function rowsOn() { return state.max || state.stock || state.scent.length || state.made.length || state.collection.length; }
    function chips() {
      var box = $('[data-applied]'), rows = [];
      if (state.q) rows.push(['Search: ' + state.q, function () { state.q = ''; }]);
      if (typeName(state.type)) rows.push([typeName(state.type), function () { state.type = []; }, state.type.length === 1]);
      else state.type.forEach(function (t) { rows.push([D.types[t], function () { state.type = state.type.filter(function (x) { return x !== t; }); }, true]); });
      if (state.max) rows.push(['$' + state.max + ' or less', function () { state.max = ''; }]);
      state.scent.forEach(function (s) { rows.push([D.scents[s] || s, function () { state.scent = state.scent.filter(function (x) { return x !== s; }); }]); });
      if (state.made.length) rows.push(['No milk listed', function () { state.made = []; }]);
      state.collection.forEach(function (c) { rows.push([c, function () { state.collection = state.collection.filter(function (x) { return x !== c; }); }]); });
      if (state.stock) rows.push(['In stock only', function () { state.stock = false; }]);
      // Phones show the type in the row of pills already, so it isn't repeated as a tag there.
      var on = rows.length;
      if (window.innerWidth < 1000) rows = rows.filter(function (r) { return !r[2]; });
      var tag = $('[data-filter-n]'), had = box.contains(document.activeElement);
      var n = rows.length - (state.q ? 1 : 0);
      tag.hidden = !n; tag.textContent = n;
      box.textContent = ''; box.hidden = !rows.length;
      rows.forEach(function (r) {
        var b = make('button', '', r[0]); b.type = 'button'; b.setAttribute('aria-label', 'Remove filter: ' + r[0]);
        b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>');
        b.addEventListener('click', function () { r[1](); state.show = PAGE; apply(true); });
        box.appendChild(b);
      });
      if (on > 1 && rows.length) { var all = make('button', 'link-btn', 'Clear all'); all.type = 'button'; all.addEventListener('click', clear); box.appendChild(all); }
      if (had) ($('button', box) || $('[data-sort]')).focus();
    }
    function clear() { var s = state.sort; state = empty(); state.sort = s; apply(true); }
    function toTop() { var y = $('[data-toolbar]').parentNode.querySelector('.shop-layout').getBoundingClientRect().top - 130; if (y < 0) window.scrollBy({ top: y, behavior: 'instant' }); }

    pills.forEach(function (b) { b.addEventListener('click', function () { var t = b.getAttribute('data-type-pill'); state.type = t === 'all' || same(state.type, [t]) ? [] : [t]; state.show = PAGE; apply(true); }); });
    form.addEventListener('change', function (e) {
      var i = e.target;
      if (i === search) return;
      if (i.name === 'stock') state.stock = i.checked;
      else if (i.type === 'radio') state.max = i.value;
      else state[i.name] = i.checked ? state[i.name].concat(i.value) : state[i.name].filter(function (x) { return x !== i.value; });
      state.show = PAGE; apply(true); if (!sheet.open) toTop();
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); search.blur(); if (sheet.open) closeSheet(); });
    search.addEventListener('input', function () { state.q = search.value; state.show = PAGE; apply(); });
    sort.addEventListener('change', function () { state.sort = sort.value; apply(true); });
    $$('[data-clear]').forEach(function (b) { b.addEventListener('click', clear); });
    $('[data-more]').addEventListener('click', function () {
      var first = $$('[data-card]:not([hidden])', grid).length;
      state.show += PAGE; apply();
      var fresh = $$('[data-card]:not([hidden])', grid).slice(first);
      if (M) M.stagger(fresh);
      if (fresh[0]) $('.card-name a', fresh[0]).focus({ preventScroll: true });
    });

    /* Phones and tablets: the same filters, moved into a sheet from the bottom. */
    $('[data-filter-open]').addEventListener('click', function () { $('[data-sheet-body]').appendChild(form); sheet.classList.remove('is-closing'); sheet.showModal(); });
    function closeSheet() {
      if (!M || M.calm()) { sheet.close(); return; }
      sheet.classList.add('is-closing');
      setTimeout(function () { sheet.classList.remove('is-closing'); sheet.close(); }, 190);
    }
    sheet.addEventListener('close', function () { home.appendChild(form); toTop(); });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    $('[data-sheet-close]').addEventListener('click', closeSheet);
    $('[data-sheet-done]').addEventListener('click', closeSheet);
    apply();
    return { search: function (q) { state = empty(); state.q = q; apply(true); window.scrollTo({ top: 0, behavior: 'instant' }); } };
  }

  /* ----- product photos: a strip to swipe, small photos to tap, arrows for a mouse ----- */
  (function () {
    var first = $('[data-gallery-main]'), thumbs = $$('[data-thumb]');
    if (!first || thumbs.length < 2) return;
    var strip = first.parentNode, view = strip.parentNode, at = 0, aim = null;
    var slides = thumbs.map(function (t, i) {
      var img = first;
      if (i) {
        img = make('img'); img.loading = 'lazy'; img.decoding = 'async';
        img.src = t.getAttribute('data-thumb'); img.alt = t.getAttribute('data-alt');
        strip.appendChild(img);
      }
      img.style.backgroundImage = 'url("' + t.querySelector('img').src + '")'; // the small one shows until the large one is in
      return img;
    });
    var steps = [-1, 1].map(function (d) {
      var b = make('button', 'gallery-step'); b.type = 'button'; b.setAttribute('data-step', d); b.setAttribute('aria-label', d < 0 ? 'Previous photo' : 'Next photo');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>';
      b.addEventListener('click', function () { go(at + d); });
      view.appendChild(b); return b;
    });
    strip.classList.add('strip');
    strip.tabIndex = -1; // keyboards use the small photos
    function mark(i) {
      if (!slides[i]) return;
      at = i;
      slides.forEach(function (s, n) { s.toggleAttribute('data-gallery-main', n === i); });
      thumbs.forEach(function (t, n) { t.setAttribute('aria-current', n === i ? 'true' : 'false'); });
      steps[0].disabled = i === 0; steps[1].disabled = i === slides.length - 1;
    }
    function go(i) {
      if (!slides[i]) return;
      mark(i);
      clearTimeout(aim); aim = setTimeout(function () { aim = null; }, 700);
      strip.scrollTo({ left: i * strip.clientWidth, behavior: smooth() });
    }
    thumbs.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
    strip.addEventListener('pointerdown', function () { clearTimeout(aim); aim = null; });
    strip.addEventListener('scroll', function () { if (!aim) mark(Math.round(strip.scrollLeft / strip.clientWidth)); }, { passive: true });
    mark(0);
  })();

  /* ----- the buy button follows once the real one is off screen ----- */
  var bar = $('[data-buybar]'), real = $('.buy-row .btn');
  if (bar && real && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (x) { bar.classList.toggle('is-on', !x[0].isIntersecting); }, { threshold: 0.6 }).observe(real);
  }

  /* ----- cart page: rows are changed where they stand, never rebuilt, so the keyboard keeps its place ----- */
  var cartRoot, rows, last;
  function renderCart(items) {
    if (cartRoot === undefined) cartRoot = $('[data-cart-page]');
    if (!cartRoot) return;
    var box = $('[data-cart-items]'), n = count(items), sub = 0;
    rows = rows || {};
    items.forEach(function (i, at) {
      var p = byId[i.id], li = rows[i.id];
      sub += p.p * i.qty;
      if (!li) {
        li = rows[i.id] = make('li', 'cart-item'); li.setAttribute('data-id', p.id);
        li.innerHTML = '<img alt="" width="88" height="110"><div><h2><a></a></h2><div class="muted"></div><div class="cart-controls"><div class="qty"><button type="button" data-cart-step="-1">−</button><input type="number" min="1" max="99" inputmode="numeric" data-cart-qty><button type="button" data-cart-step="1">+</button></div><button type="button" class="link-btn" data-cart-remove>Remove</button></div></div><div class="line-total"></div>';
        $('img', li).src = thumb(p);
        $('h2 a', li).href = ROOT + 'product/' + p.id + '.html'; $('h2 a', li).textContent = p.n;
        $('.muted', li).textContent = p.l + ' · ' + short(p.p) + ' each';
        $('[data-cart-step="-1"]', li).setAttribute('aria-label', 'One fewer ' + p.n);
        $('[data-cart-step="1"]', li).setAttribute('aria-label', 'One more ' + p.n);
        $('input', li).setAttribute('aria-label', 'Quantity of ' + p.n);
        $('[data-cart-remove]', li).setAttribute('aria-label', 'Remove ' + p.n);
      }
      if ($('input', li).value !== String(i.qty)) $('input', li).value = i.qty;
      setNum($('.line-total', li), money(p.p * i.qty));
      if (box.children[at] !== li) box.insertBefore(li, box.children[at] || null);
    });
    Object.keys(rows).forEach(function (id) { if (!items.some(function (i) { return i.id === id; })) { rows[id].remove(); delete rows[id]; } });
    $('[data-cart-empty]').hidden = n !== 0;
    $('[data-cart-full]').hidden = n === 0;
    cartRoot.classList.remove('is-filling');
    setNum($('[data-subtotal]'), money(sub));
    setNum($('[data-shipping]'), money(shipping(n)));
    $('[data-shipping-rule]').textContent = n <= SIX ? 'Flat rate up to six products, ' + money(D.ship[1]) + ' above' : 'Flat rate above six products';
    setNum($('[data-total]'), money(sub + shipping(n)));
    setNum($('[data-item-count]'), plural(n, 'item'));
    $('[data-room-title]').textContent = n < SIX ? 'Room for ' + (SIX - n) + ' more' : n === SIX ? 'Six products, one flat rate' : 'More than six products';
    $('[data-room-more]').textContent = n < SIX ? 'Up to six products ship for the same ' + money(D.ship[0]) + '.' : n === SIX ? 'One more would move shipping from ' + money(D.ship[0]) + ' to ' + money(D.ship[1]) + '.' : 'Shipping is ' + money(D.ship[1]) + ', however many you add. Six or fewer ship for ' + money(D.ship[0]) + '.';
    var ideas = $('[data-ideas]'), fit = 0;
    ideas.hidden = n === 0 || n >= SIX;
    $$('[data-card]', ideas).forEach(function (c) { var ok = fit < 4 && !items.some(function (i) { return i.id === c.getAttribute('data-id'); }); c.hidden = !ok; if (ok) fit += 1; });
  }
  if ($('[data-cart-page]')) {
    var live = $('[data-cart-live]'), undo = $('[data-undo]');
    var setQty = function (id, qty) {
      var items = readCart(), i = items.filter(function (x) { return x.id === id; })[0];
      if (!i) return;
      i.qty = Math.min(99, Math.max(1, qty || 1));
      writeCart(items); paint();
      live.textContent = byId[id].n + ', quantity ' + i.qty + '. Total ' + $('[data-total]').textContent;
    };
    $('[data-cart-items]').addEventListener('click', function (e) {
      var li = e.target.closest('.cart-item'), step = e.target.closest('[data-cart-step]');
      if (!li) return;
      var id = li.getAttribute('data-id'), items = readCart();
      if (step) { setQty(id, (items.filter(function (x) { return x.id === id; })[0] || { qty: 1 }).qty + parseInt(step.getAttribute('data-cart-step'), 10)); return; }
      if (!e.target.closest('[data-cart-remove]')) return;
      last = items;
      writeCart(items.filter(function (x) { return x.id !== id; })); paint();
      $('[data-undo-text]').textContent = byId[id].n + ' removed'; undo.hidden = false; $('[data-undo-btn]').focus();
    });
    $('[data-cart-items]').addEventListener('change', function (e) { if (e.target.matches('[data-cart-qty]')) setQty(e.target.closest('.cart-item').getAttribute('data-id'), parseInt(e.target.value, 10)); });
    $('[data-undo-btn]').addEventListener('click', function () { writeCart(last); undo.hidden = true; paint(); var a = $('.cart-item h2 a'); if (a) a.focus(); });
    $('[data-empty-cart]').addEventListener('click', function () { last = readCart(); writeCart([]); paint(); $('[data-undo-text]').textContent = 'Cart emptied'; undo.hidden = false; $('[data-undo-btn]').focus(); });
    $('[data-checkout]').addEventListener('click', function () { var d = $('[data-checkout-dialog]'); if (d.showModal) d.showModal(); });
  }

  /* ----- "Ask about this candle" fills in what the message is about ----- */
  var about = $('[data-about-line]'), asked = byId[new URLSearchParams(location.search).get('about')];
  if (about && asked) { about.textContent = 'About: ' + asked.n + ' (' + asked.l.toLowerCase() + ', ' + short(asked.p) + ')'; about.hidden = false; $('#c-topic').value = 'product'; }

  /* ----- demo forms: nothing is sent ----- */
  $$('form[data-demo-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('[data-form-msg]', f), email = $('input[type="email"]', f);
      function done() { msg.hidden = false; msg.focus(); }
      if (!email.value.trim() || !email.checkValidity()) { refuse(email, 'Enter an email address, like you@example.com.'); return; }
      if (M) M.ring($('button[type="submit"]', f), done); else done();
    });
  });
  function refuse(field, text) { // red, in words, and with a shake when motion is on
    var id = field.id + '-msg', note = document.getElementById(id);
    if (!note) {
      note = make('p', 'field-msg'); note.id = id; note.setAttribute('role', 'alert');
      (field.closest('.join') || field.parentNode).appendChild(note);
      field.setAttribute('aria-describedby', id);
      field.addEventListener('input', function () { field.removeAttribute('aria-invalid'); note.textContent = ''; });
    }
    note.textContent = text;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
    if (M) M.shake(field);
  }

  /* ----- the owner's "To fill in" notes can be hidden, to see the shop as a customer would ----- */
  function notes(off) {
    document.documentElement.classList.toggle('notes-off', off);
    try { localStorage.setItem('bwb-notes', off ? 'off' : 'on'); } catch (e) { /* private mode */ }
    $$('[data-notes-toggle]').forEach(function (b) { b.textContent = off ? 'Show the owner’s notes' : 'Hide the owner’s notes'; b.setAttribute('aria-pressed', off ? 'false' : 'true'); });
  }
  if (/[?&]notes=on/.test(location.search)) notes(false); else if (document.documentElement.classList.contains('notes-off')) notes(true);
  $$('[data-notes-toggle]').forEach(function (b) { b.addEventListener('click', function () { notes(!document.documentElement.classList.contains('notes-off')); }); });

  window.addEventListener('pageshow', function (e) { if (e.persisted) paint(); }); // back button: the cart may have changed
  paint();
})();
