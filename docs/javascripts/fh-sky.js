/* Lunar Sorcerer — "The sky is the limit" roller.
   Rolls 1d10 for each moon and shows the number on its coloured disc,
   with the resulting state (absent / present / dominant), and under each
   moon its schools and the short effect of its state. */
(function () {
  /* Schools per moon (and per face of Telva), from docs/chapters/moonkeeper.md. */
  var MOONS = [
    { name: "Telva",   bg: "linear-gradient(135deg,#c9a227 0 50%,#8a8780 50% 100%)", faces: [
      ["Aulmyria", "Abjuration"], ["Ur-Nozgul", "Illusion / Enchantment"] ] },
    { name: "Trien",   bg: "#4a7c40", faces: [[null, "Transmutation / Conjuration"]] },
    { name: "Forgon",  bg: "#9c2b1b", faces: [[null, "Evocation"]] },
    { name: "Ono",     bg: "#2f5d8a", faces: [[null, "Divination"]] },
    { name: "Cerkato", bg: "#2b2b2b", faces: [[null, "Necromancy"]] }
  ];

  /* Short form of the absent / present / dominant table on the page. */
  var EFFECT = {
    absent:   "No direct access to its schools. Arcana DC 10 + spell level; a failed cast keeps the slot",
    present:  "Access to all its schools",
    dominant: "Access to all its schools; Sorcery Point costs −1"
  };

  function schoolsOf(m) {
    var box = document.createElement("div");
    box.className = "fh-moon__schools";
    m.faces.forEach(function (f) {
      var line = document.createElement("div");
      line.className = "fh-moon__school";
      if (f[0]) {
        var fn = document.createElement("span");
        fn.className = "fh-moon__facename";
        fn.textContent = f[0] + " : ";
        line.appendChild(fn);
      }
      line.appendChild(document.createTextNode(f[1]));
      box.appendChild(line);
    });
    return box;
  }

  function stateOf(n) {
    if (n <= 2)  return ["absent",   "fh-moon--absent"];
    if (n === 10) return ["dominant", "fh-moon--dominant"];
    return ["present", ""];
  }

  document.addEventListener("DOMContentLoaded", function () {
    var host = document.getElementById("fh-sky");
    if (!host) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fh-sky__roll";
    btn.textContent = "🎲 Roll the sky";

    var grid = document.createElement("div");
    grid.className = "fh-sky__grid";

    var cells = MOONS.map(function (m) {
      var cell = document.createElement("div");
      cell.className = "fh-moon";
      var disc = document.createElement("div");
      disc.className = "fh-moon__disc";
      disc.style.background = m.bg;
      disc.textContent = "–";
      var name = document.createElement("div");
      name.className = "fh-moon__name";
      name.textContent = m.name;
      var st = document.createElement("div");
      st.className = "fh-moon__state";
      cell.appendChild(disc);
      cell.appendChild(name);
      cell.appendChild(st);
      var info = document.createElement("div");
      info.className = "fh-moon__info";
      info.appendChild(schoolsOf(m));
      var fx = document.createElement("div");
      fx.className = "fh-moon__fx";
      info.appendChild(fx);
      cell.appendChild(info);
      grid.appendChild(cell);
      return { cell: cell, disc: disc, st: st, fx: fx, bg: m.bg };
    });

    function roll() {
      cells.forEach(function (c) {
        var n = 1 + Math.floor(Math.random() * 10);
        var s = stateOf(n);
        c.disc.textContent = n;
        c.cell.className = "fh-moon " + s[1];
        c.st.textContent = s[0];
        c.fx.textContent = EFFECT[s[0]];
      });
    }

    btn.addEventListener("click", roll);
    host.appendChild(btn);
    host.appendChild(grid);
  });
})();
