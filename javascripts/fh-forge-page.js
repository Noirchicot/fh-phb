/* Dress the generated chapter without editing the vault. */
(function () {
  function go() {
    var h1 = document.getElementById("soulforge-crafting");
    if (!h1 || document.querySelector(".fh-wsnav")) return;
    document.body.classList.add("fh-forge");
    if (h1.firstChild.nodeType === 3) h1.firstChild.nodeValue = "Soulforging Rules";
    var tabs = document.createElement("nav");
    tabs.className = "fh-wsnav";
    tabs.setAttribute("aria-label", "Soulforge");
    tabs.innerHTML = '<a aria-current="page" href="#soulforge-crafting">Rules</a>' +
      '<a href="../../soulforge-workshop.html#creatures">Creatures</a>' +
      '<a href="../../soulforge-workshop.html#catalysts">Catalysts</a>' +
      '<a href="../../soulforge-workshop.html#item">Workshop</a>' +
      '<a href="../../soulforge-workshop.html#inventory">Inventory<b></b></a>';
    try {
      var st = JSON.parse(localStorage.getItem("fh-sf-proto-v2"));
      if (st && st.cur) tabs.querySelector("b").textContent = "· " + st.cur.replace(/ \(example\)$/, "");
    } catch (e) { /* Storage is optional. */ }
    document.querySelector(".md-main").before(tabs);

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
