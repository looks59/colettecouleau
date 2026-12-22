// Lightbox für die Galerie oben (Typ A) – Variante 2 (Test): Leiste unten statt Pfeile im Bild, Untergrenze 80 px, zwei Zoomstufen
// Stufe 0: Massstab (unsichtbarer Rahmen) | Stufe 1: so gross wie möglich | Stufe 2: 100 % der Datei (nur wenn grösser als Stufe 1), Bild mit Maus/Finger verschieben
(function () {
  if (window.LBV !== 2) return;
  // Mehrere Galerien auf einer Seite möglich (class «werk-galerie»); jede blättert nur durch ihre eigenen Bilder
  var gals = [].slice.call(document.querySelectorAll(".werk-galerie"));
  if (!gals.length) return;
  var gal = gals[0];

  var groups = gals.map(function (g) { return [].map.call(g.querySelectorAll("img"), function (i) {
    return { src: i.getAttribute("data-image"), text: i.getAttribute("data-description") || "",
             w: +i.getAttribute("data-w"), h: +i.getAttribute("data-h"),
             pw: +i.getAttribute("data-pw"), ph: +i.getAttribute("data-ph") };
  }); });
  // Galerien mit gleichem data-gruppe (feste Zeilen, siehe «neuezeile» in der index.md) teilen sich eine Lightbox
  var gi = gals.map(function (g, k) { var n = g.getAttribute("data-gruppe"); if (!n) return k;
    for (var j = 0; j < k; j++) if (gals[j].getAttribute("data-gruppe") === n) return j; return k; });
  var offs = gals.map(function () { return 0; });
  gals.forEach(function (g, k) { if (gi[k] !== k) { offs[k] = groups[gi[k]].length; groups[gi[k]] = groups[gi[k]].concat(groups[k]); } });
  var items = groups[0];
  var r = (gal.getAttribute("data-rahmen") || "0x0").split("x");
  var F = { w: +r[0], h: +r[1] };
  groups.forEach(function (g) { g.forEach(function (it) { F.w = Math.max(F.w, it.pw); F.h = Math.max(F.h, it.ph); }); });

  // Einstellungen (Bedienfeld mit ?test): Untergrenze 80 px voreingestellt, untere Leiste unter 900 px Fensterbreite
  var P = { massstab: true, minPx: 80, offBelow: 0, barBelow: 900 };

  var cur = 0, step = 0, lb, stage, img, cap, count, info, Z;

  function build() {
    lb = document.createElement("div");
    lb.className = "lb lb2"; lb.hidden = true; lb.tabIndex = -1;
    lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
    lb.innerHTML =
      '<button class="lb-close" aria-label="Schliessen"></button>' +
      '<button class="lb-prev lb-edge" aria-label="Vorheriges Bild"></button>' +
      '<button class="lb-next lb-edge" aria-label="Nächstes Bild"></button>' +
      '<div class="lb-count lb-count-top"></div>' +
      '<div class="lb2-stage"><img class="lb-img" alt="" draggable="false"></div>' +
      '<div class="lb-caption"></div>' +
      '<div class="lb-bar"><button class="lb-bprev" aria-label="Vorheriges Bild"></button><span class="lb-bcount"></span><button class="lb-bnext" aria-label="Nächstes Bild"></button></div>';
    document.body.appendChild(lb);
    stage = lb.querySelector(".lb2-stage"); img = lb.querySelector(".lb-img");
    cap = lb.querySelector(".lb-caption"); count = lb.querySelector(".lb-count-top");
    lb.querySelector(".lb-close").onclick = close;
    ["lb-prev", "lb-bprev"].forEach(function (c) { lb.querySelector("." + c).onclick = function (e) { e.stopPropagation(); go(-1); }; });
    ["lb-next", "lb-bnext"].forEach(function (c) { lb.querySelector("." + c).onclick = function (e) { e.stopPropagation(); go(1); }; });

    Z = LBZoom(lb, img, function () { return 4 * items[cur].w / img.offsetWidth; });   // höchstens 4-fache Dateigrösse
    // Klick = nächste Stufe; Ziehen (Maus) verschiebt das Bild in Stufe 2
    var drag = null, moved = false;
    img.addEventListener("mousedown", function (e) { if (Z.active()) return; drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop }; moved = false; e.preventDefault(); });
    window.addEventListener("mousemove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      if (stage.classList.contains("pan")) { stage.scrollLeft = drag.sl - dx; stage.scrollTop = drag.st - dy; }
    });
    window.addEventListener("mouseup", function () { drag = null; });
    img.addEventListener("click", function (e) { e.stopPropagation(); if (Z.consumeMoved()) return; if (Z.active()) { Z.reset(); return; } if (moved) { moved = false; return; } next(); });
    stage.addEventListener("click", function (e) { if (e.target === stage) close(); });

    var x0 = null;     // Wischen links/rechts (nicht in Stufe 2, dort verschiebt man das Bild)
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Z.swipeOK() && !Z.active() && !stage.classList.contains("pan") && Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
    });
    if (/[?&]test/.test(location.search)) panel();
  }

  function narrow() { return window.innerWidth < P.barBelow; }

  function sizes(it) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var m = vw < 600 ? 12 : 40;
    var reserve = 60 + (narrow() ? 44 : 0);                 // Platz unten für Bildtext (und Leiste)
    var aw = vw - 2 * m, ah = vh - m - reserve;
    var s1 = Math.min(aw / it.w, ah / it.h, 1);
    var fit = [it.w * s1, it.h * s1];
    var full = [it.w, it.h];
    var hasStep2 = it.w > fit[0] + 1 || it.h > fit[1] + 1;
    var prop = fit;
    if (P.massstab && vw >= P.offBelow) {
      var s = Math.min(1, aw / F.w, ah / F.h), w = it.pw * s, h = it.ph * s, long = Math.max(w, h);
      if (long < P.minPx) { var k = P.minPx / long; w *= k; h *= k; }
      if (w > fit[0] || h > fit[1]) { w = fit[0]; h = fit[1]; }
      prop = [w, h];
    }
    return { prop: prop, fit: fit, full: full, hasStep2: hasStep2 };
  }

  // Stufen dieses Bildes ohne doppelte Grössen: Massstab, so gross wie möglich, 100 % der Datei
  function states(it) {
    var z = sizes(it), list = [{ size: z.prop, pan: false }];
    function add(sz, pan) { var l = list[list.length - 1].size; if (Math.abs(sz[0] - l[0]) > 1.5 || Math.abs(sz[1] - l[1]) > 1.5) list.push({ size: sz, pan: pan }); }
    add(z.fit, false); if (z.hasStep2) add(z.full, true);
    return list;
  }

  function layout() {
    var list = states(items[cur]);
    if (step >= list.length) step = 0;
    var st = list[step], sz = st.size;
    img.style.width = Math.round(sz[0]) + "px"; img.style.height = Math.round(sz[1]) + "px";
    img.className = "lb-img " + (list.length > 1 && step < list.length - 1 ? "zoom-in" : list.length > 1 ? "zoom-out" : "");
    stage.className = "lb2-stage" + (st.pan ? " pan" : "");
    lb.classList.toggle("lb-narrow", narrow());
    if (info) info.textContent = "Stufe " + (step + 1) + " von " + list.length + " | Rahmen " + F.w + "x" + F.h + " | Bild " + Math.round(sz[0]) + "x" + Math.round(sz[1]) + " px | Fenster " + innerWidth + "x" + innerHeight;
  }

  function next() {
    var list = states(items[cur]);
    step = (step + 1) % list.length;
    layout();
    if (list[step].pan) { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2; }
  }

  function show(i) {
    cur = (i + items.length) % items.length; step = 0; Z.reset();
    stage.scrollLeft = 0; stage.scrollTop = 0;
    img.src = items[cur].src; img.alt = items[cur].text;
    cap.textContent = items[cur].text;
    var c = (cur + 1) + " / " + items.length; count.textContent = c; lb.querySelector(".lb-bcount").textContent = c;
    layout();
    [cur + 1, cur - 1].forEach(function (j) { var p = new Image(); p.src = items[(j + items.length) % items.length].src; });
  }
  function go(d) { show(cur + d); }
  function open(i) {
    if (!lb) build();
    lb.hidden = false; document.documentElement.classList.add("lb-open"); show(i);
    lb.focus();
  }
  function close() { lb.hidden = true; document.documentElement.classList.remove("lb-open"); }

  document.addEventListener("keydown", function (e) {
    if (!lb || lb.hidden) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
  });
  window.addEventListener("resize", function () { if (lb && !lb.hidden) layout(); });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".ug-thumb-wrapper");
    if (!t) return;
    var g = gals.indexOf(t.closest(".werk-galerie")); if (g < 0) return;
    var all = [].slice.call(gals[g].querySelectorAll(".ug-thumb-wrapper"));
    var i = all.indexOf(t); if (i >= 0) { e.preventDefault(); items = groups[gi[g]]; open(i + offs[g]); }
  });

  function panel() {
    var d = document.createElement("div"); d.className = "lb-panel";
    d.innerHTML = '<label><input type="checkbox" id="lbm" checked> Massstab</label> ' +
      '<label>Untergrenze lange Seite <input type="number" id="lbmin" value="80" min="0" step="10" style="width:60px"> px</label> ' +
      '<label>Massstab aus unter Fensterbreite <input type="number" id="lbof" value="0" min="0" step="50" style="width:60px"> px</label> ' +
      '<label>Leiste unten unter Fensterbreite <input type="number" id="lbbb" value="900" min="0" step="50" style="width:60px"> px</label> ' +
      '<span id="lbinfo"></span>';
    lb.appendChild(d); info = d.querySelector("#lbinfo");
    d.onclick = function (e) { e.stopPropagation(); };
    d.oninput = function () {
      P.massstab = d.querySelector("#lbm").checked; P.minPx = +d.querySelector("#lbmin").value || 0;
      P.offBelow = +d.querySelector("#lbof").value || 0; P.barBelow = +d.querySelector("#lbbb").value || 0;
      layout();
    };
  }
})();
