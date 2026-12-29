/* Babe's Wild Bees concept mockup: motion.
   Every effect answers something the shopper did; nothing moves on its own.
   Loaded before site.js, which works the same without this file.
   People who ask their device for less motion get the end state at once. */
(function () {
  'use strict';
  var SVG = 'http://www.w3.org/2000/svg';
  var quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
  function calm() { return quiet.matches || !Element.prototype.animate; }
  function make(tag, cls) { var el = document.createElement(tag); if (cls) el.className = cls; return el; }
  function svg(cls, box, body) {
    var el = document.createElementNS(SVG, 'svg');
    el.setAttribute('viewBox', box); el.setAttribute('class', cls); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = body;
    return el;
  }

  /* ----- odometer: only the digits that change roll, and they blur as they move ----- */
  var PARTS = /^(\D*)([\d.,]+)(.*)$/;
  var lines = {}; // last value of numbers whose element is rebuilt, by key
  function roll(el, text, key) {
    var old = key ? lines[key] : el.getAttribute('data-num');
    if (key) lines[key] = text;
    el.setAttribute('data-num', text);
    clearTimeout(el._roll);
    el.textContent = text;
    var a = old && old.match(PARTS), b = text.match(PARTS);
    if (!a || !b || old === text || calm()) return;
    var up = parseFloat(b[2]) >= parseFloat(a[2]);
    var box = make('span', 'roll');
    box.appendChild(document.createTextNode(b[1]));
    var shift = a[2].length - b[2].length;
    var turn = b[2].split('').filter(function (ch, i) { return a[2][i + shift] !== ch; }).length;
    b[2].split('').forEach(function (ch, i) {
      var was = a[2][i + shift] || '';
      if (was === ch) { box.appendChild(document.createTextNode(ch)); return; }
      var cell = make('span', 'roll-cell ' + (up ? 'is-up' : 'is-down'));
      cell.setAttribute('data-was', was); // drawn by CSS, so the text stays the true number
      cell.style.setProperty('--d', (turn -= 1) * 55 + 'ms');
      var now = make('span', 'roll-now');
      now.textContent = ch;
      cell.appendChild(now);
      box.appendChild(cell);
    });
    box.appendChild(document.createTextNode(b[3]));
    el.textContent = '';
    el.appendChild(box);
    el._roll = setTimeout(function () { el.textContent = el.getAttribute('data-num'); }, 750);
  }

  /* ----- arc path: the photo flies to the cart, which squashes as it lands ----- */
  function photoFor(btn) {
    var card = btn.closest('.card');
    return card ? card.querySelector('.card-media img') : document.querySelector('[data-gallery-main]');
  }
  function squash(el) {
    if (calm() || !el) return;
    el.animate([
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.16, 0.8)', offset: 0.22 },
      { transform: 'scale(0.92, 1.12)', offset: 0.5 },
      { transform: 'scale(1.04, 0.97)', offset: 0.76 },
      { transform: 'scale(1, 1)' }
    ], { duration: 420, easing: 'ease-out' });
  }
  function fly(btn, land) {
    var cart = document.querySelector('.cart-link');
    var photo = photoFor(btn);
    var done = false;
    function finish() { if (done) return; done = true; if (thing) thing.remove(); squash(cart); land(); }
    var thing = null;
    if (calm() || !cart) { land(); return; }
    var from = photo && photo.getBoundingClientRect();
    // A photo that is scrolled out of view, or missing, starts from the button instead.
    if (!from || from.bottom < 60 || from.top > window.innerHeight) from = btn.getBoundingClientRect();
    var to = (cart.querySelector('svg') || cart).getBoundingClientRect();
    var size = Math.max(56, Math.min(from.width, from.height, 150));
    var x0 = from.left + from.width / 2, y0 = from.top + from.height / 2;
    var x1 = to.left + to.width / 2, y1 = to.top + to.height / 2;
    var dx = x1 - x0;
    var cx = Math.abs(dx) < 120 ? x0 - 130 : x0 + dx * 0.2; // bend sideways when the cart is straight above
    var cy = Math.max(26, Math.min(y0, y1) - 70); // stay on the screen when the header is at its top
    thing = photo ? make('img', 'fly') : make('span', 'fly fly-plain');
    if (photo) { thing.src = photo.currentSrc || photo.src; thing.alt = ''; }
    thing.setAttribute('aria-hidden', 'true');
    thing.style.width = thing.style.height = size + 'px';
    document.body.appendChild(thing);
    var end = 20 / size, frames = [], n = 30;
    for (var i = 0; i <= n; i += 1) {
      var p = i / n;
      var t = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      var y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      var s = 1 + (end - 1) * Math.pow(t, 0.85);
      frames.push({
        transform: 'translate(' + (x - size / 2).toFixed(1) + 'px,' + (y - size / 2).toFixed(1) + 'px) rotate(' + (t * 16).toFixed(1) + 'deg) scale(' + s.toFixed(3) + ')',
        opacity: p > 0.93 ? 0.4 : 1
      });
    }
    var far = Math.sqrt(dx * dx + (y1 - y0) * (y1 - y0));
    var ms = Math.max(480, Math.min(760, 380 + far * 0.4));
    thing.animate(frames, { duration: ms, fill: 'forwards' }).onfinish = finish;
    setTimeout(finish, ms + 200); // lands even if the tab was in the background
  }

  /* ----- text morph: shared letters slide over, the new ones fade in ----- */
  function pairs(a, b) { // longest run of letters the two labels share, in order
    var m = [], i, j;
    for (i = a.length; i >= 0; i -= 1) {
      m[i] = [];
      for (j = b.length; j >= 0; j -= 1) {
        m[i][j] = i === a.length || j === b.length ? 0 : (a[i] === b[j] ? 1 + m[i + 1][j + 1] : Math.max(m[i + 1][j], m[i][j + 1]));
      }
    }
    var out = {};
    for (i = 0, j = 0; i < a.length && j < b.length;) {
      if (a[i] === b[j]) { out[j] = i; i += 1; j += 1; } else if (m[i + 1][j] >= m[i][j + 1]) { i += 1; } else { j += 1; }
    }
    return out;
  }
  function spell(el, text, tick) {
    el.textContent = '';
    var word = make('span', 'morph');
    var spans = text.split('').map(function (ch) { var s = make('span'); s.textContent = ch; word.appendChild(s); return s; });
    el.appendChild(word);
    if (tick) el.appendChild(svg('tick', '0 0 24 24', '<path d="M5 12.5l4.5 4.5L19 7.500" pathLength="1"/>'));
    return spans;
  }
  function morph(el, to, tick) {
    var from = el.textContent.trim();
    if (from === to) return;
    function settle() {
      el.textContent = to;
      if (tick) { var t = svg('tick is-drawn', '0 0 24 24', '<path d="M5 12.5l4.5 4.5L19 7.500" pathLength="1"/>'); el.appendChild(t); }
    }
    if (calm()) { settle(); return; }
    var old = spell(el, from).map(function (s) { return s.getBoundingClientRect(); });
    var now = spell(el, to, tick);
    var home = el.getBoundingClientRect();
    var match = pairs(from.split(''), to.split(''));
    var kept = {};
    var ease = 'cubic-bezier(0.3, 0.9, 0.3, 1)';
    now.forEach(function (s, j) {
      if (j in match) {
        kept[match[j]] = true;
        var dx = old[match[j]].left - s.getBoundingClientRect().left;
        s.animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], { duration: 320, easing: ease });
      } else {
        s.animate([{ opacity: 0, filter: 'blur(5px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 260, delay: 110, fill: 'backwards', easing: 'ease-out' });
      }
    });
    var css = getComputedStyle(el);
    old.forEach(function (r, i) {
      if (kept[i]) return;
      var g = make('span', 'morph-ghost');
      g.setAttribute('aria-hidden', 'true');
      g.setAttribute('data-ch', from[i]);
      g.style.left = r.left - home.left - parseFloat(css.borderLeftWidth) + 'px';
      g.style.top = r.top - home.top - parseFloat(css.borderTopWidth) + 'px';
      el.appendChild(g);
      g.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(5px)' }], { duration: 180, fill: 'forwards' });
    });
    clearTimeout(el._morph);
    el._morph = setTimeout(settle, 460);
  }
  function added(btn) { // "Add to cart" → "Added ✓" → back
    if (!btn._label) { btn._label = btn.textContent.trim(); btn.style.minWidth = btn.offsetWidth + 'px'; }
    clearTimeout(btn._back);
    morph(btn, 'Added', true);
    btn._back = setTimeout(function () { morph(btn, btn._label); }, 1700);
  }

  /* ----- stagger: products come in one after another when a filter is tapped ----- */
  function stagger(items) {
    if (calm()) return;
    items.slice(0, 12).forEach(function (el, i) {
      el.animate([
        { opacity: 0, transform: 'translateY(16px) scale(0.97)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 340, delay: i * 38, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
    });
  }

  /* ----- ring to check: the loading ring closes, fills and draws its own check ----- */
  function ring(btn, done) {
    if (calm() || !btn) { done(); return; }
    if (btn.getAttribute('aria-busy') === 'true') return;
    btn.setAttribute('aria-busy', 'true');
    var art = svg('ring', '0 0 32 32',
      '<circle class="ring-track" cx="16" cy="16" r="12"/><circle class="ring-arc" cx="16" cy="16" r="12" pathLength="1"/>' +
      '<circle class="ring-fill" cx="16" cy="16" r="13.500"/><path class="ring-check" d="M10.500 16.500l4 4 7.500-8.500" pathLength="1"/>');
    btn.classList.add('is-ringing');
    btn.appendChild(art);
    setTimeout(function () { art.classList.add('is-closed'); }, 900); // stands in for the real send
    setTimeout(function () { btn.removeAttribute('aria-busy'); done(); }, 1650);
    setTimeout(function () { btn.classList.remove('is-ringing'); art.remove(); }, 3200);
  }

  /* ----- squash and stretch switch: plays only once somebody has touched it ----- */
  document.addEventListener('change', function (e) {
    if (e.target.matches('.check input')) e.target.classList.add('is-touched');
  });

  /* ----- shake: a field that needs fixing says no, in red and in words too ----- */
  function refuse(field, text) {
    var id = field.id + '-msg';
    var note = document.getElementById(id);
    if (!note) {
      note = make('p', 'field-msg');
      note.id = id;
      note.setAttribute('role', 'alert');
      field.insertAdjacentElement('afterend', note);
      field.setAttribute('aria-describedby', id);
      field.addEventListener('input', function () { field.removeAttribute('aria-invalid'); note.textContent = ''; });
    }
    note.textContent = text;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
    if (calm()) return;
    field.animate([0, -10, 10, -6, 6, -3, 0].map(function (x) { return { transform: 'translateX(' + x + 'px)' }; }), { duration: 360, easing: 'ease-out' });
  }

  /* ----- questions open and close smoothly. CSS alone (interpolate-size) would still snap on iPhones ----- */
  document.querySelectorAll('details.faq').forEach(function (d) {
    var body = d.querySelector('.answer'), run = null, goal = d.open;
    d.querySelector('summary').addEventListener('click', function (e) {
      if (calm()) return;
      e.preventDefault();
      goal = run ? !goal : !d.open;
      var from = d.open ? body.offsetHeight : 0; // mid-way too, so a second tap turns it round
      if (run) run.cancel();
      d.open = true;
      d.classList.toggle('is-closing', !goal);
      var pad = getComputedStyle(body).paddingBottom, full = body.offsetHeight;
      body.style.overflow = 'hidden';
      run = body.animate([
        { height: from + 'px', paddingBottom: from ? pad : '0px', opacity: from ? 1 : 0 },
        { height: (goal ? full : 0) + 'px', paddingBottom: goal ? pad : '0px', opacity: goal ? 1 : 0 }
      ], { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
      run.onfinish = function () { d.open = goal; d.classList.remove('is-closing'); body.style.overflow = ''; run = null; };
    });
  });

  /* ----- product photos: a strip to swipe. The browser's own scrolling keeps the finger's
     speed and rubber-bands at the ends; a small photo slides it the right way. ----- */
  function gallery(first) {
    var strip = first.parentNode;
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('[data-thumb]'));
    if (thumbs.length < 2) return false;
    var at = 0, aim = null, slides = thumbs.map(function (t, i) {
      var img = first;
      if (i) {
        img = make('img');
        img.loading = 'lazy'; img.decoding = 'async';
        img.src = t.getAttribute('data-thumb'); img.alt = t.getAttribute('data-alt');
        strip.appendChild(img);
      }
      img.style.backgroundImage = 'url("' + t.querySelector('img').src + '")'; // the small one shows until the large one is in
      return img;
    });
    strip.classList.add('strip');
    strip.tabIndex = -1; // keyboards use the small photos
    function mark(i) {
      if (i === at || !slides[i]) return;
      at = i;
      slides.forEach(function (s, n) { s.toggleAttribute('data-gallery-main', n === i); });
      thumbs.forEach(function (t, n) { t.setAttribute('aria-current', n === i ? 'true' : 'false'); });
    }
    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        mark(i);
        clearTimeout(aim);
        aim = setTimeout(function () { aim = null; }, 700);
        strip.scrollTo({ left: i * strip.clientWidth, behavior: calm() ? 'instant' : 'smooth' });
      });
    });
    strip.addEventListener('pointerdown', function () { clearTimeout(aim); aim = null; });
    strip.addEventListener('scroll', function () { if (!aim) mark(Math.round(strip.scrollLeft / strip.clientWidth)); }, { passive: true });
    return true;
  }

  document.addEventListener('touchstart', function () {}, { passive: true }); // iPhones show :active only with a listener
  document.documentElement.classList.add('has-motion');
  window.BWBMotion = { roll: roll, fly: fly, added: added, stagger: stagger, ring: ring, refuse: refuse, gallery: gallery };
})();
