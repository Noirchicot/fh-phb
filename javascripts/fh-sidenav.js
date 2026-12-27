/* Fate's Hand — la navigation latérale, la même sur tout le site.

   ⭐ MODÈLE : Omnis (rules.omnisgm.com). Eric, 2026-12-10 : « standardise la
      navigation au niveau latéral de la même manière qu'Omnis, à part le
      builder. Que partout on puisse naviguer de manière fluide. »

   📐 CE QUE ÇA POSE, sur chaque page (MkDocs ou page autonome) :
      • à GAUCHE, « Sections » : l'arbre du site (window.FH_NAV, écrit par
        build_nav.py). Menus racine repliables, pages, pages-filles (espèces,
        classes) et les sous-classes FH un rang sous leur classe. La page
        courante est marquée ; son menu s'ouvre seul.
      • à DROITE, « On this page » : les titres h2 / h3 lus dans la PAGE ELLE-
        MÊME (pas dans FH_NAV : ce qu'on lit est ce qui est là). Chaque h2 se
        déplie sur ses h3 ; le titre en cours s'allume pendant le défilement
        (scrollspy) et sa section s'ouvre.
      • sous le texte, ← page précédente / page suivante →, dans l'ordre du menu.
      • en dessous de 1280 px la colonne de droite devient un tiroir ; en
        dessous de 1000 px les deux deviennent des tiroirs, ouverts par une barre
        « Sections · On this page » collée sous l'en-tête.

   ⛔ PAS SUR LE BUILDER (skill-builder.html) : la page ne charge pas ce script.
   ⛔ Les pages-outils (accueil, lanceur de caracs, inventaire…) passent
      `data-fhsn="drawer"` sur <body> ou <html> : pas de colonnes fixes, seulement
      la barre et ses deux tiroirs, pour ne pas écraser leur mise en page.

   ⭐ La racine du site se lit sur l'URL de CE script : il vit toujours dans
      `javascripts/`. Rien d'écrit en dur, ni /fh-phb/ ni le domaine. */
