/* La règle de couleur de la fiche FH. Une seule teinte par personnage : elle colore les cadres, l'onglet
   actif et le bouton du dé, jamais l'intérieur des cases. Chaque teinte vient avec son fond, de jour et de nuit.
   La Destinée garde son cadre d'or dans toutes les teintes. Tous les tracés sont faits ici, en SVG. */
(function () {
  var TONS = { //        cadre     fond           cadre     fond
    Bronze:    { jour: ["#8c6638", "#fbf8f1"], nuit: ["#b98d5a", "#13171a"] },
    Verdigris: { jour: ["#2e6962", "#faf8f2"], nuit: ["#74aa9e", "#17161a"] },
    Garnet:    { jour: ["#8b3238", "#fcf9f5"], nuit: ["#b85c5e", "#15191c"] },
    Slate:     { jour: ["#4a6176", "#f9f9f7"], nuit: ["#8fa5b9", "#17181a"] },
    Amethyst:  { jour: ["#6a4a86", "#fbf9fa"], nuit: ["#a589c4", "#14161b"] }
  };
  var OR = { jour: ["#b98a2c", "#94691a"], nuit: ["#c6a15a", "#d2ae66"] }, ENCRE = "#14181b";
  var r = document.documentElement, sys = matchMedia("(prefers-color-scheme: dark)"), choix = null, ton = "Bronze";
  var uri = function (w, h, corps) { return "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "' viewBox='0 0 " + w + " " + h + "' preserveAspectRatio='none'>" + corps + "</svg>") + "\")"; };
  var trait = function (d, c, e, f, o) { return "<path d='" + d + "' fill='" + (f || "none") + "' stroke='" + c + "' stroke-width='" + e + "'" + (o ? " stroke-opacity='" + o + "'" : "") + " stroke-linejoin='round'/>"; };
  /* le cadre : coins creusés comme une carte de tarot, un trait, un filet, un losange dans chaque creux */
  function cadre(c, simple) {
    var l = function (x, y) { return "<path d='M" + x + " " + (y - 5) + "l5 5l-5 5l-5-5z' fill='" + c + "'/>"; };
    return uri(120, 120, trait("M22 2H98A20 20 0 0 0 118 22V98A20 20 0 0 0 98 118H22A20 20 0 0 0 2 98V22A20 20 0 0 0 22 2Z", c, 3.2)
      + trait("M30 9.5H90A28.5 28.5 0 0 0 110.5 30V90A28.5 28.5 0 0 0 90 110.5H30A28.5 28.5 0 0 0 9.5 90V30A28.5 28.5 0 0 0 30 9.5Z", c, 1.5, 0, .55)
      + (simple ? "" : l(7, 7) + l(113, 7) + l(7, 113) + l(113, 113)));
  }
  /* l'initiative et l'armure : deux silhouettes au même trait, à la taille exacte des autres cases */
  function hexagone(c, f) { return uri(132, 172, trait("M66 3L129 37V135L66 169L3 135V37Z", c, 3, f) + trait("M66 11.5L121.5 41.5V130.5L66 160.5L10.5 130.5V41.5Z", c, 1.5, 0, .55)); }
  function ecu(c, f) { return uri(132, 172, trait("M18 3H114A15 15 0 0 0 129 18V92C129 130 103 155 66 169C29 155 3 130 3 92V18A15 15 0 0 0 18 3Z", c, 3, f) + trait("M24.5 10.5H107.5A23 23 0 0 0 121.5 24.5V92C121.5 125 99 147.5 66 160.5C33 147.5 10.5 125 10.5 92V24.5A23 23 0 0 0 24.5 10.5Z", c, 1.5, 0, .55)); }

  function peindre() {
    var t = choix || r.getAttribute("data-theme") || (sys.matches ? "dark" : "light"), lum = t === "dark" ? "nuit" : "jour", p = TONS[ton][lum], s = r.style, voile = p[1] + (lum === "nuit" ? "e6" : "ee");
    if (r.getAttribute("data-lum") !== lum) r.setAttribute("data-lum", lum);
    s.setProperty("--a", p[0]); s.setProperty("--fond", p[1]); s.setProperty("--voile", voile); s.setProperty("--a-nuit", TONS[ton].nuit[0]);
    s.setProperty("--cadre", cadre(p[0])); s.setProperty("--cadre-s", cadre(p[0], 1)); s.setProperty("--cadre-or", cadre(OR[lum][0])); s.setProperty("--cadre-nuit", cadre(TONS[ton].nuit[0])); s.setProperty("--hexa", hexagone(p[0], voile)); s.setProperty("--ecu", ecu(p[0], voile));
    s.setProperty("--or", OR[lum][0]); s.setProperty("--or-t", OR[lum][1]); s.setProperty("--noir", ENCRE);
  }
  window.fhLum = { get: function () { return choix; }, set: function (v) { choix = v; peindre(); }, flip: function () { choix = r.getAttribute("data-lum") === "nuit" ? "light" : "dark"; peindre(); } };
  window.fhTon = { liste: Object.keys(TONS), get: function () { return ton; }, set: function (v) { if (TONS[v]) { ton = v; peindre(); } }, couleur: function (v) { return TONS[v][r.getAttribute("data-lum")][0]; } };
  peindre();
  sys.addEventListener("change", peindre);
  new MutationObserver(peindre).observe(r, { attributes: true, attributeFilter: ["data-theme"] });
})();
