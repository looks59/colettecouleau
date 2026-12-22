// Menü-Knopf auf kleinen Bildschirmen: öffnet und schliesst die Liste (Symbol wird per CSS zum X)
(function () {
  var btn = document.querySelector(".menu-toggle");
  var nav = document.getElementById("menu");
  function setOpen(open) {
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open);
  }
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    setOpen(!nav.classList.contains("open"));
  });
  // schliessen: Klick neben das Menü, Esc-Taste oder Fenster wieder breiter als 800 px
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  window.matchMedia("(min-width: 801px)").addEventListener("change", function () { setOpen(false); });
})();
