/* =========================================================
   VETTORI | catalogo.js  (no necesitas editar este archivo)
   Arma las tarjetas, los botones de categoría y el buscador
   con los datos de js/catalogo-datos.js
   ========================================================= */
(function () {
  'use strict';
  var WA = '573184410769';                       // WhatsApp de la tienda
  var D = window.VETTORI_CATALOGO;
  if (!D) { console.warn('Falta js/catalogo-datos.js'); return; }
  var CATS = D.CATS, PULSERAS = D.PULSERAS, CADENAS = D.CADENAS;

  /* ---------- Unifica todo en una sola lista ---------- */
  var items = [];
  PULSERAS.forEach(function (p) {
    items.push({ c: p[0], n: p[1], d: p[2], s: '', ref: '', img: 'images/galeria/diseno-' + (p[3] < 10 ? '0' : '') + p[3] + '.jpg' });
  });
  CADENAS.forEach(function (v, i) {
    var k = i + 1, num = (k < 10 ? '0' : '') + k;
    items.push({ c: 'cadenas', n: v[0], d: v[1], s: v[2], ref: 'VT-' + num, img: 'images/cadenas/vt-' + num + '.jpg' });
  });

  function esc(t) { return String(t).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
  function wa(it) {
    var msg = 'Hola Vettori, me interesa: ' + it.n + (it.ref ? ' (' + it.ref + ')' : '') + (it.d && !it.ref ? ' - ' + it.d : '');
    return 'https://api.whatsapp.com/send?phone=' + WA + '&text=' + encodeURIComponent(msg);
  }

  var box = document.getElementById('cat-grid'), tabsBox = document.getElementById('cat-tabs');
  var q = document.getElementById('cat-q'), empty = document.getElementById('cat-empty');
  if (!box || !tabsBox) return;
  var current = 'all';

  /* ---------- Tarjetas ---------- */
  box.innerHTML = items.map(function (it) {
    return '<article class="pcard" data-cat="' + it.c + '" data-q="' + esc((it.n + ' ' + it.d + ' ' + it.ref + ' ' + it.s).toLowerCase()) + '">' +
      '<div class="media" data-ph="' + esc(it.n) + '"><div class="slider"><img src="' + it.img + '" alt="' + esc(it.n + (it.ref ? ' ' + it.ref : '')) + '" loading="lazy" decoding="async"></div></div>' +
      '<div class="pbody"><h3>' + esc(it.n) + '</h3>' +
      (it.ref ? '<p class="pref">' + it.ref + '</p>' : '') +
      (it.d ? '<p class="psub">' + esc(it.d) + '</p>' : '') +
      (it.s ? '<p class="pspec">' + esc(it.s) + '</p>' : '') +
      '<a class="btn btn-line btn-block" target="_blank" rel="noopener" href="' + wa(it) + '">Consultar por WhatsApp</a></div></article>';
  }).join('');
  var cards = box.querySelectorAll('.pcard');

  /* ---------- Botones de categoría ---------- */
  function count(c) { return items.filter(function (i) { return c === 'all' || i.c === c; }).length; }
  tabsBox.innerHTML = [['all', 'Todo']].concat(CATS).map(function (c) {
    return '<button type="button" class="ctab" data-f="' + c[0] + '" aria-selected="' + (c[0] === 'all') + '">' + c[1] + ' (' + count(c[0]) + ')</button>';
  }).join('');

  function apply() {
    var t = (q && q.value || '').trim().toLowerCase(), shown = 0;
    tabsBox.querySelectorAll('.ctab').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.f === current ? 'true' : 'false'); });
    cards.forEach(function (c) {
      var ok = (current === 'all' || c.dataset.cat === current) && (!t || c.dataset.q.indexOf(t) !== -1);
      c.hidden = !ok; if (ok) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  }
  tabsBox.addEventListener('click', function (e) {
    var b = e.target.closest('.ctab'); if (!b) return;
    current = b.dataset.f; apply();
  });
  if (q) q.addEventListener('input', apply);
  /* Enlaces externos (por ejemplo "Ver más diseños") */
  document.querySelectorAll('[data-cat-go]').forEach(function (a) {
    a.addEventListener('click', function () { current = a.dataset.catGo; if (q) q.value = ''; apply(); });
  });
  apply();
})();