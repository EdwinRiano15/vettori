/* =========================================================
   VETTORI | main.js
   Portadas (carrusel + flechas), filtros de "Compra tu favorito",
   flechas de fotos y visor ampliado con botón de lupa y título.
   ========================================================= */
(function () {
  /* ---- Carrusel principal (hero) ---- */
  var track = document.querySelector('.hero-track');
  var slides = track.children, dotsBox = document.querySelector('.hero-dots');
  var current = 0, timer;
  for (var d = 0; d < slides.length; d++) dotsBox.appendChild(document.createElement('span'));
  var dots = dotsBox.children;
  function goTo(n) { current = (n + slides.length) % slides.length; track.scrollTo({ left: current * track.clientWidth, behavior: 'smooth' }); }
  function mark() {
    var n = Math.round(track.scrollLeft / track.clientWidth);
    for (var k = 0; k < dots.length; k++) dots[k].classList.toggle('on', k === n);
    current = n;
  }
  track.addEventListener('scroll', mark); mark();
  function play() { timer = setInterval(function () { goTo(current + 1); }, 6000); }
  function stop() { clearInterval(timer); }
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    play();
    ['mouseenter', 'touchstart', 'focusin'].forEach(function (ev) { track.addEventListener(ev, stop, { passive: true }); });
  }

  /* ---- Filtros de "Compra tu favorito" ---- */
  var tabs = document.querySelectorAll('.tab'), cards = document.querySelectorAll('.card');
  function filter(cat) {
    tabs.forEach(function (t) { t.setAttribute('aria-selected', t.dataset.filter === cat ? 'true' : 'false'); });
    cards.forEach(function (c) { c.hidden = !(cat === 'all' || c.dataset.cat === cat); });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { filter(t.dataset.filter); }); });
  document.querySelectorAll('[data-go]').forEach(function (a) { a.addEventListener('click', function () { filter(a.dataset.go); }); });

  /* ---- Flechas en carruseles de producto con más de una foto ---- */
  document.querySelectorAll('.slider').forEach(function (slider) {
    window.addEventListener('load', function () {
      if (slider.children.length < 2) return;
      ['prev', 'next'].forEach(function (dir) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'arrow arrow-' + dir;
        b.setAttribute('aria-label', dir === 'prev' ? 'Foto anterior' : 'Foto siguiente');
        b.textContent = dir === 'prev' ? '\u2039' : '\u203A';
        b.addEventListener('click', function () { slider.scrollBy({ left: (dir === 'prev' ? -1 : 1) * slider.clientWidth, behavior: 'smooth' }); });
        slider.parentElement.appendChild(b);
      });
    });
  });

  /* ---- Visor ampliado (al tocar foto o el botón de lupa) ---- */
  var box = document.createElement('div');
  box.className = 'lightbox'; box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Vista ampliada de producto');
  box.innerHTML =
    '<button type="button" class="lb-close" aria-label="Cerrar">&times;</button>' +
    '<button type="button" class="lb-nav lb-prev" aria-label="Foto anterior">&#8249;</button>' +
    '<figure class="lb-fig"><img alt=""><figcaption class="lb-cap"></figcaption></figure>' +
    '<button type="button" class="lb-nav lb-next" aria-label="Foto siguiente">&#8250;</button>';
  document.body.appendChild(box);
  var big = box.querySelector('img'), cap = box.querySelector('.lb-cap'), photos = [], i = 0;

  function show(n) {
    i = (n + photos.length) % photos.length;
    big.src = photos[i].currentSrc || photos[i].src;
    big.alt = photos[i].alt;
    cap.textContent = photos[i].alt || '';
    box.classList.toggle('single', photos.length < 2);
  }
  function openFromMedia(mediaEl, targetImg) {
    var imgs = Array.prototype.slice.call(mediaEl.querySelectorAll('.slider img, img'));
    if (!imgs.length) return;
    photos = imgs;
    var idx = targetImg ? imgs.indexOf(targetImg) : 0;
    show(idx < 0 ? 0 : idx);
    box.hidden = false;
    document.body.classList.add('lb-open');
  }
  function close() { box.hidden = true; document.body.classList.remove('lb-open'); }

  document.addEventListener('click', function (e) {
    var zBtn = e.target.closest('.zoom-btn');
    if (zBtn) {
      var media = zBtn.closest('.media');
      var slider = media && media.querySelector('.slider');
      var imgs = slider ? Array.prototype.slice.call(slider.querySelectorAll('img')) : [];
      var activeImg = imgs[0] || null;
      if (slider && imgs.length > 1) {
        var idx = Math.round(slider.scrollLeft / Math.max(1, slider.clientWidth));
        activeImg = imgs[Math.max(0, Math.min(imgs.length - 1, idx))];
      }
      if (media) openFromMedia(media, activeImg);
      return;
    }
    var img = e.target.closest('.slider img, .galeria-grid img');
    if (img) {
      openFromMedia(img.closest('.slider, .galeria-grid'), img);
      return;
    }
    if (box.hidden) return;
    if (e.target.closest('.lb-prev')) show(i - 1);
    else if (e.target.closest('.lb-next')) show(i + 1);
    else if (e.target !== big && !e.target.closest('.lb-cap')) close();
  });

  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });

  /* ---- Flechas en Inicio ---- */
  var hero = document.querySelector('.hero');
  ['prev', 'next'].forEach(function (dir) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'arrow arrow-' + dir;
    btn.setAttribute('aria-label', dir === 'prev' ? 'Portada anterior' : 'Portada siguiente');
    btn.textContent = dir === 'prev' ? '\u2039' : '\u203A';
    btn.addEventListener('click', function () { stop(); goTo(Math.round(track.scrollLeft / track.clientWidth) + (dir === 'prev' ? -1 : 1)); });
    hero.appendChild(btn);
  });
})();
