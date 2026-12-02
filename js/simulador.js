/* =========================================================
   VETTORI | simulador.js
   "Personaliza tu pulsera":
   - Calibres #3, #4, #5, #6, #7 y #8 (máximo 25 de cada tamaño)
   - Neoprenos negros mate intercalados simétricamente
   - Llenado simétrico desde el centro hacia lado izquierdo y derecho
   - Dos vistas realistas: "Vista pulsera" y "En muñeca"
   ========================================================= */
(function () {
  'use strict';

  var WA = '573184410769';
  var CALIBERS = [3, 4, 5, 6, 7, 8];
  var MAX_PER_SIZE = 25;
  var NEO_MAX = 25;
  var RAD_RATIO = { 3: 0.0175, 4: 0.0210, 5: 0.0248, 6: 0.0285, 7: 0.0322, 8: 0.0360 };
  var IMG = 'images/simulador/';

  function wa(text) {
    return 'https://api.whatsapp.com/send?phone=' + WA + '&text=' + encodeURIComponent(text);
  }

  var root = document.querySelector('.sim');
  if (!root) return;

  // Estado inicial equivalente al estilo clásico de referencia (10 balines #6 + 12 neoprenos intercalados)
  var st = { 3: 0, 4: 0, 5: 0, 6: 10, 7: 0, 8: 0, neo: 12 };
  var viewMode = location.search.indexOf('vista=muneca') !== -1 ? 'wrist' : 'bracelet'; // 'bracelet' | 'wrist'
  var material = 'laminado'; // 'laminado' | '18k'
  var dragOffset = 0;        // rotación/inclinación interactiva
  var dragging = false;
  var lastX = 0;

  // Construcción del DOM
  root.innerHTML =
    '<div class="sim-head">' +
      '<h2>Personaliza tu pulsera</h2>' +
      '<p>Elige tus balines diamantados (#3 al #8, máx. 25 de cada tamaño) y neoprenos intercalados. Se llenan simétricamente a lado y lado desde el centro.</p>' +
    '</div>' +
    '<div class="sim-stage-col">' +
      '<div class="sim-view-bar" role="tablist" aria-label="Modo de vista">' +
        '<button type="button" class="sim-vbtn" data-view="bracelet" aria-selected="true">Vista pulsera</button>' +
        '<button type="button" class="sim-vbtn" data-view="wrist" aria-selected="false">En muñeca</button>' +
      '</div>' +
      '<div class="stage" aria-label="Vista previa realista de la pulsera">' +
        '<canvas class="sim-canvas"></canvas>' +
        '<div class="hint">Arrastra para girar · Llenado simétrico izquierda / derecha</div>' +
      '</div>' +
      '<div class="sim-mat-bar" role="group" aria-label="Material de los balines">' +
        '<span>Material:</span>' +
        '<button type="button" class="sim-mbtn" data-mat="laminado" aria-pressed="true">Oro laminado</button>' +
        '<button type="button" class="sim-mbtn" data-mat="18k" aria-pressed="false">Oro 18K</button>' +
      '</div>' +
    '</div>' +
    '<div class="controls"></div>';

  var stage = root.querySelector('.stage');
  var canvas = root.querySelector('.sim-canvas');
  var ctx = canvas.getContext('2d');
  var hintEl = root.querySelector('.hint');
  var ctl = root.querySelector('.controls');
  var viewBtns = root.querySelectorAll('.sim-vbtn');
  var matBtns = root.querySelectorAll('.sim-mbtn');

  // Carga de texturas reales (balín diamantado, neopreno mate, foto de muñeca)
  var assets = { gold: null, neo: null, neoDark: null, wrist: null };
  function loadImg(name, cb) {
    var im = new Image();
    im.onload = function () { cb(im); };
    im.src = IMG + name;
  }
  loadImg('balin-diamantado.png', function (im) { assets.gold = im; render(); });
  loadImg('neopreno-real.png', function (im) {
    assets.neo = im;
    // Oscurecemos suavemente el neopreno en un canvas auxiliar para igualar el negro mate profundo
    var c = document.createElement('canvas');
    c.width = im.width; c.height = im.height;
    var g = c.getContext('2d');
    g.filter = 'brightness(0.62) contrast(1.22)';
    g.drawImage(im, 0, 0);
    assets.neoDark = c;
    render();
  });
  loadImg('muneca.jpg', function (im) { assets.wrist = im; render(); });

  // Controles compactos de calibres #3..#8
  var calGrid = document.createElement('div');
  calGrid.className = 'sim-cal-grid';
  ctl.appendChild(calGrid);

  var rows = [];
  function makeRow(parent, key, title, sub, max, compact) {
    var r = document.createElement('div');
    r.className = compact ? 'row row-compact' : 'row';
    r.innerHTML =
      '<div><b>' + title + '</b><small>' + sub + '</small></div>' +
      '<div class="step">' +
        '<button type="button" aria-label="Quitar ' + title + '">&minus;</button>' +
        '<input type="text" inputmode="numeric" maxlength="2" value="0" aria-label="Cantidad de ' + title + '">' +
        '<button type="button" aria-label="Agregar ' + title + '">+</button>' +
      '</div>';
    var bs = r.querySelectorAll('button');
    var inp = r.querySelector('input');
    function set(v) {
      st[key] = Math.max(0, Math.min(max, v));
      updateUI();
      render();
    }
    bs[0].onclick = function () { set(st[key] - 1); };
    bs[1].onclick = function () { set(st[key] + 1); };
    inp.addEventListener('focus', function () { inp.select(); });
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, '');
      if (d !== inp.value) inp.value = d;
      set(d === '' ? 0 : parseInt(d, 10));
    });
    inp.addEventListener('blur', function () { inp.value = st[key]; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.blur(); });
    r._sync = function () {
      if (document.activeElement !== inp || (inp.value !== '' && +inp.value !== st[key])) {
        inp.value = st[key];
      }
      bs[0].disabled = st[key] <= 0;
      bs[1].disabled = st[key] >= max;
      r.classList.toggle('active', st[key] > 0);
    };
    parent.appendChild(r);
    rows.push(r);
    return r;
  }

  CALIBERS.forEach(function (cal) {
    makeRow(calGrid, cal, 'Balín #' + cal, cal + ' mm · Máx. ' + MAX_PER_SIZE, MAX_PER_SIZE, true);
  });
  makeRow(ctl, 'neo', 'Neoprenos negros mate', 'Intercalados simétricamente · Máx. ' + NEO_MAX, NEO_MAX, false);

  // Acciones rápidas
  var actions = document.createElement('div');
  actions.className = 'sim-actions';
  actions.innerHTML =
    '<button type="button" class="sim-chip" data-act="classic">Estilo clásico (10 + 12)</button>' +
    '<button type="button" class="sim-chip" data-act="noneo">Sin neoprenos</button>' +
    '<button type="button" class="sim-chip" data-act="clear">Reiniciar</button>';
  ctl.appendChild(actions);

  var noneBtn = actions.querySelector('[data-act="noneo"]');
  actions.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.dataset.act;
    if (act === 'classic') {
      st = { 3: 0, 4: 0, 5: 0, 6: 10, 7: 0, 8: 0, neo: 12 };
    } else if (act === 'noneo') {
      st.neo = 0;
    } else if (act === 'clear') {
      st = { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, neo: 0 };
    }
    dragOffset = 0;
    updateUI();
    render();
  });

  var totalEl = document.createElement('p');
  totalEl.className = 'sim-total';
  ctl.appendChild(totalEl);

  var cta = document.createElement('div');
  cta.className = 'sim-cta';
  cta.innerHTML =
    '<a class="btn btn-solid order" target="_blank" rel="noopener">Pedir esta pulsera por WhatsApp</a>' +
    '<div class="sim-special"><p>¿Buscas otro color de hilo o un dije especial?</p>' +
    '<a class="btn btn-line" target="_blank" rel="noopener" href="' +
    wa('Hola Vettori, busco una pulsera especial personalizada. ¿Me asesoran?') +
    '">Pedido especial</a></div>';
  ctl.appendChild(cta);

  viewBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      viewMode = b.dataset.view;
      dragOffset = 0;
      viewBtns.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      hintEl.textContent = viewMode === 'wrist'
        ? 'Vista realista en muñeca · Arrastra para rotar la pulsera'
        : 'Arrastra para inclinar · Llenado simétrico izquierda / derecha';
      render();
    });
  });

  matBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      material = b.dataset.mat;
      matBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      updateUI();
      render();
    });
  });

  /* ---------- Secuencia simétrica e intercalada ----------
     1. Toma todos los balines de mayor a menor calibre y los distribuye
        simétricamente desde el centro hacia ambos lados (izquierda y derecha).
     2. Intercala los neoprenos de forma pareja y simétrica entre los balines
        partiendo del centro hacia afuera (como en la pulsera clásica). */
  function buildSequence() {
    var golds = [];
    for (var i = CALIBERS.length - 1; i >= 0; i--) {
      var cal = CALIBERS[i];
      for (var k = 0; k < st[cal]; k++) {
        golds.push({ kind: 'gold', cal: cal });
      }
    }
    var G = golds.length;
    var N = st.neo;
    if (G === 0) {
      var onlyNeo = [];
      for (var n = 0; n < N; n++) onlyNeo.push({ kind: 'neo', cal: 6 });
      return onlyNeo;
    }

    // Referencia de tamaño para los neoprenos (armoniza con el promedio de balines)
    var sumCal = 0;
    for (var g = 0; g < G; g++) sumCal += golds[g].cal;
    var avgCal = Math.max(4.5, Math.min(7.2, sumCal / G));

    var isOddG = (G % 2 === 1);
    var centerItems = [];
    var idx = 0;
    if (isOddG) {
      centerItems.push(golds[0]);
      idx = 1;
    }

    // Construimos las dos mitades (de adentro hacia afuera)
    var halfRight = [];
    var halfLeft = [];
    while (idx < G) {
      halfRight.push(golds[idx++]);
      if (idx < G) halfLeft.push(golds[idx++]);
    }

    var remN = N;
    if (!isOddG && (remN % 2 === 1)) {
      centerItems.push({ kind: 'neo', cal: avgCal });
      remN--;
    }

    var rightN = Math.ceil(remN / 2);
    var leftN = Math.floor(remN / 2);

    function interleaveHalf(halfG, neoCount, oddCenter) {
      var H = halfG.length;
      if (H === 0) {
        var extra = [];
        for (var m = 0; m < neoCount; m++) extra.push({ kind: 'neo', cal: avgCal });
        return extra;
      }
      // H huecos: si hay centro impar, los huecos van antes de cada balín (0..H-1);
      // si hay centro par, van después de cada balín (0..H-1) para dejar los 2 centrales juntos.
      var slots = new Array(H);
      for (var s = 0; s < H; s++) slots[s] = 0;
      var rem = neoCount;
      // Primera pasada: 1 neopreno intercalado por hueco del centro hacia afuera
      for (var s1 = 0; s1 < H && rem > 0; s1++) {
        slots[s1]++;
        rem--;
      }
      // Si sobran más neoprenos, se agregan hacia los extremos (o repartidos de afuera hacia adentro)
      while (rem > 0) {
        for (var s2 = H - 1; s2 >= 0 && rem > 0; s2--) {
          slots[s2]++;
          rem--;
        }
      }
      var out = [];
      for (var h = 0; h < H; h++) {
        if (oddCenter) {
          for (var a = 0; a < slots[h]; a++) out.push({ kind: 'neo', cal: avgCal });
          out.push(halfG[h]);
        } else {
          out.push(halfG[h]);
          for (var b = 0; b < slots[h]; b++) out.push({ kind: 'neo', cal: avgCal });
        }
      }
      return out;
    }

    var leftOut = interleaveHalf(halfLeft, leftN, isOddG).reverse();
    var rightOut = interleaveHalf(halfRight, rightN, isOddG);
    return leftOut.concat(centerItems, rightOut);
  }

  /* ---------- UI & Resumen WhatsApp ---------- */
  function updateUI() {
    rows.forEach(function (r) { r._sync(); });
    noneBtn.setAttribute('aria-pressed', st.neo === 0 ? 'true' : 'false');

    var goldParts = [];
    var totalGold = 0;
    CALIBERS.forEach(function (c) {
      if (st[c] > 0) {
        totalGold += st[c];
        goldParts.push('#' + c + ': ' + st[c]);
      }
    });
    var matLabel = material === '18k' ? 'Oro 18K' : 'Oro laminado';
    if (totalGold === 0 && st.neo === 0) {
      totalEl.textContent = 'Agrega balines o neoprenos para diseñar tu pulsera · ' + matLabel;
    } else {
      totalEl.textContent =
        'Total: ' + totalGold + ' balines' +
        (goldParts.length ? ' (' + goldParts.join(', ') + ')' : '') +
        (st.neo ? ' y ' + st.neo + ' neoprenos intercalados' : ', sin neoprenos') +
        ' · ' + matLabel;
    }

    var waParts = goldParts.length ? goldParts.join(', ') : 'sin balines';
    var msg =
      'Hola Vettori, quiero cotizar mi pulsera personalizada en ' + matLabel + ': ' +
      'Balines (' + waParts + '), Neoprenos intercalados: ' + (st.neo || 'sin neoprenos') + '.';
    var orderBtn = cta.querySelector('.order');
    orderBtn.href = wa(msg);
  }

  /* ---------- Utilidades de dibujo realista ---------- */
  function drawBraidedCordPath(pts, width, shadowAlpha) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Sombra suave del cordón
    if (shadowAlpha > 0) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x + 2, pts[0].y + 4);
      for (var s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x + 2, pts[s].y + 4);
      ctx.strokeStyle = 'rgba(18, 14, 8, ' + shadowAlpha + ')';
      ctx.lineWidth = width * 1.15;
      ctx.stroke();
    }

    // Cordón base negro profundo
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = '#151412';
    ctx.lineWidth = width;
    ctx.stroke();

    // Textura trenzada sutil
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = width * 0.42;
    ctx.setLineDash([width * 0.45, width * 0.55]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawSlidingKnot(cx, y, W) {
    var kw = W * 0.125;
    var kh = W * 0.042;
    ctx.save();
    ctx.translate(cx, y);

    // Sombra del nudo corredizo
    ctx.fillStyle = 'rgba(15, 12, 8, 0.28)';
    roundRect(ctx, -kw / 2 + 2, -kh / 2 + 4, kw, kh, kh * 0.45);
    ctx.fill();

    // Cuerpo del nudo plano de macramé (segmentos trenzados)
    var segs = 6;
    var segW = kw / segs;
    for (var i = 0; i < segs; i++) {
      var sx = -kw / 2 + i * segW;
      var grad = ctx.createLinearGradient(sx, -kh / 2, sx, kh / 2);
      grad.addColorStop(0, '#2a2926');
      grad.addColorStop(0.45, '#171614');
      grad.addColorStop(1, '#0c0b0a');
      ctx.fillStyle = grad;
      roundRect(ctx, sx - 0.5, -kh / 2, segW + 1, kh, kh * 0.36);
      ctx.fill();

      // Relieve diagonal del tejido macramé
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = Math.max(1, W * 0.0022);
      ctx.beginPath();
      ctx.moveTo(sx + segW * 0.25, -kh * 0.3);
      ctx.lineTo(sx + segW * 0.75, kh * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function sampleCubic(p0, p1, p2, p3, steps) {
    var out = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps, mt = 1 - t;
      out.push({
        x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
        y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y
      });
    }
    return out;
  }

  function drawEndTip(x, y, ang, W) {
    var rGold = W * 0.0135;
    // Pequeño balín terminal dorado
    drawBead(x, y, rGold, 'gold', ang, 1, 0, false);

    // Nudo negro final justo encima del balín terminal
    var nx = x + Math.cos(ang) * (rGold * 1.9);
    var ny = y + Math.sin(ang) * (rGold * 1.9);
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(ang);
    var grad = ctx.createLinearGradient(-rGold, -rGold, rGold, rGold);
    grad.addColorStop(0, '#2e2c28');
    grad.addColorStop(1, '#0d0c0a');
    ctx.fillStyle = grad;
    roundRect(ctx, -rGold * 1.15, -rGold * 0.85, rGold * 2.3, rGold * 1.7, rGold * 0.65);
    ctx.fill();
    ctx.restore();
  }

  function drawBead(x, y, r, kind, tanAng, shadowAlpha, edgeShade, onSkin) {
    ctx.save();

    // Sombra de contacto realista
    if (shadowAlpha > 0) {
      ctx.save();
      ctx.beginPath();
      var sx = x + r * (onSkin ? 0.24 : 0.16);
      var sy = y + r * (onSkin ? 0.30 : 0.24);
      ctx.arc(sx, sy, r * 0.96, 0, Math.PI * 2);
      ctx.fillStyle = onSkin
        ? 'rgba(42, 22, 10, ' + (0.32 * shadowAlpha) + ')'
        : 'rgba(18, 14, 8, ' + (0.28 * shadowAlpha) + ')';
      ctx.filter = 'blur(' + Math.max(1.5, r * 0.16) + 'px)';
      ctx.fill();
      ctx.restore();
    }

    ctx.translate(x, y);

    if (kind === 'gold') {
      ctx.save();
      ctx.rotate(tanAng);
      if (assets.gold) {
        ctx.drawImage(assets.gold, -r, -r, r * 2, r * 2);
      } else {
        var g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        g.addColorStop(0, '#fff7cc');
        g.addColorStop(0.5, '#d9b44a');
        g.addColorStop(1, '#7a5910');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      if (material === '18k') {
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = 'rgba(235, 165, 25, 0.16)';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }
    } else {
      var neoImg = assets.neoDark || assets.neo;
      if (neoImg) {
        ctx.drawImage(neoImg, -r, -r, r * 2, r * 2);
      } else {
        var ng = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        ng.addColorStop(0, '#444');
        ng.addColorStop(0.55, '#1e1e1e');
        ng.addColorStop(1, '#090909');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Sombreado sutil de borde / profundidad al curvar en muñeca
    if (edgeShade > 0.02) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 8, 5, ' + Math.min(0.45, edgeShade) + ')';
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- Render Vista Pulsera (idéntica a la foto de referencia) ---------- */
  function renderBracelet(W) {
    var cx = W * 0.5;
    var cy = W * 0.60;
    var Rx = W * 0.275;
    var Ry = W * 0.265;

    // Fondo estudio neutro cálido (alto contraste para oro y negro mate)
    var bg = ctx.createRadialGradient(cx, cy * 0.85, W * 0.05, cx, cy, W * 0.78);
    bg.addColorStop(0, '#f6f3ec');
    bg.addColorStop(0.6, '#eae4d8');
    bg.addColorStop(1, '#dcd5c6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, W);

    // Sombra suave proyectada bajo el aro de la pulsera
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + Ry + W * 0.028, Rx * 0.78, W * 0.032, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40, 30, 15, 0.14)';
    ctx.filter = 'blur(' + Math.max(4, W * 0.018) + 'px)';
    ctx.fill();
    ctx.restore();

    // Puntos de los hilos saliendo del nudo corredizo superior
    var knotY = cy - Ry;
    var swing = Math.max(-0.18, Math.min(0.18, dragOffset * 0.22));
    var leftTail = sampleCubic(
      { x: cx - W * 0.05, y: knotY },
      { x: cx - W * 0.17, y: knotY - W * 0.06 },
      { x: cx - W * 0.15, y: W * 0.19 },
      { x: cx - W * 0.10 + swing * W * 0.04, y: W * 0.115 },
      28
    );
    var rightTail = sampleCubic(
      { x: cx + W * 0.05, y: knotY },
      { x: cx + W * 0.19, y: knotY - W * 0.05 },
      { x: cx + W * 0.19, y: W * 0.18 },
      { x: cx + W * 0.14 + swing * W * 0.04, y: W * 0.105 },
      28
    );
    var cordW = Math.max(2.5, W * 0.0105);
    drawBraidedCordPath(leftTail, cordW, 0.22);
    drawBraidedCordPath(rightTail, cordW, 0.22);

    var ltEnd = leftTail[leftTail.length - 1], ltPrev = leftTail[leftTail.length - 3];
    drawEndTip(ltEnd.x, ltEnd.y, Math.atan2(ltEnd.y - ltPrev.y, ltEnd.x - ltPrev.x), W);
    var rtEnd = rightTail[rightTail.length - 1], rtPrev = rightTail[rightTail.length - 3];
    drawEndTip(rtEnd.x, rtEnd.y, Math.atan2(rtEnd.y - rtPrev.y, rtEnd.x - rtPrev.x), W);

    // Tabla de longitud de arco de la elipse desde el centro inferior (theta = +PI/2)
    // s > 0 sube por la derecha hacia -PI/2; s < 0 sube por la izquierda hacia -PI/2
    var steps = 360;
    var lut = [];
    var halfArc = 0;
    var prevX = cx, prevY = cy + Ry;
    lut.push({ a: 0, s: 0, x: prevX, y: prevY, tx: 1, ty: 0 });
    for (var i = 1; i <= steps; i++) {
      var a = (i / steps) * Math.PI; // 0 (abajo) -> PI (arriba)
      var theta = Math.PI / 2 - a;   // +PI/2 -> -PI/2 (lado derecho)
      var px = cx + Rx * Math.cos(theta);
      var py = cy + Ry * Math.sin(theta);
      halfArc += Math.hypot(px - prevX, py - prevY);
      var tx = Math.sin(theta) * Rx;
      var ty = -Math.cos(theta) * Ry;
      var tl = Math.hypot(tx, ty) || 1;
      lut.push({ a: a, s: halfArc, x: px, y: py, tx: tx / tl, ty: ty / tl });
      prevX = px; prevY = py;
    }

    function pointAtS(sVal) {
      var sign = sVal >= 0 ? 1 : -1;
      var target = Math.min(halfArc, Math.abs(sVal));
      var lo = 0, hi = lut.length - 1;
      while (lo < hi - 1) {
        var mid = (lo + hi) >> 1;
        if (lut[mid].s < target) lo = mid; else hi = mid;
      }
      var p1 = lut[lo], p2 = lut[hi];
      var t = (p2.s === p1.s) ? 0 : (target - p1.s) / (p2.s - p1.s);
      var x = cx + sign * ((p1.x - cx) + ((p2.x - cx) - (p1.x - cx)) * t);
      var y = p1.y + (p2.y - p1.y) * t;
      var tx = (p1.tx + (p2.tx - p1.tx) * t);
      var ty = sign * (p1.ty + (p2.ty - p1.ty) * t);
      return { x: x, y: y, tan: Math.atan2(ty, tx) };
    }

    // Dibuja el cordón ovalado completo detrás de los balines
    var loopPts = [];
    for (var l = -steps + 14; l <= steps - 14; l += 2) {
      var sPos = (l / steps) * halfArc;
      loopPts.push(pointAtS(sPos));
    }
    drawBraidedCordPath(loopPts, cordW * 1.05, 0.20);

    // Nudo corredizo superior
    drawSlidingKnot(cx, knotY, W);

    // Calcula tamaños y posiciones simétricas de las cuentas desde el centro inferior
    var seq = buildSequence();
    if (seq.length === 0) return;

    var rawDiams = [];
    var totalDiam = 0;
    for (var q = 0; q < seq.length; q++) {
      var item = seq[q];
      var rBase = (item.kind === 'gold'
        ? RAD_RATIO[item.cal]
        : (RAD_RATIO[Math.round(avgCalValue(item.cal))] || RAD_RATIO[6])) * W;
      var d = rBase * 2;
      rawDiams.push(d);
      totalDiam += d;
    }

    var maxBeadArc = (halfArc * 2) * 0.85;
    var fit = totalDiam > maxBeadArc ? (maxBeadArc / totalDiam) : 1;
    var span = totalDiam * fit;

    var cum = 0;
    for (var b = 0; b < seq.length; b++) {
      var bd = rawDiams[b] * fit;
      var sCenter = (cum + bd / 2 - span / 2) + swing * halfArc * 0.12;
      cum += bd;
      var pos = pointAtS(sCenter);
      drawBead(pos.x, pos.y, bd / 2, seq[b].kind, pos.tan, 1, 0, false);
    }
  }

  function avgCalValue(v) { return Math.max(3, Math.min(8, v)); }

  /* ---------- Render Vista En Muñeca ---------- */
  function renderWrist(W) {
    if (assets.wrist) {
      ctx.drawImage(assets.wrist, 0, 0, W, W);
    } else {
      ctx.fillStyle = '#ece5d8';
      ctx.fillRect(0, 0, W, W);
    }

    // Geometría anatómica medida sobre muneca.jpg
    var cx = W * 0.470;
    var cy = W * 0.459;
    var Rw = W * 0.083;
    var armAng = 0.425; // ~24.3 grados hacia la mano
    var ux = Math.cos(armAng), uy = Math.sin(armAng);     // dirección brazo -> mano
    var vx = -uy, vy = ux;                                 // arriba -> abajo transversal muñeca

    function wristPoint(phi, extraR) {
      var across = (Rw + extraR) * Math.sin(phi);
      var forward = (Rw * 0.25) * Math.cos(phi);
      return {
        x: cx + across * vx + forward * ux,
        y: cy + across * vy + forward * uy,
        tan: Math.atan2(vy * Math.cos(phi) - 0.25 * uy * Math.sin(phi), vx * Math.cos(phi) - 0.25 * ux * Math.sin(phi))
      };
    }

    // Dibuja el cordón negro rodeando la parte visible de la muñeca
    var cordPts = [];
    for (var p = -Math.PI * 0.49; p <= Math.PI * 0.49; p += 0.06) {
      cordPts.push(wristPoint(p, W * 0.004));
    }
    drawBraidedCordPath(cordPts, Math.max(2.5, W * 0.011), 0.26);

    var seq = buildSequence();
    if (seq.length === 0) return;

    // Tamaño natural proporcional en la muñeca
    var wristCircumference = 2 * Math.PI * Rw * 1.15;
    var rawDiams = [];
    var totalDiam = 0;
    for (var i = 0; i < seq.length; i++) {
      var item = seq[i];
      var rBase = (item.kind === 'gold'
        ? RAD_RATIO[item.cal]
        : (RAD_RATIO[Math.round(avgCalValue(item.cal))] || RAD_RATIO[6])) * W * 0.88;
      var d = rBase * 2;
      rawDiams.push(d);
      totalDiam += d;
    }

    var maxWrapArc = wristCircumference * 0.88;
    var fit = totalDiam > maxWrapArc ? (maxWrapArc / totalDiam) : 1;
    var span = totalDiam * fit;

    var drawList = [];
    var cum = 0;
    for (var b = 0; b < seq.length; b++) {
      var bd = rawDiams[b] * fit;
      var sPos = cum + bd / 2 - span / 2;
      cum += bd;
      var phi = (sPos / (Rw * 1.18)) + dragOffset;
      // Normaliza phi a [-PI, PI]
      phi = ((phi + Math.PI) % (Math.PI * 2) + (Math.PI * 2)) % (Math.PI * 2) - Math.PI;
      var depth = Math.cos(phi);
      if (depth > 0.02) {
        var rScaled = (bd / 2) * (0.85 + 0.15 * Math.max(0, depth));
        var pt = wristPoint(phi, rScaled * 0.55);
        drawList.push({
          x: pt.x, y: pt.y, tan: pt.tan, r: rScaled,
          kind: seq[b].kind, depth: depth
        });
      }
    }

    // Dibuja primero los de borde y al final los frontales
    drawList.sort(function (a, b) { return a.depth - b.depth; });
    for (var d = 0; d < drawList.length; d++) {
      var el = drawList[d];
      var edgeShade = Math.max(0, (1 - Math.max(0, el.depth)) * 0.42);
      var shAlpha = Math.max(0.2, el.depth);
      drawBead(el.x, el.y, el.r, el.kind, el.tan, shAlpha, edgeShade, true);
    }
  }

  /* ---------- Render principal HiDPI ---------- */
  function render() {
    var rect = stage.getBoundingClientRect();
    var cssSize = Math.max(260, Math.round(rect.width || 440));
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var pxSize = Math.round(cssSize * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);

    if (viewMode === 'wrist') {
      renderWrist(cssSize);
    } else {
      renderBracelet(cssSize);
    }
  }

  // Interacción táctil / mouse para girar o inclinar
  stage.addEventListener('pointerdown', function (e) {
    dragging = true;
    lastX = e.clientX;
    if (stage.setPointerCapture) {
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });
  window.addEventListener('pointerup', function () { dragging = false; });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    dragOffset += (e.clientX - lastX) * 0.011;
    lastX = e.clientX;
    render();
  });
  window.addEventListener('resize', render);

  updateUI();
  viewBtns.forEach(function (x) { x.setAttribute('aria-selected', x.dataset.view === viewMode ? 'true' : 'false'); });
  if (viewMode === 'wrist') hintEl.textContent = 'Vista realista en muñeca · Arrastra para rotar la pulsera';
  render();
})();
