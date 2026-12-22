// Zoom für die Lightbox (beide Varianten): Mausrad, Ziehen mit der Maus, Zwei-Finger-Zoom und Verschieben am Handy.
// Das Bild wird per CSS-Transform vergrössert (um die Mitte, zum Mauszeiger bzw. zwischen den Fingern hin).
// Aufruf: var Z = LBZoom(lb, img, function () { return höchster Faktor });
window.LBZoom = function (lb, img, maxFn) {
  var z = 1, tx = 0, ty = 0, moved = false, multi = false, startZoomed = false;
  var drag = null, pinch = null, one = null;

  function maxZ() { var m = maxFn ? maxFn() : 4; return Math.max(1, m); }
  function clampT() {
    var w = img.offsetWidth * z, h = img.offsetHeight * z;
    var mx = Math.max(0, (w - window.innerWidth) / 2) + 60, my = Math.max(0, (h - window.innerHeight) / 2) + 60;
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  }
  function apply() {
    if (z < 1.001) { z = 1; tx = 0; ty = 0; }
    img.style.transform = z === 1 ? "" : "translate(" + tx + "px," + ty + "px) scale(" + z + ")";
    lb.classList.toggle("lb-zoomed", z > 1);
  }
  // Zoomt auf Faktor nz, so dass der Punkt (px, py) unter dem Zeiger/Finger bleibt
  function zoomTo(nz, px, py) {
    nz = Math.max(1, Math.min(maxZ(), nz));
    var r = img.getBoundingClientRect();
    var cx = r.left + r.width / 2 - tx, cy = r.top + r.height / 2 - ty;     // Mitte des Bildes ohne Verschiebung
    var dx = px - cx, dy = py - cy;
    tx = dx - (dx - tx) * (nz / z); ty = dy - (dy - ty) * (nz / z); z = nz;
    clampT(); apply();
  }
  function reset() { z = 1; tx = 0; ty = 0; moved = false; apply(); }

  // Mausrad (auch Zwei-Finger-Geste am Touchpad)
  lb.addEventListener("wheel", function (e) {
    if (lb.hidden) return;
    e.preventDefault();
    var d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    zoomTo(z * Math.exp(-d * 0.0015), e.clientX, e.clientY);
  }, { passive: false });

  // Maus: Ziehen verschiebt das vergrösserte Bild
  img.addEventListener("mousedown", function (e) {
    moved = false;
    if (z <= 1 || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty }; moved = false;
  });
  window.addEventListener("mousemove", function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    if (moved) { tx = drag.tx + dx; ty = drag.ty + dy; clampT(); apply(); }
  });
  window.addEventListener("mouseup", function () { drag = null; });

  // Handy: zwei Finger = zoomen, ein Finger = verschieben (nur wenn vergrössert)
  function dist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
  lb.addEventListener("touchstart", function (e) {
    moved = false;
    if (e.touches.length > 1) { multi = true; one = null; pinch = { d: dist(e.touches), z: z }; }
    else { multi = false; startZoomed = z > 1.001; pinch = null; one = { x: e.touches[0].clientX, y: e.touches[0].clientY, tx: tx, ty: ty }; }
  }, { passive: true });
  lb.addEventListener("touchmove", function (e) {
    if (pinch && e.touches.length > 1) {
      e.preventDefault();
      var cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      zoomTo(pinch.z * dist(e.touches) / pinch.d, cx, cy); moved = true;
    } else if (one && z > 1 && e.touches.length === 1) {
      e.preventDefault();
      tx = one.tx + (e.touches[0].clientX - one.x); ty = one.ty + (e.touches[0].clientY - one.y);
      clampT(); apply(); moved = true;
    }
  }, { passive: false });
  lb.addEventListener("touchend", function (e) {
    if (e.touches.length === 1 && pinch) { pinch = null; one = { x: e.touches[0].clientX, y: e.touches[0].clientY, tx: tx, ty: ty }; }
  }, { passive: true });

  return {
    reset: reset,
    active: function () { return z > 1.001; },
    // Nach Ziehen/Pinch kein Klick auswerten (einmalig)
    consumeMoved: function () { var m = moved; moved = false; return m; },
    // Wischen zum nächsten Bild nur bei einem Finger und wenn nicht vergrössert
    swipeOK: function () { return !multi && !startZoomed; }
  };
};
