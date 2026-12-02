/* =========================================================
   VETTORI | simulador.js
   "Personaliza tu pulsera": UN solo simulador.
   El material (oro laminado u oro 18K) se pregunta en el mensaje de WhatsApp.

   LÍMITES MÁXIMOS:  balín #5 = 30  ·  balín #4 = 40  ·  balín #3 = 60
   ========================================================= */
(function () {
  'use strict';

  var WA = '573184410769';                       // WhatsApp de la tienda
  var LIMITS = { 5: 30, 4: 40, 3: 60 };          // <<< máximos por calibre
  var NEO_MAX = 20;                              // máximo de neoprenos (editable)
  var SIZE = { 5: 0.062, 4: 0.05, 3: 0.04 };     // diámetro relativo de cada balín
  var NEO_D = 0.068;                             // el neopreno es un poco más grande
  var IMG = 'images/simulador/';                 // balin.svg y neopreno.svg
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wa(text) { return 'https://api.whatsapp.com/send?phone=' + WA + '&text=' + encodeURIComponent(text); }

  var root = document.querySelector('.sim');
  if (!root) return;

  var st = { 5: 10, 4: 0, 3: 0, neo: 0 };       // cantidades iniciales
  var pieces = [], angle = 0, dragging = false, lastX = 0;

  root.innerHTML =
    '<div class="sim-head"><h2>Personaliza tu pulsera</h2>' +
    '<p>Elige tus balines y neoprenos y mira cómo queda. Al pedirla por WhatsApp te preguntamos si la prefieres en oro laminado o en oro 18K.</p></div>' +
    '<div class="stage" aria-label="Vista previa de la pulsera"><div class="shadow"></div><div class="hint">Arrastra para girar la pulsera</div></div>' +
    '<div class="controls"></div>';
  var stage = root.querySelector('.stage'), ctl = root.querySelector('.controls');

  /* ---------- Filas de cantidad: botones − / + y número editable ---------- */
  function row(key, title, sub, max) {
    var r = document.createElement('div'); r.className = 'row';
    r.innerHTML = '<div><b>' + title + '</b><small>' + sub + '</small></div>' +
      '<div class="step"><button type="button" aria-label="Quitar">&minus;</button>' +
      '<input type="text" inputmode="numeric" maxlength="2" value="0" aria-label="Cantidad de ' + title + '">' +
      '<button type="button" aria-label="Agregar">+</button></div>';
    var bs = r.querySelectorAll('button'), inp = r.querySelector('input');
    function set(v) { st[key] = Math.max(0, Math.min(max, v)); draw(); }
    bs[0].onclick = function () { set(st[key] - 1); };
    bs[1].onclick = function () { set(st[key] + 1); };
    inp.addEventListener('focus', function () { inp.select(); });
    inp.addEventListener('input', function () {                  // escribe un número directo; nunca pasa del máximo
      var d = inp.value.replace(/\D/g, ''); if (d !== inp.value) inp.value = d;
      set(d === '' ? 0 : parseInt(d, 10));
    });
    inp.addEventListener('blur', function () { inp.value = st[key]; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.blur(); });
    r._sync = function () {
      if (document.activeElement !== inp || (inp.value !== '' && +inp.value !== st[key])) inp.value = st[key];
      bs[0].disabled = st[key] <= 0; bs[1].disabled = st[key] >= max;
    };
    ctl.appendChild(r); return r;
  }
  var rows = [
    row(5, 'Balín #5', 'Máximo ' + LIMITS[5], LIMITS[5]),
    row(4, 'Balín #4', 'Máximo ' + LIMITS[4], LIMITS[4]),
    row(3, 'Balín #3', 'Máximo ' + LIMITS[3], LIMITS[3]),
    row('neo', 'Neoprenos', 'Máximo ' + NEO_MAX, NEO_MAX)
  ];
  var none = document.createElement('button'); none.type = 'button'; none.className = 'sim-none'; none.textContent = 'Sin neoprenos';
  none.onclick = function () { st.neo = 0; draw(); }; ctl.appendChild(none);
  var total = document.createElement('p'); total.className = 'sim-total'; ctl.appendChild(total);

  /* ---------- Pedido por WhatsApp ---------- */
  var cta = document.createElement('div'); cta.className = 'sim-cta';
  cta.innerHTML = '<a class="btn btn-solid order" target="_blank" rel="noopener">Pedir esta pulsera por WhatsApp</a>' +
    '<div class="sim-special"><p>¿Buscas algo en especial? Escríbenos</p>' +
    '<a class="btn btn-line" target="_blank" rel="noopener" href="' + wa('Hola Vettori, busco una pulsera especial. ¿La puedo pedir en oro laminado o en oro 18K?') + '">Pedido especial</a></div>';
  ctl.appendChild(cta);

  /* ---------- Piezas (imagen; si falta el archivo se dibuja con CSS) ---------- */
  function piece(cls, kind, w, h) {
    var p = document.createElement('div'); p.className = 'piece ' + cls; p._w = w; p._h = h;
    if (kind) {
      var im = new Image(); im.alt = '';
      im.onerror = function () { p.classList.add('fb'); im.remove(); };
      im.src = IMG + (kind === 'neopreno' ? 'neopreno' : 'balin') + '.svg'; p.appendChild(im);
    }
    p.style.width = w + 'px'; p.style.height = h + 'px'; stage.appendChild(p);
    return p;
  }

  function draw() {                                              // reconstruye cordón + piezas
    pieces.forEach(function (p) { p.remove(); }); pieces = [];
    if (stage._cord) stage._cord.remove();
    var W = stage.clientWidth || 400, seq = [];
    [5, 4, 3].forEach(function (c) { for (var i = 0; i < st[c]; i++) seq.push({ k: 'balin', c: c }); });
    var L = seq.length, n = L ? Math.min(st.neo, L) : 0, out = [];
    seq.forEach(function (s, i) {                                // neoprenos repartidos de forma pareja
      if (n && Math.floor(i * n / L) !== Math.floor((i - 1) * n / L)) out.push({ k: 'neopreno', neo: true });
      out.push(s);
    });
    var R = W * 0.34, ry = R * 0.42, per = 2 * Math.PI * Math.sqrt((R * R + ry * ry) / 2), Re = per / (2 * Math.PI), sum = 0;
    out.forEach(function (o) { o.d = (o.neo ? NEO_D : SIZE[o.c]) * W; sum += o.d; });
    var k = out.length ? Math.min(1, 0.8 * per / sum) : 1;       // deja espacio para el nudo
    var cord = document.createElement('div'); cord.className = 'cord'; stage.appendChild(cord); stage._cord = cord;
    var cum = 0, span = sum * k;
    out.forEach(function (o) {
      var w = o.d * k, p = piece(o.neo ? 'neo' : '', o.k, w, w);
      p._t = (cum + w / 2 - span / 2) / Re; cum += w; pieces.push(p);
    });
    for (var j = -1; j <= 1; j++) {                              // nudo ajustable atrás
      var kn = piece('knot', '', W * 0.04, W * 0.05); kn._t = Math.PI + j * 0.1; kn._back = true; pieces.push(kn);
    }
    stage._R = R; stage._ry = ry; place();
    rows.forEach(function (r) { r._sync(); });
    none.setAttribute('aria-pressed', n === 0 ? 'true' : 'false');
    total.textContent = 'Total: ' + L + ' balines' + (n ? ' y ' + n + ' neoprenos' : ', sin neoprenos');
    cta.querySelector('.order').href = wa(
      'Hola Vettori, quiero personalizar una pulsera: balines #5: ' + st[5] + ', #4: ' + st[4] + ', #3: ' + st[3] +
      ', neoprenos: ' + (n || 'sin neoprenos') + '. ¿La puedo pedir en oro laminado o en oro 18K? Por favor indíquenme el precio de cada opción.');
  }

  function place(t) {                                            // 2.5D: elipse con profundidad (escala, opacidad y capa)
    var W = stage.clientWidth, cx = W / 2, cy = W * 0.5, R = stage._R, ry = stage._ry, c = stage._cord;
    if (!c || !R) return;
    var sway = reduce ? 0 : Math.sin((t || 0) / 1800) * 0.1, base = Math.PI / 2 + angle + sway;
    c.style.width = 2 * R + 'px'; c.style.height = 2 * ry + 'px'; c.style.left = cx - R + 'px'; c.style.top = cy - ry + 'px';
    pieces.forEach(function (p) {
      var a = base + p._t, s = Math.sin(a), sc = 1 + 0.16 * s;
      p.style.transform = 'translate(' + (cx + R * Math.cos(a) - p._w / 2) + 'px,' + (cy + ry * s - p._h / 2) + 'px) scale(' + sc + ')';
      p.style.zIndex = p._back ? 4 : Math.round(10 + s * 10); p.style.opacity = 0.8 + 0.2 * (s + 1) / 2;
    });
  }

  stage.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; });
  window.addEventListener('pointerup', function () { dragging = false; });
  window.addEventListener('pointermove', function (e) { if (dragging) { angle += (e.clientX - lastX) * 0.012; lastX = e.clientX; place(); } });
  (function loop(t) { if (!reduce) place(t); requestAnimationFrame(loop); })(0);
  window.addEventListener('resize', draw);
  draw();
})();