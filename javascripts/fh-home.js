/* Fate's Hand TOC extras:
   1. "⌂ Home" link at the top of the table of contents (every page).
   2. Destiny-group cross TOC: on the three Destiny System pages, the TOC
      lists all three chapter H1s with their key H2s; the current page's
      native TOC is nested under its own H1. */
/* Fate's Hand — le menu de la marge droite.

   🔴 CE QUI A ÉTÉ RETIRÉ ICI, ET POURQUOI. Ce fichier portait une table `GROUPS`
      écrite à la main qui doublait l'arborescence du site : chaque page, chacun
      de ses titres, chacune de ses ancres, recopiés. Audit du 2026-09-04 contre
      les ancres du site CONSTRUIT : 12 ancres mortes sur 26 entrées, dont les
      CINQ du groupe Destiny, et un libellé périmé. Rien ne rougissait — une
      ancre morte ne casse pas une page, elle mène ailleurs.

   ⭐ CE QUI LA REMPLACE. `window.FH_NAV`, écrit par `build_nav.py`, dérivé du
      `nav:` de mkdocs.yml et des titres de `docs/`. Aucun nom n'est recopié,
      aucune ancre n'est devinée : un titre Markdown passe par le `slugify` de
      Python-Markdown (celui que MkDocs emploie), un titre HTML porte déjà son
      `id`. Épreuve à la génération : 586 ancres confrontées au site construit,
      zéro introuvable.

   📐 LES RANGS SONT CEUX D'ERIC (2026-09-04) : `R` un menu racine, `B` une page,
      `SB` une page-fille, `SB2` une sous-classe sous sa classe (2026-12-09),
      et les titres d'une page en dessous. ⛔ Un rang dit une
      PROFONDEUR, jamais le nom d'une page.

   ⭐ CE QU'ON VOIT AU PREMIER COUP D'ŒIL : les menus racine, repliés. Seul celui
      où l'on se trouve s'ouvre, et dedans seule la page courante détaille ses
      titres. Eric : « ne présenter au premier coup d'oeil que les menus non
      developpés du dessus, en dessous un détail de ce qui est dans chaque page ». */
(function () {
  var NAV = window.FH_NAV || [];

  function elt(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* La racine du site, lue sur le logo : le livre vit sous /fh-phb/, jamais à
     la racine du domaine. ⛔ Ne pas écrire ce préfixe en dur — il changerait le
     jour d'un domaine propre, et personne ne se souviendrait de ce fichier. */
  function base() {
    var logo = document.querySelector(".md-header__button.md-logo");
    return logo ? logo.href.replace(/[^/]*$/, "") : "/";
  }

  /* Où sommes-nous ? On compare les URL de l'arbre au chemin courant, et on
     garde la PLUS LONGUE qui corresponde : `chapters/classes/` et
     `chapters/classes/sorcerer/` matchent tous deux la seconde. */
  function situer(path) {
    var trouve = null;
    NAV.forEach(function (r) {
      r.pages.forEach(function (p) {
        if (p.url && path.indexOf("/" + p.url) !== -1 && !(trouve && trouve.force))
          if (!trouve || p.url.length > trouve.page.url.length) trouve = {racine: r, page: p, fille: null};
        (p.filles || []).forEach(function (sb) {
          if (sb.url && path.indexOf("/" + sb.url) !== -1)
            if (!trouve || sb.url.length > (trouve.fille ? trouve.fille.url.length : trouve.page.url.length))
              trouve = {racine: r, page: p, fille: sb};
          /* `SB2` : une sous-classe, rangée sous sa classe. Sa page vit hors du
             dossier de la classe (`chapters/moonkeeper/`), donc la règle « la
             plus longue gagne » ne suffit pas : une URL de sous-classe qui
             correspond l'emporte toujours, elle est la plus précise. */
          (sb.filles || []).forEach(function (sb2) {
            if (sb2.url && path.indexOf("/" + sb2.url) !== -1)
              trouve = {racine: r, page: p, fille: sb, petite: sb2, force: true};
          });
        });
      });
    });
    return trouve;
  }

  function listeTitres(url, titres, limite) {
    if (!titres || !titres.length) return null;
    var ul = elt("ul", "md-nav__list fh-group__subs");
    titres.forEach(function (t) {
      if (limite && t.n > limite) return;
      var li = elt("li", "md-nav__item");
      var a = elt("a", "md-nav__link fh-nav__t" + t.n, t.titre);
      a.href = base() + url + "#" + t.ancre;
      li.appendChild(a);
      ul.appendChild(li);
    });
    return ul.children.length ? ul : null;
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.querySelector(".fh-toc")) document.body.classList.add("fh-home-page");

    var logoBtn = document.querySelector(".md-header__button.md-logo");
    if (!document.querySelector(".fh-toc")) {
      var fab = elt("a", "fh-home--fab");
      fab.href = logoBtn ? logoBtn.href : "/";
      fab.setAttribute("aria-label", "Home");
      fab.innerHTML = "&#8962;";
      document.body.appendChild(fab);
    }

    /* ⭐ 2026-12-10 — L'ARBRE A DÉMÉNAGÉ dans fh-sidenav.js (navigation façon
       Omnis : le site à gauche, « On this page » à droite, la même sur toutes
       les pages). Les colonnes de Material sont masquées ; ce fichier ne garde
       que la classe de l'accueil, le ⌂ flottant et le raccourci de recherche. */
  });

  /* Fast rules lookup during play: / and Ctrl/Cmd+K open and focus Material's
     native indexed search. Ignore / while the player is typing in a field. */
  document.addEventListener("keydown", function (event) {
    var tag = event.target && event.target.tagName;
    var isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (event.target && event.target.isContentEditable);
    var slash = event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey;
    var commandK = event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey);
    if (!slash && !commandK) return;

    var toggle = document.getElementById("__search");
    var query = document.querySelector('[data-md-component="search-query"]');
    if (!toggle || !query) return;

    event.preventDefault();
    toggle.checked = true;
    window.setTimeout(function () { query.focus(); }, 0);
  });
})();
