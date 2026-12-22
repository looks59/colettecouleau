// Lightbox für die Galerie oben (Typ A) – Testversion
// Ansicht 1: Bilder im Massstab zueinander (unsichtbarer Rahmen = grösstes Werk). Klick: Bild so gross wie möglich (höchstens Dateigrösse). Mausrad / zwei Finger: stufenlos bis 4-fache Dateigrösse (lbzoom.js).
(function () {
  if (window.LBV === 2) return;            // Variante 2 ist aktiv (Adresse mit ?v=2)
  // Mehrere Galerien auf einer Seite möglich (class «werk-galerie»); jede blättert nur durch ihre eigenen Bilder
  var gals = [].slice.call(document.querySelectorAll(".werk-galerie"));
  if (!gals.length) return;
  var gal = gals[0];

  // Bilddaten lesen, bevor Unite Gallery die <img> umbaut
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

  // Unsichtbarer Rahmen: mindestens die Vorgabe (grösstes Werk der Website), sonst das grösste Bild dieser Galerie
  var r = (gal.getAttribute("data-rahmen") || "0x0").split("x");
  var F = { w: +r[0], h: +r[1] };
  groups.forEach(function (g) { g.forEach(function (it) { F.w = Math.max(F.w, it.pw); F.h = Math.max(F.h, it.ph); }); });

  // Einstellungen zum Ausprobieren (Bedienfeld mit ?test in der Adresse)
  var P = { massstab: true, minPx: 0, offBelow: 0 };

  var cur = 0, zoomed = false, lb, img, cap, count, info, Z;

  function build() {
    lb = document.createElement("div");
    lb.className = "lb"; lb.hidden = true;
    lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
    lb.innerHTML =
      '<button class="lb-close" aria-label="Schliessen"></button>' +
      '<button class="lb-prev" aria-label="Vorheriges Bild"></button>' +
      '<button class="lb-next" aria-label="Nächstes Bild"></button>' +
      '<div class="lb-count"></div>' +
      '<div class="lb-stage"><img class="lb-img" alt=""></div>' +
      '<div class="lb-caption"></div>';
    document.body.appendChild(lb);
    img = lb.querySelector(".lb-img"); cap = lb.querySelector(".lb-caption"); count = lb.querySelector(".lb-count");
    lb.querySelector(".lb-close").onclick = close;
    lb.querySelector(".lb-prev").onclick = function (e) { e.stopPropagation(); go(-1); };
    lb.querySelector(".lb-next").onclick = function (e) { e.stopPropagation(); go(1); };
    Z = LBZoom(lb, img, function () { return 4 * items[cur].w / img.offsetWidth; });   // höchstens 4-fache Dateigrösse
    img.onclick = function (e) {
      e.stopPropagation();
      if (Z.consumeMoved()) return;
      if (Z.active()) { Z.reset(); return; }                // Klick im Zoom: zurück zur Grundansicht
      zoomed = !zoomed; layout();
    };
    lb.querySelector(".lb-stage").onclick = close;       // Klick neben das Bild schliesst
    var x0 = null;
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Z.swipeOK() && !Z.active() && Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
    });
    if (/[?&]test/.test(location.search)) panel();
  }

  // Grösse des Bildes berechnen
  function size(it) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var m = vw < 600 ? 12 : 40, capH = 60;
    var aw = vw - 2 * m, ah = vh - m - capH;
    var s1 = Math.min(aw / it.w, ah / it.h, 1);            // so gross wie möglich, nie über Dateigrösse (darüber hinaus zoomt das Mausrad)
    var fit = [it.w * s1, it.h * s1];
    if (zoomed || !P.massstab || vw < P.offBelow) return fit;
    var s = Math.min(1, aw / F.w, ah / F.h);                // Verkleinerung des ganzen Rahmens
    var w = it.pw * s, h = it.ph * s;
    var long = Math.max(w, h);
    if (long < P.minPx) { var k = P.minPx / long; w *= k; h *= k; }   // Untergrenze für kleine Werke
    if (w > fit[0] || h > fit[1]) { w = fit[0]; h = fit[1]; }          // nie grösser als der Zoom
    return [w, h];
  }

  function layout() {
    var it = items[cur], sz = size(it);
    img.style.width = Math.round(sz[0]) + "px"; img.style.height = Math.round(sz[1]) + "px";
    img.className = "lb-img " + (zoomed ? "zoom-out" : "zoom-in");
    if (info) info.textContent = "Rahmen " + F.w + "x" + F.h + " | Bild " + Math.round(sz[0]) + "x" + Math.round(sz[1]) + " px | Fenster " + innerWidth + "x" + innerHeight;
  }

  function show(i) {
    cur = (i + items.length) % items.length; zoomed = false; Z.reset();
    img.src = items[cur].src; img.alt = items[cur].text;
    cap.textContent = items[cur].text; count.textContent = (cur + 1) + " / " + items.length;
    layout();
    [cur + 1, cur - 1].forEach(function (j) { var p = new Image(); p.src = items[(j + items.length) % items.length].src; });
  }
  function go(d) { show(cur + d); }
  function open(i) {
    if (!lb) build();
    lb.hidden = false; document.documentElement.classList.add("lb-open"); show(i);
    lb.querySelector(".lb-close").focus();
  }
  function close() { lb.hidden = true; document.documentElement.classList.remove("lb-open"); }

  document.addEventListener("keydown", function (e) {
    if (!lb || lb.hidden) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
  });
  window.addEventListener("resize", function () { if (lb && !lb.hidden) layout(); });

  // Klick auf eine Kachel der Galerie (Unite Gallery baut die Kacheln in derselben Reihenfolge)
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".ug-thumb-wrapper");
    if (!t) return;
    var g = gals.indexOf(t.closest(".werk-galerie")); if (g < 0) return;
    var all = [].slice.call(gals[g].querySelectorAll(".ug-thumb-wrapper"));
    var i = all.indexOf(t); if (i >= 0) { e.preventDefault(); items = groups[gi[g]]; open(i + offs[g]); }
  });

  // Bedienfeld zum Ausprobieren
  function panel() {
    var d = document.createElement("div"); d.className = "lb-panel";
    d.innerHTML = '<label><input type="checkbox" id="lbm" checked> Massstab</label> ' +
      '<label>Untergrenze lange Seite <input type="number" id="lbmin" value="0" min="0" step="20" style="width:70px"> px</label> ' +
      '<label>Massstab aus unter Fensterbreite <input type="number" id="lbof" value="0" min="0" step="50" style="width:70px"> px</label> ' +
      '<span id="lbinfo"></span>';
    lb.appendChild(d); info = d.querySelector("#lbinfo");
    d.onclick = function (e) { e.stopPropagation(); };
    d.oninput = function () {
      P.massstab = d.querySelector("#lbm").checked; P.minPx = +d.querySelector("#lbmin").value || 0; P.offBelow = +d.querySelector("#lbof").value || 0;
      layout();
    };
  }
})();
