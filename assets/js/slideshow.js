/* Slideshow der Startseite: Überblendung, Punkte unter dem Bild, Wischen, Pfeiltasten, Autoplay.
   Autoplay stoppt bei Mausover/Fokus und für immer, sobald jemand selbst klickt oder wischt. */
(function () {
  var box = document.querySelector('.slideshow');
  if (!box) return;
  var slides = box.querySelectorAll('.slide');
  var n = slides.length;
  if (n < 2) return;
  var tempo = parseFloat(box.dataset.tempo) || 0;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dots = box.querySelector('.sl-punkte');
  var label = document.documentElement.lang.indexOf('fr') === 0 ? 'Image' : 'Bild';
  var cur = 0, timer = null, stopped = false, hover = false;

  var pts = [];
  for (var i = 0; i < n; i++) {
    (function (i) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'sl-punkt';
      d.setAttribute('aria-label', label + ' ' + (i + 1));
      d.addEventListener('click', function () { user(); show(i); });
      dots.appendChild(d); pts.push(d);
    })(i);
  }

  function show(i) {
    cur = (i + n) % n;
    slides.forEach(function (s, k) {
      var on = k === cur;
      s.classList.toggle('aktiv', on);
      if (on) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
      if (on) { var im = s.querySelector('img'); if (im) im.loading = 'eager'; }
    });
    pts.forEach(function (p, k) { p.setAttribute('aria-current', k === cur ? 'true' : 'false'); });
  }
  function user() { stopped = true; clearInterval(timer); }
  function start() {
    clearInterval(timer);
    if (tempo > 0 && !stopped)   /* Autoplay auch bei «Animationen reduzieren»: dann wechselt das Bild ohne Überblendung (CSS) */ timer = setInterval(function () { if (!hover && !document.hidden) show(cur + 1); }, tempo * 1000);
  }

  box.addEventListener('mouseenter', function () { hover = true; });
  box.addEventListener('mouseleave', function () { hover = false; });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { user(); show(cur - 1); }
    if (e.key === 'ArrowRight') { user(); show(cur + 1); }
  });

  /* Wischen (Touch) */
  var x0 = null, y0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { user(); show(cur + (dx < 0 ? 1 : -1)); }
  }, { passive: true });

  show(0); start();
})();
