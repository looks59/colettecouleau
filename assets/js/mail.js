// E-Mail-Adresse zusammensetzen: im HTML steht sie nur in Teilen (data-u = Name, data-d = Domain, data-s = Betreff).
// Erst hier entsteht die ganze Adresse samt Link. Das hält einfache Adress-Sammler ab.
document.querySelectorAll("a.mail").forEach(function (a) {
  var adresse = a.getAttribute("data-u") + "@" + a.getAttribute("data-d");
  var betreff = a.getAttribute("data-s");
  a.setAttribute("href", "mailto:" + adresse + (betreff ? "?subject=" + encodeURIComponent(betreff) : ""));
  a.textContent = adresse;
});
