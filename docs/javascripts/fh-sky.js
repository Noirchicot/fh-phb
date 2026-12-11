/* Moonkeeper — "The sky is the limit" roller.
   Rolls 1d10 for each moon and shows the number on its coloured disc,
   with the resulting state (absent / present / dominant). Each moon is a
   small card that recalls its schools (per face for Telva) and, once
   rolled, the short effect of its state. Schools and effects come from
   docs/chapters/moonkeeper.md — keep in step with that page. */
(function () {
  var MOONS = [
    { name: "Telva", bg: "linear-gradient(135deg,#c9a227 0 50%,#8a8780 50% 100%)",
      faces: [ { face: "Aulmyria",  tint: "#e3c766", schools: ["Abjuration"] },
               { face: "Ur-Nozgul", tint: "#bdb8ad", schools: ["Illusion", "Enchantment"] } ] },
    { name: "Trien",   bg: "#4a7c40", faces: [ { tint: "#8cc27a", schools: ["Transmutation", "Conjuration"] } ] },
    { name: "Forgon",  bg: "#9c2b1b", faces: [ { tint: "#ec7a5f", schools: ["Evocation"] } ] },
    { name: "Ono",     bg: "#2f5d8a", faces: [ { tint: "#7fb0e3", schools: ["Divination"] } ] },
    { name: "Cerkato", bg: "#2b2b2b", faces: [ { tint: "#b3a9c4", schools: ["Necromancy"] } ] }
  ];

  /* Short form of the absent / present / dominant table on the page. */
  var STATES = {
    absent:   { cls: "fh-moon--absent",   fx: "Schools closed · Arcana DC 10 + spell level to cast; a failure keeps the slot" },
    present:  { cls: "",                  fx: "Schools open" },
    dominant: { cls: "fh-moon--dominant", fx: "Schools open · Sorcery Points −1" }
  };

  function stateOf(n) {
    if (n <= 2)  return "absent";
    if (n === 10) return "dominant";
    return "present";
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var host = document.getElementById("fh-sky");
    if (!host) return;

    var btn = el("button", "fh-sky__roll", "🎲 Roll the sky");
    btn.type = "button";
    var grid = el("div", "fh-sky__grid");

    var cells = MOONS.map(function (m) {
      var card = el("div", "fh-moon");
      var disc = el("div", "fh-moon__disc", "–");
      disc.style.background = m.bg;

      var body = el("div", "fh-moon__body");
      var head = el("div", "fh-moon__head");
      head.appendChild(el("span", "fh-moon__name", m.name));
      var st = el("span", "fh-moon__state");
      head.appendChild(st);
      body.appendChild(head);

      m.faces.forEach(function (f) {
        var row = el("div", "fh-moon__face");
        row.style.setProperty("--tint", f.tint);
        if (f.face) row.appendChild(el("span", "fh-moon__facename", f.face));
        f.schools.forEach(function (s) { row.appendChild(el("span", "fh-moon__school", s)); });
        body.appendChild(row);
      });

      var fx = el("div", "fh-moon__fx");
      body.appendChild(fx);

      card.appendChild(disc);
      card.appendChild(body);
      grid.appendChild(card);
      return { card: card, disc: disc, st: st, fx: fx };
    });

    btn.addEventListener("click", function () {
      cells.forEach(function (c) {
        var n = 1 + Math.floor(Math.random() * 10);
        var s = stateOf(n);
        c.disc.textContent = n;
        c.card.className = "fh-moon is-rolled " + STATES[s].cls;
        void c.card.offsetWidth;            /* restart the turn animation */
        c.card.classList.add("is-turning");
        c.st.textContent = s;
        c.fx.textContent = STATES[s].fx;
      });
    });

    host.appendChild(btn);
    host.appendChild(grid);
  });
})();
