/* =========================================================
   VETTORI | simulador.js
   "Personaliza tu pulsera":
   - Calibres #3, #4, #5, #6, #7 y #8 (máximo 25 de cada tamaño)
   - Neoprenos negros mate intercalados simétricamente
   - Llenado simétrico desde el centro hacia lado izquierdo y derecho
   - Selector de material (Oro laminado / Oro 18K)
   ========================================================= */
(function () {
  'use strict';

  var WA = '573184410769';
  var CALIBERS = [3, 4, 5, 6, 7, 8];
  var MAX_PER_SIZE = 25;
  var NEO_MAX = 25;
  var RAD_STUDIO = { 3: 0.0175, 4: 0.0210, 5: 0.0248, 6: 0.0285, 7: 0.0322, 8: 0.0360 };
  var IMG = 'images/simulador/';

  function wa(text) {
    return 'https://api.whatsapp.com/send?phone=' + WA + '&text=' + encodeURIComponent(text);
  }

  var root = document.querySelector('.sim');
  if (!root) return;

  var st = { 3: 0, 4: 0, 5: 0, 6: 10, 7: 0, 8: 0, neo: 12 };
  var material = 'laminado';
  var dragOffset = 0;
  var dragging = false;
  var lastX = 0;
  var rafId = 0;

  root.innerHTML =
    '<div class="sim-head">' +
      '<h2>Personaliza tu pulsera</h2>' +
      '<p>Elige tus balines diamantados (#3 al #8, máx. 25 de cada tamaño) y neoprenos intercalados. Se llenan simétricamente a lado y lado desde el centro.</p>' +
    '</div>' +
    '<div class="sim-stage-col">' +
      '<div class="stage" aria-label="Vista previa de la pulsera">' +
        '<canvas class="sim-canvas"></canvas>' +
        '<div class="hint">Arrastra para inclinar · Llenado simétrico izquierda / derecha</div>' +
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
  var ctl = root.querySelector('.controls');
  var matBtns = root.querySelectorAll('.sim-mbtn');

  function makeShadowSprite(rgbaCore) {
    var c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(48, 48, 4, 48, 48, 46);
    rg.addColorStop(0, rgbaCore);
    rg.addColorStop(0.55, rgbaCore.replace(/[\d.]+\)$/, '0.16)'));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 96, 96);
    return c;
  }

  var assets = {
    gold: null,
    gold18k: null,
    neoDark: null,
    shadowStudio: makeShadowSprite('rgba(18, 14, 8, 0.30)')
  };

  function loadImg(name, cb) {
    var im = new Image();
    im.onload = function () { cb(im); };
    im.src = IMG + name;
  }

  loadImg('balin-diamantado.png', function (im) {
    assets.gold = im;
    var c18 = document.createElement('canvas');
    c18.width = im.width; c18.height = im.height;
    var g18 = c18.getContext('2d');
    g18.drawImage(im, 0, 0);
    g18.globalCompositeOperation = 'source-atop';
    g18.fillStyle = 'rgba(235, 165, 25, 0.16)';
    g18.fillRect(0, 0, c18.width, c18.height);
    assets.gold18k = c18;
    scheduleRender();
  });

  loadImg('neopreno-real.png', function (im) {
    var c = document.createElement('canvas');
    c.width = im.width; c.height = im.height;
    var g = c.getContext('2d');
    g.filter = 'brightness(0.62) contrast(1.22)';
    g.drawImage(im, 0, 0);
    assets.neoDark = c;
    scheduleRender();
  });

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
      scheduleRender();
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

  var actions = document.createElement('div');
  actions.className = 'sim-actions';
  actions.innerHTML =
    '<button type="button" class="sim-chip" data-act="classic">Estilo clásico (10 + 12)</button>' +
    '<button type="button" class="sim-chip" data-act="ten5">10 balines #5</button>' +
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
    } else if (act === 'ten5') {
      st = { 3: 0, 4: 0, 5: 10, 6: 0, 7: 0, 8: 0, neo: 0 };
    } else if (act === 'noneo') {
      st.neo = 0;
    } else if (act === 'clear') {
      st = { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, neo: 0 };
    }
    dragOffset = 0;
    updateUI();
    scheduleRender();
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

  matBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      material = b.dataset.mat;
      matBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      updateUI();
      scheduleRender();
    });
  });

  function buildSequence() {
    var golds = [];
    for (var i = CALIBERS.length - 1; i >= 0; i--) {
      var cal = CALIBERS[i];
      for (var k = 0; k < st[cal]; k++) golds.push({ kind: 'gold', cal: cal });
    }
    var G = golds.length;
    var N = st.neo;
    if (G === 0) {
      var onlyNeo = [];
      for (var n = 0; n < N; n++) onlyNeo.push({ kind: 'neo', cal: 6 });
      return onlyNeo;
    }

    var sumCal = 0;
    for (var g = 0; g < G; g++) sumCal += golds[g].cal;
    var avgCal = Math.max(4, Math.min(7.2, sumCal / G));

    var isOddG = (G % 2 === 1);
    var centerItems = [];
    var idx = 0;
    if (isOddG) {
      centerItems.push(golds[0]);
      idx = 1;
    }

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
      var slots = new Array(H);
      for (var s = 0; s < H; s++) slots[s] = 0;
      var rem = neoCount;
      for (var s1 = 0; s1 < H && rem > 0; s1++) { slots[s1]++; rem--; }
      while (rem > 0) {
        for (var s2 = H - 1; s2 >= 0 && rem > 0; s2--) { slots[s2]++; rem--; }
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
    cta.querySelector('.order').href = wa(msg);
  }

  function drawBraidedCordPath(pts, width, shadowAlpha) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (shadowAlpha > 0) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x + 1.5, pts[0].y + 2.8);
      for (var s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x + 1.5, pts[s].y + 2.8);
      ctx.strokeStyle = 'rgba(28, 16, 6, ' + shadowAlpha + ')';
      ctx.lineWidth = width * 1.18;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = '#141311';
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = width * 0.4;
    ctx.setLineDash([width * 0.45, width * 0.55]);
    ctx.stroke();
    ctx.setLineDash([]);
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

  function drawSlidingKnot(cx, y, W) {
    var kw = W * 0.125;
    var kh = W * 0.042;
    ctx.save();
    ctx.translate(cx, y);

    ctx.fillStyle = 'rgba(15, 12, 8, 0.25)';
    roundRect(ctx, -kw / 2 + 2, -kh / 2 + 4, kw, kh, kh * 0.45);
    ctx.fill();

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

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = Math.max(1, W * 0.0022);
      ctx.beginPath();
      ctx.moveTo(sx + segW * 0.25, -kh * 0.3);
      ctx.lineTo(sx + segW * 0.75, kh * 0.3);
      ctx.stroke();
    }
    ctx.restore();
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
    drawBead(x, y, rGold, 'gold', ang, 0.9);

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

  function drawBead(x, y, r, kind, tanAng, shadowAlpha) {
    ctx.save();

    if (shadowAlpha > 0) {
      var shR = r * 1.35;
      var sx = x + r * 0.14;
      var sy = y + r * 0.22;
      ctx.globalAlpha = shadowAlpha;
      ctx.drawImage(assets.shadowStudio, sx - shR, sy - shR, shR * 2, shR * 2);
      ctx.globalAlpha = 1;
    }

    ctx.translate(x, y);

    if (kind === 'gold') {
      ctx.save();
      ctx.rotate(tanAng);
      var gImg = (material === '18k' && assets.gold18k) ? assets.gold18k : assets.gold;
      if (gImg) {
        ctx.drawImage(gImg, -r, -r, r * 2, r * 2);
      } else {
        var g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        g.addColorStop(0, '#fff7cc'); g.addColorStop(0.5, '#d9b44a'); g.addColorStop(1, '#7a5910');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else {
      var neoImg = assets.neoDark;
      if (neoImg) {
        ctx.drawImage(neoImg, -r, -r, r * 2, r * 2);
      } else {
        var ng = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        ng.addColorStop(0, '#444'); ng.addColorStop(0.55, '#1e1e1e'); ng.addColorStop(1, '#090909');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }

  function avgCalValue(v) { return Math.max(3, Math.min(8, v)); }

  function renderBracelet(W) {
    var cx = W * 0.5;
    var cy = W * 0.60;
    var Rx = W * 0.275;
    var Ry = W * 0.265;

    var bg = ctx.createRadialGradient(cx, cy * 0.85, W * 0.05, cx, cy, W * 0.78);
    bg.addColorStop(0, '#f8f6f0');
    bg.addColorStop(0.6, '#ece7dc');
    bg.addColorStop(1, '#ded7c9');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, W);

    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.drawImage(assets.shadowStudio, cx - Rx * 0.95, cy + Ry - W * 0.035, Rx * 1.9, W * 0.12);
    ctx.restore();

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
    drawBraidedCordPath(leftTail, cordW, 0.20);
    drawBraidedCordPath(rightTail, cordW, 0.20);

    var ltEnd = leftTail[leftTail.length - 1], ltPrev = leftTail[leftTail.length - 3];
    drawEndTip(ltEnd.x, ltEnd.y, Math.atan2(ltEnd.y - ltPrev.y, ltEnd.x - ltPrev.x), W);
    var rtEnd = rightTail[rightTail.length - 1], rtPrev = rightTail[rightTail.length - 3];
    drawEndTip(rtEnd.x, rtEnd.y, Math.atan2(rtEnd.y - rtPrev.y, rtEnd.x - rtPrev.x), W);

    var steps = 360;
    var lut = [];
    var halfArc = 0;
    var prevX = cx, prevY = cy + Ry;
    lut.push({ a: 0, s: 0, x: prevX, y: prevY, tx: 1, ty: 0 });
    for (var i = 1; i <= steps; i++) {
      var a = (i / steps) * Math.PI;
      var theta = Math.PI / 2 - a;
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

    var loopPts = [];
    for (var l = -steps + 14; l <= steps - 14; l += 2) {
      loopPts.push(pointAtS((l / steps) * halfArc));
    }
    drawBraidedCordPath(loopPts, cordW * 1.05, 0.18);
    drawSlidingKnot(cx, knotY, W);

    var seq = buildSequence();
    if (seq.length === 0) return;

    var rawDiams = [];
    var totalDiam = 0;
    for (var q = 0; q < seq.length; q++) {
      var item = seq[q];
      var rBase = (item.kind === 'gold'
        ? RAD_STUDIO[item.cal]
        : (RAD_STUDIO[Math.round(avgCalValue(item.cal))] || RAD_STUDIO[6])) * W;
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
      drawBead(pos.x, pos.y, bd / 2, seq[b].kind, pos.tan, 0.85);
    }
  }

  function render() {
    rafId = 0;
    var rect = stage.getBoundingClientRect();
    var cssSize = Math.max(260, Math.round(rect.width || 440));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pxSize = Math.round(cssSize * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);
    renderBracelet(cssSize);
  }

  function scheduleRender() {
    if (!rafId) rafId = requestAnimationFrame(render);
  }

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
    scheduleRender();
  });
  window.addEventListener('resize', scheduleRender);

  updateUI();
  scheduleRender();
})();
