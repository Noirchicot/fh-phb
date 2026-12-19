/* ⭐ LE CHAPITRE SOULFORGE CRAFTING À L'HABIT DU WORKSHOP — Eric, 2026-12-10 :
   « Je voudrais que les règles sur le Soulforging soient au style workshop. »
   La page est GÉNÉRÉE depuis le vault (sync_from_vault.py) : on n'écrit rien dans
   le .md. Ce script pose, sur cette seule page, la barre du haut, le surtitre et
   les onglets du workshop (le foyer « The Soulforge » au centre), et numérote les
   quatre phases comme les étapes de la forge. L'habit est dans fh-night.css
   (section « .fh-forge »). Le menu de droite n'est pas touché. */
(function () {
  function invName() {
    try { var st = JSON.parse(localStorage.getItem("fh-sf-proto-v2") || "null");
      return st && st.cur ? '<b>· ' + String(st.cur).replace(/ \(example\)$/, "").replace(/[<&>"]/g, "") + '</b>' : ""; }
    catch (e) { return ""; }
  }
  function go() {
    var h1 = document.getElementById("soulforge-crafting");
    if (!h1 || document.querySelector(".fh-forge-top")) return;
    var shop = "../../soulforge-workshop.html";
    document.body.classList.add("fh-forge");

    var top = document.createElement("div");
    top.className = "fh-forge-top";
    top.innerHTML = '<a class="home" href="../../rules/">← Rules Reference</a>' +
      '<a class="shop" href="' + shop + '">Soulforge Workshop →</a>';
    var kick = document.createElement("div");
    kick.className = "fh-forge-kicker";
    kick.textContent = "Fate's Hand · Magic & Soulforging";
    h1.parentNode.insertBefore(top, h1);
    h1.parentNode.insertBefore(kick, h1);

    /* ⭐ Eric, 2026-12-19 : « le menu du haut dans workshop, inventory et créatures est canon
       et doit être adapté aux rules », sans trait sous les boutons. Même menu que le
       Workshop (5 boutons, page active plus grande au centre). */
    var css = document.createElement("style");
    css.textContent =
      ".fh-wsnav{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 10px;margin:.4rem 0 1.4rem}" +
      ".fh-wsnav a{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:4px 14px;border:1px solid rgba(233,205,132,.22);border-radius:7px;background:rgba(10,14,30,.55);color:#b9ae92 !important;text-decoration:none;font:700 12px \"FH Cinzel\",\"Cinzel Decorative\",\"Iowan Old Style\",Georgia,serif;letter-spacing:.04em;text-transform:none}.fh-wsnav a b{margin-left:5px;color:#e9cd84;font-weight:400}" +
      ".fh-wsnav a:hover{color:#f6e3a8 !important;border-color:#9c7f3e}" +
      ".fh-wsnav a[aria-current=page]{min-height:48px;padding:6px 24px;font-size:16px;color:#fff3dc !important;border-color:#e9cd84;background:radial-gradient(100% 130% at 50% 115%,rgba(255,150,70,.7),rgba(255,138,61,.2) 55%,rgba(14,14,28,.95) 85%),#120e1a;box-shadow:0 0 22px rgba(255,138,61,.25)}" +
      ".fh-forge .fh-forge-tabs{display:none}" +
      /* Eric, 2026-12-19 02h12 : le bandeau (liens, surtitre, fil d'Ariane, titre) dégage ;
         le menu monte dans la barre du haut, sur une seule ligne, à la taille du Workshop. */
      ".fh-forge .fh-forge-top,.fh-forge .fh-forge-kicker,.fh-forge .fhsn-crumbs,.fh-forge #soulforge-crafting{display:none!important}" +
      ".fh-forge .md-header__title{display:none}" +
      ".fh-forge .md-header{border-bottom:0!important}" +
      ".md-header .fh-wsnav{flex:1;flex-wrap:nowrap;margin:0;gap:clamp(4px,.8vw,12px);padding:6px 0}" +
      ".fh-wsnav a{min-height:36px;padding:4px clamp(7px,.75vw,16px);font-size:clamp(10.5px,.72vw,12.5px);white-space:nowrap}" +
      ".fh-wsnav a[aria-current=page]{min-height:48px;padding:6px clamp(12px,1.2vw,28px);font-size:clamp(13px,1vw,17px)}";
    document.head.appendChild(css);
    var tabs = document.createElement("nav");
    tabs.className = "fh-wsnav";
    tabs.setAttribute("aria-label", "Soulforge Workshop");
    tabs.innerHTML =
      '<a href="' + shop + '#inventory">Inventory' + invName() + '</a>' +
      '<a href="' + shop + '#creatures">Creature Index</a>' +
      '<a aria-current="page">Soulforging Rules</a>' +
      '<a href="' + shop + '#catalysts">Catalyst Index</a>' +
      '<a href="' + shop + '#item">Soulforge Workshop</a>';
    var hi = document.querySelector(".md-header__inner"), ht = document.querySelector(".md-header__title");
    if (hi && ht) ht.parentNode.insertBefore(tabs, ht.nextSibling); else h1.parentNode.insertBefore(tabs, h1.nextSibling);

    /* les quatre phases : « 1 · Knowledge » → pastille ronde « 1 » + titre */
    document.querySelectorAll(".md-typeset h3[id]").forEach(function (h) {
      var m = /^(\d)-/.exec(h.id);
      if (!m) return;
      var t = h.firstChild;
      if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/^\s*\d\s*·\s*/, "");
      var n = document.createElement("span");
      n.className = "fh-forge-n";
      n.textContent = m[1];
      h.insertBefore(n, h.firstChild);
      h.classList.add("fh-forge-step");
    });
  }
  /* ⭐ DESTINY & ARCANA → TRAQUEUR — Eric, 2026-12-12 : « dans Destiny and Arcana une flèche
     vers la droite (comme dans Soulforge) ». Même barre du haut que ci-dessus
     (.fh-forge-top, fh-night.css), sans le reste de l'habit forge. Le chapitre est
     généré depuis le vault : rien n'est écrit dans le .md. */
  function destiny() {
    var h1 = document.getElementById("destiny-arcana");
    if (!h1 || document.querySelector(".fh-forge-top")) return;
    var top = document.createElement("div");
    top.className = "fh-forge-top";
    top.innerHTML = '<a class="home" href="../../rules/">← Rules Reference</a>' +
      '<a class="shop" href="../../destiny/">Destiny Tracker →</a>';
    h1.parentNode.insertBefore(top, h1);
  }
  function all() { go(); destiny(); }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(all);
  else document.addEventListener("DOMContentLoaded", all);
})();
