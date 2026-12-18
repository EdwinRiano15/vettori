/* =========================================================
   VETTORI | catalogo.js
   Arma las secciones separadas de:
   1. Oro Laminado (pulseras por categoría)
   2. Oro 18K (cadenas y pulsos VT-01 a VT-42)
   Con botón de lupa para ampliar imagen y paginación "Ver más"
   ========================================================= */
(function () {
  'use strict';
  var WA = '573184410769';
  var INITIAL_SHOW = 8;
  var STEP_SHOW = 12;

  var D = window.VETTORI_CATALOGO;
  if (!D) { console.warn('Falta js/catalogo-datos.js'); return; }

  var LAM_CATS = D.CATS.filter(function (c) { return c[0] !== 'cadenas'; });

  var lamItems = D.PULSERAS.map(function (p) {
    return {
      c: p[0], n: p[1], d: p[2], s: '', ref: '',
      img: 'images/galeria/diseno-' + (p[3] < 10 ? '0' : '') + p[3] + '.jpg'
    };
  });

  var oro18kItems = D.CADENAS.map(function (v, i) {
    var k = i + 1, num = (k < 10 ? '0' : '') + k;
    return {
      c: 'cadenas', n: v[0], d: v[1], s: v[2], ref: 'VT-' + num,
      img: 'images/cadenas/vt-' + num + '.jpg'
    };
  });

  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m];
    });
  }

  function wa(it) {
    var msg = 'Hola Vettori, me interesa: ' + it.n +
      (it.ref ? ' (' + it.ref + ')' : '') +
      (it.d && !it.ref ? ' - ' + it.d : '');
    return 'https://api.whatsapp.com/send?phone=' + WA + '&text=' + encodeURIComponent(msg);
  }

  var ZOOM_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
    '</svg>';

  function renderCards(items) {
    return items.map(function (it) {
      var label = it.n + (it.ref ? ' · ' + it.ref : '');
      return '<article class="pcard" data-cat="' + it.c + '" data-q="' + esc((it.n + ' ' + it.d + ' ' + it.ref + ' ' + it.s).toLowerCase()) + '">' +
        '<div class="media" data-ph="' + esc(it.n) + '">' +
          '<div class="slider"><img src="' + it.img + '" alt="' + esc(label) + '" loading="lazy" decoding="async"></div>' +
          '<button type="button" class="zoom-btn" aria-label="Ver ' + esc(label) + ' más grande">' + ZOOM_SVG + '</button>' +
        '</div>' +
        '<div class="pbody"><h3>' + esc(it.n) + '</h3>' +
        (it.ref ? '<p class="pref">' + esc(it.ref) + '</p>' : '') +
        (it.d ? '<p class="psub">' + esc(it.d) + '</p>' : '') +
        (it.s ? '<p class="pspec">' + esc(it.s) + '</p>' : '') +
        '<a class="btn btn-line btn-block" target="_blank" rel="noopener" href="' + wa(it) + '">Consultar por WhatsApp</a></div></article>';
    }).join('');
  }

  var qInput = document.getElementById('cat-q');
  var tabsBox = document.getElementById('cat-tabs');
  var boxLam = document.getElementById('cat-grid-lam');
  var box18k = document.getElementById('cat-grid-18k');
  var emptyLam = document.getElementById('cat-empty-lam');
  var empty18k = document.getElementById('cat-empty-18k');
  var moreLam = document.getElementById('cat-more-lam');
  var more18k = document.getElementById('cat-more-18k');
  var countLam = document.getElementById('cat-count-lam');
  var count18k = document.getElementById('cat-count-18k');

  if (!boxLam || !box18k || !tabsBox) return;

  boxLam.innerHTML = renderCards(lamItems);
  box18k.innerHTML = renderCards(oro18kItems);

  var cardsLam = Array.prototype.slice.call(boxLam.querySelectorAll('.pcard'));
  var cards18k = Array.prototype.slice.call(box18k.querySelectorAll('.pcard'));

  var currentCat = 'all';
  var limitLam = INITIAL_SHOW;
  var limit18k = INITIAL_SHOW;

  function countCat(c) {
    return lamItems.filter(function (i) { return c === 'all' || i.c === c; }).length;
  }

  tabsBox.innerHTML = [['all', 'Todos']].concat(LAM_CATS).map(function (c) {
    return '<button type="button" class="ctab" data-f="' + c[0] + '" aria-selected="' + (c[0] === 'all') + '">' +
      c[1] + ' (' + countCat(c[0]) + ')</button>';
  }).join('');

  function updateSection(cards, catFilter, query, limit, emptyEl, moreEl, countEl, labelWord) {
    var matching = [];
    cards.forEach(function (c) {
      var catOk = !catFilter || catFilter === 'all' || c.dataset.cat === catFilter;
      var qOk = !query || c.dataset.q.indexOf(query) !== -1;
      if (catOk && qOk) matching.push(c);
      else c.hidden = true;
    });

    var total = matching.length;
    var visible = Math.min(total, limit);
    for (var i = 0; i < total; i++) {
      matching[i].hidden = (i >= visible);
    }

    if (emptyEl) emptyEl.hidden = total > 0;
    if (countEl) {
      countEl.textContent = total === 0
        ? '0 resultados'
        : ('Mostrando ' + visible + ' de ' + total + ' ' + labelWord);
    }

    if (moreEl) {
      var rem = total - visible;
      var html = '';
      if (rem > 0) {
        html += '<button type="button" class="btn btn-line cat-more-btn" data-more="1">' +
          'Ver más (' + rem + ' disponibles)</button>';
      }
      if (visible > INITIAL_SHOW) {
        html += '<button type="button" class="btn btn-line cat-less-btn" data-less="1">Mostrar menos</button>';
      }
      moreEl.innerHTML = html;
      moreEl.hidden = !html;
    }
  }

  function apply() {
    var query = (qInput && qInput.value || '').trim().toLowerCase();
    tabsBox.querySelectorAll('.ctab').forEach(function (b) {
      b.setAttribute('aria-selected', b.dataset.f === currentCat ? 'true' : 'false');
    });
    updateSection(cardsLam, currentCat, query, limitLam, emptyLam, moreLam, countLam, 'diseños');
    updateSection(cards18k, null, query, limit18k, empty18k, more18k, count18k, 'piezas');
  }

  tabsBox.addEventListener('click', function (e) {
    var b = e.target.closest('.ctab');
    if (!b) return;
    currentCat = b.dataset.f;
    limitLam = INITIAL_SHOW;
    apply();
  });

  if (qInput) {
    qInput.addEventListener('input', function () {
      limitLam = INITIAL_SHOW;
      limit18k = INITIAL_SHOW;
      apply();
    });
  }

  if (moreLam) {
    moreLam.addEventListener('click', function (e) {
      if (e.target.closest('[data-more]')) { limitLam += STEP_SHOW; apply(); }
      else if (e.target.closest('[data-less]')) { limitLam = INITIAL_SHOW; apply(); }
    });
  }

  if (more18k) {
    more18k.addEventListener('click', function (e) {
      if (e.target.closest('[data-more]')) { limit18k += STEP_SHOW; apply(); }
      else if (e.target.closest('[data-less]')) { limit18k = INITIAL_SHOW; apply(); }
    });
  }

  document.querySelectorAll('[data-cat-go]').forEach(function (a) {
    a.addEventListener('click', function () {
      currentCat = a.dataset.catGo || 'all';
      if (qInput) qInput.value = '';
      limitLam = INITIAL_SHOW;
      limit18k = INITIAL_SHOW;
      apply();
    });
  });

  apply();
})();
