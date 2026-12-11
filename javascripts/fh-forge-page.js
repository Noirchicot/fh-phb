/* ⭐ LE CHAPITRE SOULFORGE CRAFTING À L'HABIT DU WORKSHOP — Eric, 2026-12-10 :
   « Je voudrais que les règles sur le Soulforging soient au style workshop. »
   La page est GÉNÉRÉE depuis le vault (sync_from_vault.py) : on n'écrit rien dans
   le .md. Ce script pose, sur cette seule page, la barre du haut, le surtitre et
   les onglets du workshop (le foyer « The Soulforge » au centre), et numérote les
   quatre phases comme les étapes de la forge. L'habit est dans fh-night.css
   (section « .fh-forge »). Le menu de droite n'est pas touché. */
(function () {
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

    var tabs = document.createElement("nav");
    tabs.className = "fh-forge-tabs";
    tabs.setAttribute("aria-label", "Soulforge Workshop");
    tabs.innerHTML = '<span class="tline"></span>' +
      '<a class="side" href="' + shop + '#index">Creature Index</a>' +
      '<a class="tforge" href="' + shop + '#forge">The Soulforge</a>' +
      '<a class="side" href="' + shop + '#powers">Power Index</a>' +
      '<span class="tline r"></span>';
    h1.parentNode.insertBefore(tabs, h1.nextSibling);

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