(function () {
  "use strict";
  if (window.__fhsn) return;
  window.__fhsn = true;

  var NAV = window.FH_NAV || [];
  var SCRIPT = document.currentScript && document.currentScript.src;
  var BASE = SCRIPT ? SCRIPT.replace(/javascripts\/fh-sidenav\.js.*$/, "") : "/";
  var BASE_PATH = new URL(BASE, location.href).pathname;

  /* Les pages autonomes et les redirections : le menu pointe DIRECTEMENT sur la
     vraie page (pas de détour par une page qui redirige), et une page autonome
     sait à quelle entrée du menu elle appartient. */
  var ALIAS = {
    "chapters/dark-rituals/": "dark-rituals.html",
    "soulforge/": "soulforge-workshop.html",
    "dice-roller/": "stat-roller.html",
    "inventory/": "party-inventory.html",
    "builder/": "skill-builder.html",
    "player/": "characters/"
  };
  /* ⛔ Les outils du Player Companion (stat-roller, party-inventory,
     soulforge-tool) et le builder ont leur propre barre d'outils : ils ne
     chargent pas ce script (Eric : « à part le builder »). */
  var CHEZ = {              /* page autonome -> entrée du menu qui la porte */
    "dark-rituals.html": "chapters/dark-rituals/",
    "soulforge-workshop.html": "soulforge/",
    "tarot.html": "chapters/fates-hand-mechanic/",
    "chapters/major-arcana/": "chapters/fates-hand-mechanic/"
  };
  var PREFIXE = { "chapters/arcana/": "chapters/fates-hand-mechanic/" };  /* les 22 fiches d'Arcane */

  function href(url) {
    if (/^https?:/.test(url)) return url;
    return BASE + (ALIAS[url] || url);
  }
  function elt(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  var store = {
    get: function (k) { try { return JSON.parse(sessionStorage.getItem("fhsn:" + k)); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem("fhsn:" + k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ── où sommes-nous ? ───────────────────────────────────────────────── */
  var rel = location.pathname.indexOf(BASE_PATH) === 0 ? location.pathname.slice(BASE_PATH.length) : location.pathname.replace(/^\//, "");
  rel = rel.replace(/index\.html$/, "");
  var ICI = CHEZ[rel] || rel;
  Object.keys(PREFIXE).forEach(function (k) { if (rel.indexOf(k) === 0) ICI = PREFIXE[k]; });

  /* L'arbre à plat, dans l'ordre du menu : sert au « où suis-je », au fil
     d'Ariane et aux liens précédent / suivant. */
  var PLAT = [];
  NAV.forEach(function (r) {
    r.pages.forEach(function (p) {
      PLAT.push({ n: p, r: r, chemin: [r, p] });
      (p.filles || []).forEach(function (sb) {
        PLAT.push({ n: sb, r: r, chemin: [r, p, sb] });
        (sb.filles || []).forEach(function (sb2) { PLAT.push({ n: sb2, r: r, chemin: [r, p, sb, sb2] }); });
      });
    });
  });
  var COURANT = null;
  PLAT.forEach(function (x) { if (x.n.url === ICI || (x.n.url === "" && ICI === "")) COURANT = x; });
  /* une page hors menu (les sous-pages de la Bible…) : l'entrée dont l'URL est
     le plus long préfixe de la sienne la porte. */
  var EXACT = !!COURANT && ICI === rel;
  if (!COURANT && rel) PLAT.forEach(function (x) {
    if (x.n.url && !/^https?:/.test(x.n.url) && rel.indexOf(x.n.url) === 0 && (!COURANT || x.n.url.length > COURANT.n.url.length)) COURANT = x;
  });
  var surChemin = function (n) { return !!COURANT && COURANT.chemin.indexOf(n) !== -1; };

  /* ── chevron ────────────────────────────────────────────────────────── */
  function chevron(ouvert, label) {
    var b = elt("button", "fhsn-chev");
    b.type = "button";
    b.setAttribute("aria-expanded", ouvert ? "true" : "false");
    b.setAttribute("aria-label", (ouvert ? "Collapse " : "Expand ") + label);
    b.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return b;
  }
  function brancher(li, b, cle) {
    b.addEventListener("click", function () {
      var ouvert = !li.classList.contains("is-open");
      li.classList.toggle("is-open", ouvert);
      b.setAttribute("aria-expanded", ouvert ? "true" : "false");
      if (cle) { var o = store.get("open") || {}; o[cle] = ouvert; store.set("open", o); }
    });
  }
  function ouvertPar(cle, defaut) {
    var o = store.get("open") || {};
    return cle in o ? o[cle] : defaut;
  }

  /* ── GAUCHE : l'arbre du site ───────────────────────────────────────── */
  function lienPage(n, cls) {
    var a = elt("a", "fhsn-link " + (cls || ""), n.titre);
    a.href = href(n.url);
    if (/^https?:/.test(n.url)) { a.target = "_blank"; a.rel = "noopener"; a.textContent = n.titre + " ↗"; }
    if (COURANT && COURANT.n === n) { a.classList.add("is-current"); a.setAttribute("aria-current", "page"); }
    return a;
  }
  function noeud(n, niveau) {
    var li = elt("li", "fhsn-item fhsn-l" + niveau);
    var ligne = elt("div", "fhsn-row");
    ligne.appendChild(lienPage(n));
    li.appendChild(ligne);
    var enfants = n.filles || [];
    if (enfants.length) {
      var ouvert = ouvertPar(n.url, surChemin(n) || niveau >= 3);
      li.classList.add("has-kids");
      if (ouvert) li.classList.add("is-open");
      var b = chevron(ouvert, n.titre);
      ligne.insertBefore(b, ligne.firstChild);
      brancher(li, b, n.url);
      var ul = elt("ul", "fhsn-list");
      enfants.forEach(function (c) { ul.appendChild(noeud(c, niveau + 1)); });
      li.appendChild(ul);
    }
    if (surChemin(n)) li.classList.add("on-path");
    return li;
  }
  function arbre() {
    var nav = elt("nav", "fhsn-tree");
    nav.setAttribute("aria-label", "Sections");
    var accueil = elt("a", "fhsn-home", "Fate's Hand");
    accueil.href = BASE;
    accueil.insertAdjacentHTML("afterbegin", '<span aria-hidden="true">⌂</span> ');
    if (!document.querySelector(".md-header, .fh-masthead")) nav.appendChild(accueil);
    var ul = elt("ul", "fhsn-list fhsn-roots");
    NAV.forEach(function (r) {
      if (!r.pages.length) return;
      var seule = r.pages.length === 1 && !(r.pages[0].filles || []).length && r.pages[0].titre === r.titre;
      if (seule) {                          /* Welcome, Rules Reference, SRD : un lien, pas un menu */
        var li1 = elt("li", "fhsn-root fhsn-root--solo");
        li1.appendChild(lienPage(r.pages[0], "fhsn-root__h"));
        ul.appendChild(li1);
        return;
      }
      var ici = !!COURANT && COURANT.r === r;
      var li = elt("li", "fhsn-root" + (ici ? " on-path" : ""));
      var ouvert = ouvertPar("R:" + r.titre, ici);
      if (ouvert) li.classList.add("is-open");
      var h = elt("button", "fhsn-root__h");
      h.type = "button";
      h.setAttribute("aria-expanded", ouvert ? "true" : "false");
      h.innerHTML = '<svg class="fhsn-chev__i" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      h.appendChild(document.createTextNode(r.titre));
      brancher(li, h, "R:" + r.titre);
      li.appendChild(h);
      var sous = elt("ul", "fhsn-list");
      r.pages.forEach(function (p) { sous.appendChild(noeud(p, 1)); });
      li.appendChild(sous);
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    return nav;
  }

  /* ── DROITE : les titres de la page ─────────────────────────────────── */
  function zone() {
    return document.querySelector("article.md-content__inner") || document.querySelector("main") || document.body;
  }
  function visible(e) { return !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length); }
  function slug(t) {
    return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-");
  }
  /* L'ancre d'un titre : la sienne, sinon celle de la section qu'il ouvre (les
     pages autonomes posent l'id sur <section>/<article>), sinon une ancre tirée
     du texte — et on la POSE, pour que le lien et la barre d'adresse la
     retrouvent. « Des ancres partout. » */
  function ancre(h) {
    if (h.id) return h.id;
    var p = h.parentElement;
    if (p && p.id && !p.classList.contains("view") && p.querySelector("h2,h3") === h) return p.id;
    var s = slug(h.textContent || ""), s0 = s, k = 2;
    if (!s) return null;
    while (document.getElementById(s)) s = s0 + "-" + k++;
    h.id = s;
    return s;
  }
  function texte(h) {
    var c = h.cloneNode(true);
    c.querySelectorAll(".headerlink, .fhsn-anchor, .num, .badge").forEach(function (x) { x.remove(); });
    return (c.textContent || "").replace(/\s+/g, " ").trim();
  }
  function titres() {
    var z = zone(), out = [];
    z.querySelectorAll("h2, h3").forEach(function (h) {
      if (h.closest(".fhsn, .fh-cd-root, .fhn, [hidden], dialog, .md-sidebar")) return;
      if (!visible(h)) return;
      var a = ancre(h), t = texte(h);
      if (!a || !t) return;
      out.push({ el: h, n: h.tagName === "H2" ? 2 : 3, id: a, t: t });
    });
    /* une page sans h2 (que des h3) : les h3 deviennent le premier rang */
    if (out.length && !out.some(function (x) { return x.n === 2; })) out.forEach(function (x) { x.n = 2; });
    return out;
  }

  var TOC = null, spy = [];
  function construireToc() {
    var boite = elt("nav", "fhsn-toc");
    boite.setAttribute("aria-label", "On this page");
    boite.appendChild(elt("p", "fhsn-cap", "On this page"));

    /* Les pages à onglets (Dark Rituals, Workshop) : les onglets sont le premier
       rang, et seul l'onglet ouvert détaille ses titres. */
    var onglets = Array.prototype.slice.call(document.querySelectorAll("nav.tabs a[href^='#']"));
    var liste = titres();
    var ul = elt("ul", "fhsn-list");
    spy = [];

    function groupe(t, enfants, ouvertDefaut, cle) {
      var li = elt("li", "fhsn-item fhsn-t2");
      var ligne = elt("div", "fhsn-row");
      var a = elt("a", "fhsn-link", t.t);
      a.href = "#" + t.id;
      ligne.appendChild(a);
      li.appendChild(ligne);
      if (t.el) spy.push({ el: t.el, a: a, li: li });
      if (enfants && enfants.length) {
        li.classList.add("has-kids");
        var b = chevron(ouvertDefaut, t.t);
        if (ouvertDefaut) li.classList.add("is-open");
        ligne.insertBefore(b, ligne.firstChild);
        b.addEventListener("click", function () {
          var o = !li.classList.contains("is-open");
          li.classList.toggle("is-open", o);
          li.dataset.manual = o ? "open" : "shut";
          b.setAttribute("aria-expanded", o ? "true" : "false");
        });
        var sous = elt("ul", "fhsn-list");
        enfants.forEach(function (c) {
          var l3 = elt("li", "fhsn-item fhsn-t3");
          var a3 = elt("a", "fhsn-link", c.t);
          a3.href = "#" + c.id;
          l3.appendChild(a3);
          sous.appendChild(l3);
          if (c.el) spy.push({ el: c.el, a: a3, li: li });
        });
        li.appendChild(sous);
      }
      return li;
    }

    function arbreTitres(liste) {
      var frag = [], cur = null;
      liste.forEach(function (x) {
        if (x.n === 2 || !cur) { cur = { t: x, kids: [] }; frag.push(cur); if (x.n !== 2) return; }
        else cur.kids.push(x);
      });
      return frag;
    }

    if (onglets.length) {
      var actif = onglets.filter(function (a) { return a.getAttribute("aria-current") === "page" || a.classList.contains("on") || a.getAttribute("aria-selected") === "true"; })[0] || onglets[0];
      onglets.forEach(function (o) {
        var id = o.getAttribute("href").slice(1);
        var t = { t: o.textContent.trim(), id: id, el: null };
        var kids = o === actif ? liste.filter(function (x) { return x.t.toLowerCase() !== t.t.toLowerCase(); }) : [];
        var li = groupe(t, kids, o === actif);
        li.classList.add("fhsn-tab");
        if (o === actif) li.classList.add("is-tab");
        ul.appendChild(li);
      });
    } else {
      arbreTitres(liste).forEach(function (g) { ul.appendChild(groupe(g.t, g.kids, false)); });
    }
    if (!ul.children.length) return null;
    boite.appendChild(ul);

    var haut = elt("a", "fhsn-top", "↑ Back to top");
    haut.href = "#";
    haut.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: doux() }); history.replaceState(null, "", location.pathname + location.search); });
    boite.appendChild(haut);
    return boite;
  }

  function doux() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; }
  function decalage() {
    var h = document.querySelector(".md-header, .fh-masthead");
    var bar = document.querySelector(".fhsn-bar");
    var y = (h ? h.getBoundingClientRect().height : 0);
    if (bar && getComputedStyle(bar).display !== "none") y += bar.getBoundingClientRect().height;
    var tabs = document.querySelector(".fh-wsnav");
    return y + 16 + (tabs ? tabs.offsetHeight : 0);
  }

  /* scrollspy : le dernier titre passé sous l'en-tête est « le titre en cours ». */
  var tick = false;
  function suivre() {
    tick = false;
    if (!spy.length) return;
    var lim = decalage() + 40, actif = null;
    for (var i = 0; i < spy.length; i++) {
      if (spy[i].el.getBoundingClientRect().top <= lim) actif = spy[i]; else break;
    }
    if (!actif && window.scrollY < 40) actif = null;
    if ((window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 4) actif = spy[spy.length - 1];
    spy.forEach(function (s) {
      var on = s === actif;
      s.a.classList.toggle("is-active", on);
      if (on) s.a.setAttribute("aria-current", "location"); else s.a.removeAttribute("aria-current");
    });
    TOC && TOC.querySelectorAll(".fhsn-t2.has-kids").forEach(function (li) {
      if (li.classList.contains("fhsn-tab")) return;
      var dedans = !!actif && actif.li === li;
      li.classList.toggle("is-live", dedans);
      if (li.dataset.manual) return;
      li.classList.toggle("is-open", dedans);
      var b = li.querySelector(".fhsn-chev");
      if (b) b.setAttribute("aria-expanded", dedans ? "true" : "false");
    });
    if (actif) garderVisible(actif.a);
  }
  function garderVisible(a) {
    var p = a.closest(".fhsn-panel__body");
    if (!p || p.scrollHeight <= p.clientHeight) return;
    var r = a.getBoundingClientRect(), q = p.getBoundingClientRect();
    if (r.top < q.top + 30) p.scrollTop -= (q.top + 30 - r.top);
    else if (r.bottom > q.bottom - 30) p.scrollTop += (r.bottom - q.bottom + 30);
  }
  function surDefilement() { if (!tick) { tick = true; requestAnimationFrame(suivre); } }

  /* ── un clic sur une ancre de la page : glisser, pas sauter ─────────── */
  function versAncre(e) {
    var a = e.target.closest && e.target.closest("a[href^='#']");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = decodeURIComponent(a.getAttribute("href").slice(1));
    if (!id) return;
    if (a.closest("nav.tabs") || (a.closest(".fhsn-tab") && !a.closest(".fhsn-t3"))) { fermer(); return; }  /* l'onglet garde sa propre route */
    var cible = document.getElementById(id);
    if (!cible || !visible(cible)) { fermer(); return; }      /* titre d'un autre onglet : la page route elle-même */
    e.preventDefault();
    fermer();
    var y = cible.getBoundingClientRect().top + window.scrollY - decalage() + 8;
    window.scrollTo({ top: y, behavior: doux() });
    history.pushState(null, "", "#" + id);
  }

  /* ── précédent / suivant ─────────────────────────────────────────── */
  function voisins() {
    if (!COURANT) return null;
    var pages = PLAT.filter(function (x) { return x.n.url && !/^https?:/.test(x.n.url) && x.n.url !== "builder/"; });
    if (!EXACT && ALIAS[COURANT.n.url] !== rel) return null;   /* tarot.html, une fiche d'Arcane : une page à part, pas un pas du livre */
    var i = pages.indexOf(COURANT);
    if (i === -1) return null;
    var box = elt("nav", "fhsn-pager");
    box.setAttribute("aria-label", "Previous and next page");
    [[pages[i - 1], "prev", "← Previous"], [pages[i + 1], "next", "Next →"]].forEach(function (x) {
      if (!x[0]) { box.appendChild(elt("span", "fhsn-pager__gap")); return; }
      var a = elt("a", "fhsn-pager__" + x[1]);
      a.href = href(x[0].n.url);
      a.appendChild(elt("small", null, x[2]));
      a.appendChild(elt("span", null, x[0].n.titre));
      box.appendChild(a);
    });
    return box;
  }
  function filAriane() {
    if (!COURANT || COURANT.chemin.length < 2) return null;
    var ch = COURANT.chemin.slice(0, -1);
    if (ch.length === 2 && ch[1].titre === ch[0].titre) ch = [ch[0]];
    var nav = elt("nav", "fhsn-crumbs");
    nav.setAttribute("aria-label", "Breadcrumb");
    var a0 = elt("a", null, "Home"); a0.href = BASE; nav.appendChild(a0);
    ch.forEach(function (n, k) {
      nav.appendChild(elt("span", "fhsn-crumbs__sep", "·"));
      if (k === 0 || !n.url) nav.appendChild(elt("span", null, n.titre));
      else { var a = elt("a", null, n.titre); a.href = href(n.url); nav.appendChild(a); }
    });
    return nav;
  }

  /* ── panneaux et tiroirs ─────────────────────────────────────────── */
  var gauche, droite, voile;
  function panneau(cote, titre, corps) {
    var p = elt("aside", "fhsn fhsn-panel fhsn-panel--" + cote);
    p.id = "fhsn-" + cote;
    p.setAttribute("aria-label", titre);
    var tete = elt("div", "fhsn-panel__head");
    tete.appendChild(elt("span", "fhsn-panel__title", titre));
    var x = elt("button", "fhsn-panel__close", "×");
    x.type = "button"; x.setAttribute("aria-label", "Close " + titre);
    x.addEventListener("click", fermer);
    tete.appendChild(x);
    p.appendChild(tete);
    var b = elt("div", "fhsn-panel__body");
    b.appendChild(corps);
    p.appendChild(b);
    return p;
  }
  function ouvrir(cote) {
    var p = cote === "left" ? gauche : droite;
    if (!p) return;
    var deja = p.classList.contains("is-drawer-open");
    fermer();
    if (deja) return;
    p.classList.add("is-drawer-open");
    document.documentElement.classList.add("fhsn-drawer-open");
    document.querySelectorAll(".fhsn-bar [data-open='" + cote + "']").forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
    var c = p.querySelector(".is-current, .is-active");
    if (c) setTimeout(function () { c.scrollIntoView({ block: "center" }); }, 30);
  }
  function fermer() {
    [gauche, droite].forEach(function (p) { p && p.classList.remove("is-drawer-open"); });
    document.documentElement.classList.remove("fhsn-drawer-open");
    document.querySelectorAll(".fhsn-bar [data-open]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  }

  function poser() {
    var html = document.documentElement, body = document.body;
    var mode = body.getAttribute("data-fhsn") || html.getAttribute("data-fhsn") ||
               (document.querySelector(".fhn, .fh-toc") ? "drawer" : "full");
    var material = !!document.querySelector(".md-header");
    html.classList.add("fhsn-on", "fhsn-" + mode, material ? "fhsn-md" : "fhsn-solo");

    var brand = document.querySelector(".md-header__title .md-header__ellipsis");
    if (brand) {
      var home = elt("a", "fh-brand", "Fate’s Hand — Player’s Handbook");
      home.href = BASE;
      brand.replaceChildren(home);
    }
    var details = document.getElementById("forge-context");
    var label = details ? "Details" : "On this page";
    gauche = panneau("left", "Sections", arbre());
    TOC = details || (mode === "full" ? construireToc() : null);
    droite = TOC ? panneau("right", label, TOC) : null;
    if (!droite) html.classList.add("fhsn-no-toc");
    voile = elt("div", "fhsn-veil");
    voile.addEventListener("click", fermer);

    /* la barre (tiroirs) */
    var bar = elt("div", "fhsn fhsn-bar");
    var bS = elt("button", "fhsn-bar__btn fhsn-bar__btn--left");
    bS.type = "button"; bS.dataset.open = "left"; bS.setAttribute("aria-controls", "fhsn-left"); bS.setAttribute("aria-expanded", "false");
    bS.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>Sections</span>';
    bar.appendChild(bS);
    if (COURANT) bar.appendChild(elt("span", "fhsn-bar__here", COURANT.n.titre));
    if (droite) {
      var bT = elt("button", "fhsn-bar__btn fhsn-bar__btn--right");
      bT.type = "button"; bT.dataset.open = "right"; bT.setAttribute("aria-controls", "fhsn-right"); bT.setAttribute("aria-expanded", "false");
      bT.innerHTML = '<span>' + label + '</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4h10M5 8h8M5 12h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
      bar.appendChild(bT);
    }
    bar.addEventListener("click", function (e) { var b = e.target.closest("[data-open]"); if (b) ouvrir(b.dataset.open); });

    if (material) {
      var header = document.querySelector(".md-header");
      header.parentNode.insertBefore(bar, header.nextSibling);
      var art = document.querySelector("article.md-content__inner");
      if (art && mode === "full") {
        var fil = filAriane(), h1 = art.querySelector("h1");
        if (fil) art.insertBefore(fil, h1 || art.firstChild);
        var pg = voisins();
        if (pg) art.appendChild(pg);
      }
    } else {
      body.insertBefore(bar, body.firstChild);
      if (!details && mode === "full") {
        var pg2 = voisins();
        if (pg2) { var hote = document.querySelector("main") || body; hote.appendChild(pg2); }
      }
    }
    body.appendChild(gauche);
    if (droite) body.appendChild(droite);
    body.appendChild(voile);

    /* la hauteur de l'en-tête MkDocs, pour caler les colonnes dessous */
    function caler() {
      var h = document.querySelector(".md-header, .fh-masthead");
      html.style.setProperty("--fh-drawer-height", bar.offsetHeight + "px");
      html.style.setProperty("--fhsn-top", (h ? h.getBoundingClientRect().height : 0) + "px");
    }
    caler();
    addEventListener("resize", caler);
    if (window.ResizeObserver) new ResizeObserver(caler).observe(bar);

    /* garder la position de la colonne gauche d'une page à l'autre : la
       navigation ne « saute » pas. */
    var corpsG = gauche.querySelector(".fhsn-panel__body");
    var pos = store.get("scroll");
    if (pos != null) corpsG.scrollTop = pos;
    var cur = gauche.querySelector(".is-current");
    if (cur) {
      var r = cur.getBoundingClientRect(), q = corpsG.getBoundingClientRect();
      if (r.top < q.top || r.bottom > q.bottom) corpsG.scrollTop += r.top - q.top - q.height / 3;
    }
    addEventListener("pagehide", function () { store.set("scroll", corpsG.scrollTop); });

    document.addEventListener("click", versAncre);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
    addEventListener("scroll", surDefilement, { passive: true });
    addEventListener("resize", surDefilement);

    /* les pages à onglets : la table suit l'onglet ouvert */
    if (!details && document.querySelector("nav.tabs")) {
      addEventListener("hashchange", function () { setTimeout(refaire, 60); });
      document.querySelector("nav.tabs").addEventListener("click", function () { setTimeout(refaire, 80); });
    }
    /* une ancre pour chaque titre des pages autonomes (MkDocs pose déjà ¶) */
    if (!material && mode === "full") {
      zone().querySelectorAll("h2[id], h3[id]").forEach(function (h) {
        if (h.querySelector(".fhsn-anchor") || h.closest(".fhsn")) return;
        var a = elt("a", "fhsn-anchor", "#");
        a.href = "#" + h.id; a.setAttribute("aria-label", "Link to this section");
        h.appendChild(a);
      });
    }
    suivre();
  }
  function refaire() {
    if (!droite) return;
    var neuf = construireToc();
    var corps = droite.querySelector(".fhsn-panel__body");
    corps.innerHTML = "";
    if (neuf) corps.appendChild(neuf);
    TOC = neuf;
    suivre();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poser);
  else poser();
})();
