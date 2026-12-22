// Galerie: gleiche Einstellungen wie auf der bestehenden Seite
jQuery(document).ready(function () {
  // Jede Galerie der Seite (class «werk-galerie») einzeln einrichten. Einstellungen kommen aus den data-Attributen:
  // data-zeilenhoehe = Ziel-Zeilenhöhe in px (Standard 150, wie bei der Original-Galerie)
  // data-breite      = feste Breite der Galerie in px (0 = volle Breite)
  // data-abstand     = Abstand zwischen den Bildern in px (Standard 30)
  jQuery(".werk-galerie").each(function () {
    var el = jQuery(this);
    var zeilenhoehe = parseInt(el.attr("data-zeilenhoehe"), 10) || 150;
    var breite = parseInt(el.attr("data-breite"), 10) || 0;
    var abstand = parseInt(el.attr("data-abstand"), 10);
    if (isNaN(abstand)) abstand = 30;
    el.unitegallery({
      gallery_theme: "tiles",
      gallery_width: breite ? breite : "100%",
      gallery_min_width: breite ? breite : 250,

      // Raster: bündige Zeilen, fester Abstand, Zielhöhe pro Zeile
      tiles_type: "justified",
      tiles_justified_space_between: abstand,
      tiles_justified_row_height: zeilenhoehe,

      // Kachel: 1px Rahmen, kein Overlay, keine Icons
      tile_enable_background: false,
      tile_enable_border: true,
      tile_border_width: 1,
      tile_enable_overlay: false,
      tile_enable_icons: false,

      // Klick auf die Kachel: eigene Lightbox (lightbox.js), nicht die von Unite Gallery
      tile_enable_action: false
    });
  });
});

// Lightbox für die Bilder unter den Ausstellungstexten (andere Lightbox als oben: schwarzer, halbtransparenter Hintergrund)
// Jede Ausstellung hat ihre eigene Gruppe (data-gallery im HTML): beim Öffnen blättert man nur durch die Bilder der jeweiligen Ausstellung
var glb = GLightbox({
  selector: ".glightbox",
  descPosition: "bottom",   // Legende unten
  slideEffect: "fade",      // Bilder werden ein- und ausgeblendet statt hereingeschoben ('slide' = schieben)
  openEffect: "fade",
  closeEffect: "fade",
  loop: false,
  touchNavigation: true,
  closeOnOutsideClick: true
});

// Zähler («3 / 37»), dezent und zentriert: unter dem Untertitel, wenn es einen gibt, sonst direkt unter dem Bild.
// Zählt nur die Bilder der geöffneten Ausstellung.
function glbZaehler() {
  var inner = document.querySelector(".glightbox-container .gslide.current .gslide-inner-content");
  if (!inner) return;
  document.querySelectorAll(".glb-zaehler").forEach(function (e) { e.remove(); });
  var z = document.createElement("div");
  z.className = "glb-zaehler";
  z.textContent = (glb.getActiveSlideIndex() + 1) + " / " + glb.elements.length;
  var desc = inner.querySelector(".gslide-description");
  if (desc && desc.textContent.trim()) {
    desc.appendChild(z);                       // mit Untertitel: unter dem Untertitel
    glb.resize();                              // Bildhöhe neu berechnen, damit der Zähler noch Platz hat
  } else {
    z.className += " ohne-text";               // ohne Untertitel: direkt unter dem Bild (positioniert per CSS)
    var media = inner.querySelector(".gslide-media");
    (media || inner).appendChild(z);
  }
}
glb.on("open", glbZaehler);
glb.on("slide_changed", glbZaehler);
