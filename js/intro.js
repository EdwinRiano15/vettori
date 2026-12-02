/* =========================================================
   VETTORI | intro.js
   Video de introducción: videos/intro.mp4 (PC) y videos/intro-movil.mp4 (celular).
   Se ve una vez por visita. Para verlo siempre: index.html?intro
   ========================================================= */
(function () {
  var intro = document.getElementById('intro');
  var v = document.getElementById('intro-video');
  var SRC_PC = 'videos/intro.mp4';              // video para computador (horizontal)
  var SRC_MOVIL = 'videos/intro-movil.mp4';      // video para celular (vertical)
  var esMovil = window.matchMedia('(max-width: 720px), (max-aspect-ratio: 1/1)').matches;
  var MAX = 0;   // segundos máximos de la intro (0 = el video completo; por ejemplo 8 para cortarla a los 8 s)
  var seen = false;
  try { seen = sessionStorage.getItem('vettoriIntro') === '1'; } catch (e) {}
  if (seen && location.search.indexOf('intro') === -1) { intro.remove(); return; }

  document.body.classList.add('intro-open');

  function done() {
    if (!intro) return;
    var box = intro; intro = null;
    box.classList.add('out');
    document.body.classList.remove('intro-open');
    try { sessionStorage.setItem('vettoriIntro', '1'); } catch (e) {}
    try { v.pause(); } catch (e) {}
    window.scrollTo(0, 0);                                   // la tienda empieza desde arriba
    setTimeout(function () { box.remove(); }, 800);
  }

  // Si algo falla, la intro se omite y deja el motivo en la consola (F12)
  function skip(why) { try { console.warn('Intro omitida: ' + why); } catch (e) {} done(); }
  v.addEventListener('ended', done);                                   // termina el video
  v.addEventListener('timeupdate', function () {                        // seguros por si "ended" no se dispara
    if (v.duration && v.duration - v.currentTime < 0.3) done();
    if (MAX && v.currentTime >= MAX) done();
  });
  v.addEventListener('loadedmetadata', function () {
    var secs = (MAX && MAX < v.duration) ? MAX : v.duration;
    if (secs && isFinite(secs)) setTimeout(done, secs * 1000 + 1500);
  });
  var usoRespaldo = false;
  v.addEventListener('error', function () {
    if (esMovil && !usoRespaldo) {                                     // si falta el video de celular, usa el de computador
      usoRespaldo = true; v.classList.add('fit'); v.src = SRC_PC; v.play().catch(function () {});
      return;
    }
    skip('no se encontro el video o su formato no es compatible (codigo ' + (v.error ? v.error.code : '?') + ')');
  });
  document.getElementById('intro-skip').addEventListener('click', done);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') done(); });

  var snd = document.getElementById('intro-sound');
  snd.addEventListener('click', function () { v.muted = false; v.play(); snd.hidden = true; });

  v.src = esMovil ? SRC_MOVIL : SRC_PC;                                // elige el video según el dispositivo
  var p = v.play();
  if (p && p.catch) p.catch(function () {                              // autoplay bloqueado: botón para iniciar
    if (!intro) return;
    var go = document.createElement('button');
    go.type = 'button'; go.className = 'intro-play'; go.textContent = 'Ver intro';
    go.addEventListener('click', function () { go.remove(); v.muted = false; v.play(); snd.hidden = true; });
    intro.appendChild(go);
  });
  setTimeout(function () { if (intro && v.readyState < 2) skip('tardo mas de 10 segundos en cargar'); }, 10000);
})();