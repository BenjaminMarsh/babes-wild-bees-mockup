/* Babe's Wild Bees concept mockup: menu, demo cart, shop filters, gallery.
   The cart lives in this browser only (localStorage). Nothing is sent anywhere. */
(function () {
  'use strict';
  var ROOT = document.body.getAttribute('data-root') || '';
  var KEY = 'bwb-demo-cart';
  var SHIP_SMALL = 10.85; // live site: up to six products
  var SHIP_LARGE = 21.7;  // live site: more than six products

  var M = window.BWBMotion || null; // js/motion.js, optional
  function setNum(el, text, key) { if (M) { M.roll(el, String(text), key); } else { el.textContent = text; } }

  function money(n) { return '$' + n.toFixed(2); }
  function readCart() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function writeCart(items, later) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* private mode */ }
    if (!later) paintCount();
  }
  function cartCount(items) { return items.reduce(function (n, i) { return n + i.qty; }, 0); }
  function paintCount() {
    var n = cartCount(readCart());
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { setNum(el, n); });
    document.querySelectorAll('[data-cart-label]').forEach(function (el) {
      el.setAttribute('aria-label', 'Cart, ' + n + (n === 1 ? ' item' : ' items'));
    });
  }

  /* ----- menu ----- */
  var menuBtn = document.querySelector('[data-menu-btn]');
  var nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    });
  }

  /* ----- header search: the icon opens into a bar, enter goes to the shop ----- */
  var hs = document.querySelector('[data-hsearch]');
  if (hs) {
    var hsBtn = hs.querySelector('button');
    var hsInput = hs.querySelector('input');
    var openSearch = function (open) {
      if (open) {
        // Desktop: a set width. Phone: everything left of the button, over the shop's name.
        var room = hs.getBoundingClientRect().right - hs.parentNode.getBoundingClientRect().left;
        hs.style.setProperty('--open', (window.innerWidth > 900 ? 300 : room) + 'px');
      }
      hs.classList.toggle('is-open', open);
      hsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) hsInput.focus();
    };
    hs.addEventListener('submit', function (e) {
      var q = hsInput.value.trim();
      if (!hs.classList.contains('is-open')) { e.preventDefault(); openSearch(true); return; }
      if (!q) { e.preventDefault(); openSearch(false); hsBtn.focus(); return; }
      var here = document.querySelector('[data-search-input]');
      if (!here) return; // other pages: the form opens shop.html?q=…
      e.preventDefault();
      here.value = q;
      here.dispatchEvent(new Event('input', { bubbles: true }));
      hsInput.blur();
      var line = document.querySelector('.result-line');
      window.scrollTo({ top: line.getBoundingClientRect().top + window.scrollY - 240 });
    });
    hs.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hs.classList.contains('is-open')) { hsInput.value = ''; openSearch(false); hsBtn.focus(); }
    });
    hs.addEventListener('focusout', function (e) {
      if (!hs.contains(e.relatedTarget) && !hsInput.value.trim()) openSearch(false);
    });
  }

  /* ----- toast ----- */
  var toast = document.querySelector('[data-toast]');
  var toastTimer;
  function showToast(text) {
    if (!toast) return;
    toast.querySelector('[data-toast-text]').textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 3500);
  }

  /* ----- add to cart ----- */
  function addToCart(item, qty, btn) {
    var items = readCart();
    var found = items.filter(function (i) { return i.id === item.id; })[0];
    if (found) { found.qty = Math.min(99, found.qty + qty); }
    else { items.push({ id: item.id, name: item.name, type: item.type, price: item.price, img: item.img, url: item.url, qty: qty }); }
    function land() { paintCount(); showToast(qty + ' × ' + item.name + ' added to cart'); }
    writeCart(items, true);
    if (M && btn) { M.added(btn); M.fly(btn, land); } else { land(); }
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add]');
    if (!btn || btn.disabled) return;
    var item = JSON.parse(btn.getAttribute('data-add'));
    var qtyInput = document.querySelector('[data-qty-input]');
    var qty = btn.hasAttribute('data-use-qty') && qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 1) : 1;
    addToCart(item, qty, btn);
  });

  /* ----- quantity stepper on product pages ----- */
  document.addEventListener('click', function (e) {
    var step = e.target.closest('[data-qty-step]');
    if (!step) return;
    var input = step.parentNode.querySelector('input');
    var next = (parseInt(input.value, 10) || 1) + parseInt(step.getAttribute('data-qty-step'), 10);
    input.value = Math.min(99, Math.max(1, next));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  /* ----- product gallery ----- */
  var mainImg = document.querySelector('[data-gallery-main]');
  if (mainImg && !(M && M.gallery(mainImg))) {
    document.querySelectorAll('[data-thumb]').forEach(function (t) {
      t.addEventListener('click', function () {
        mainImg.src = t.getAttribute('data-thumb');
        mainImg.alt = t.getAttribute('data-alt');
        document.querySelectorAll('[data-thumb]').forEach(function (o) { o.setAttribute('aria-current', o === t ? 'true' : 'false'); });
      });
    });
  }

  /* ----- shop filters ----- */
  var grid = document.querySelector('[data-shop-grid]');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-card]'));
    var pills = Array.prototype.slice.call(document.querySelectorAll('[data-type-pill]'));
    var collectionSel = document.querySelector('[data-collection-filter]');
    var sortSel = document.querySelector('[data-sort]');
    var search = document.querySelector('[data-search-input]');
    var stockBox = document.querySelector('[data-in-stock]');
    var countEl = document.querySelector('[data-result-count]');
    var emptyEl = document.querySelector('[data-empty]');
    var clearBtns = document.querySelectorAll('[data-clear]');
    var state = { type: 'all', collection: '', sort: 'featured', q: '', stock: false };

    var params = new URLSearchParams(location.search);
    if (params.get('type')) state.type = params.get('type');
    if (params.get('collection')) state.collection = params.get('collection');
    if (params.get('q')) state.q = params.get('q');

    function apply(tapped) {
      var q = state.q.trim().toLowerCase();
      var shown = cards.filter(function (c) {
        var ok = (state.type === 'all' || c.getAttribute('data-type') === state.type) &&
          (!state.collection || c.getAttribute('data-collection') === state.collection) &&
          (!state.stock || c.getAttribute('data-stock') === '1') &&
          (!q || c.getAttribute('data-search').indexOf(q) !== -1);
        c.hidden = !ok;
        return ok;
      });
      var sorted = cards.slice().sort(function (a, b) {
        if (state.sort === 'price-asc') return a.getAttribute('data-price') - b.getAttribute('data-price');
        if (state.sort === 'price-desc') return b.getAttribute('data-price') - a.getAttribute('data-price');
        if (state.sort === 'name') return a.getAttribute('data-name').localeCompare(b.getAttribute('data-name'));
        return a.getAttribute('data-order') - b.getAttribute('data-order');
      });
      sorted.forEach(function (c) { grid.appendChild(c); });
      if (M && tapped === true) M.stagger(sorted.filter(function (c) { return !c.hidden; }));
      setNum(countEl, shown.length + (shown.length === 1 ? ' product' : ' products'));
      emptyEl.hidden = shown.length !== 0;
      pills.forEach(function (p) { p.setAttribute('aria-pressed', p.getAttribute('data-type-pill') === state.type ? 'true' : 'false'); });
      collectionSel.value = state.collection;
      search.value = state.q;
      var filtered = state.type !== 'all' || state.collection || state.q || state.stock;
      clearBtns.forEach(function (b) { b.hidden = !filtered; });
      var next = new URLSearchParams();
      if (state.type !== 'all') next.set('type', state.type);
      if (state.collection) next.set('collection', state.collection);
      if (state.q) next.set('q', state.q);
      var qs = next.toString();
      try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '')); } catch (e) { /* file:// in some browsers */ }
    }
    pills.forEach(function (p) { p.addEventListener('click', function () { state.type = p.getAttribute('data-type-pill'); apply(true); }); });
    collectionSel.addEventListener('change', function () { state.collection = collectionSel.value; apply(true); });
    sortSel.addEventListener('change', function () { state.sort = sortSel.value; apply(true); });
    search.addEventListener('input', function () { state.q = search.value; apply(); });
    stockBox.addEventListener('change', function () { state.stock = stockBox.checked; apply(true); });
    clearBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state = { type: 'all', collection: '', sort: state.sort, q: '', stock: false };
        stockBox.checked = false;
        apply(true);
      });
    });
    apply();
  }

  /* ----- cart page ----- */
  var cartRoot = document.querySelector('[data-cart-page]');
  function shippingFor(count) { return count === 0 ? 0 : (count <= 6 ? SHIP_SMALL : SHIP_LARGE); }
  function renderCart() {
    if (!cartRoot) return;
    var items = readCart();
    var list = cartRoot.querySelector('[data-cart-items]');
    var emptyBox = cartRoot.querySelector('[data-cart-empty]');
    var full = cartRoot.querySelector('[data-cart-full]');
    list.innerHTML = '';
    emptyBox.hidden = items.length !== 0;
    full.hidden = items.length === 0;
    var subtotal = 0;
    items.forEach(function (i) {
      subtotal += i.price * i.qty;
      var row = document.createElement('div');
      row.className = 'cart-item';
      row.setAttribute('data-id', i.id);
      var img = document.createElement('img');
      img.src = ROOT + i.img; img.alt = ''; img.width = 88; img.height = 88;
      var mid = document.createElement('div');
      var h = document.createElement('h2');
      var a = document.createElement('a');
      a.href = ROOT + i.url; a.textContent = i.name;
      h.appendChild(a);
      var meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = i.type + ' · ' + money(i.price) + ' each';
      var controls = document.createElement('div');
      controls.className = 'cart-controls';
      controls.innerHTML =
        '<div class="qty"><button type="button" data-cart-step="-1" aria-label="One fewer">−</button>' +
        '<input type="number" min="1" max="99" inputmode="numeric" aria-label="Quantity" data-cart-qty>' +
        '<button type="button" data-cart-step="1" aria-label="One more">+</button></div>' +
        '<button type="button" class="link-btn" data-cart-remove>Remove</button>';
      controls.querySelector('input').value = i.qty;
      controls.querySelector('input').setAttribute('aria-label', 'Quantity of ' + i.name);
      controls.querySelector('[data-cart-remove]').setAttribute('aria-label', 'Remove ' + i.name);
      mid.appendChild(h); mid.appendChild(meta); mid.appendChild(controls);
      var total = document.createElement('div');
      total.className = 'line-total';
      setNum(total, money(i.price * i.qty), 'line-' + i.id);
      row.appendChild(img); row.appendChild(mid); row.appendChild(total);
      list.appendChild(row);
    });
    var count = cartCount(items);
    var ship = shippingFor(count);
    setNum(cartRoot.querySelector('[data-subtotal]'), money(subtotal));
    setNum(cartRoot.querySelector('[data-shipping]'), money(ship));
    cartRoot.querySelector('[data-shipping-rule]').textContent = count <= 6
      ? 'Flat rate for up to six products'
      : 'Flat rate for more than six products';
    setNum(cartRoot.querySelector('[data-total]'), money(subtotal + ship));
    setNum(cartRoot.querySelector('[data-item-count]'), count + (count === 1 ? ' item' : ' items'));
  }
  if (cartRoot) {
    cartRoot.addEventListener('click', function (e) {
      var row = e.target.closest('.cart-item');
      if (!row) return;
      var items = readCart();
      var item = items.filter(function (i) { return i.id === row.getAttribute('data-id'); })[0];
      if (!item) return;
      var step = e.target.closest('[data-cart-step]');
      if (step) {
        item.qty = Math.min(99, Math.max(1, item.qty + parseInt(step.getAttribute('data-cart-step'), 10)));
      } else if (e.target.closest('[data-cart-remove]')) {
        items = items.filter(function (i) { return i !== item; });
      } else { return; }
      writeCart(items);
      renderCart();
    });
    cartRoot.addEventListener('change', function (e) {
      if (!e.target.matches('[data-cart-qty]')) return;
      var row = e.target.closest('.cart-item');
      var items = readCart();
      var item = items.filter(function (i) { return i.id === row.getAttribute('data-id'); })[0];
      if (!item) return;
      item.qty = Math.min(99, Math.max(1, parseInt(e.target.value, 10) || 1));
      writeCart(items);
      renderCart();
    });
    var dlg = document.querySelector('[data-checkout-dialog]');
    cartRoot.querySelector('[data-checkout]').addEventListener('click', function () {
      if (dlg && dlg.showModal) dlg.showModal();
    });
    var empty = cartRoot.querySelector('[data-empty-cart]');
    if (empty) empty.addEventListener('click', function () { writeCart([]); renderCart(); });
    renderCart();
  }

  /* ----- demo forms: nothing is sent ----- */
  document.querySelectorAll('form[data-demo-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = form.querySelector('[data-form-msg]');
      var btn = form.querySelector('button[type="submit"]');
      var email = form.querySelector('input[type="email"]');
      function done() { if (msg) { msg.hidden = false; msg.focus(); } }
      if (!M) { done(); return; }
      if (email && (!email.value.trim() || !email.checkValidity())) { M.refuse(email, 'Enter an email address, like you@example.com.'); return; }
      M.ring(btn, done);
    });
  });

  paintCount();
})();
