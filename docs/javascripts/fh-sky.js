/* Lunar Sorcerer — "The sky is the limit" roller.
   Rolls 1d10 for each moon and shows the number on its coloured disc,
   with the resulting state (absent / present / dominant), and under each
   moon a short reminder of its schools and effects. */
(function () {
  /* Schools, boon (level 3) and Lunar Ascendance (level 14), shortened
     from docs/chapters/moonkeeper.md — keep in step with that page. */
  var MOONS = [
    { name: "Telva",   bg: "linear-gradient(135deg,#c9a227 0 50%,#8a8780 50% 100%)", faces: [
      { face: "Aulmyria", school: "Abjuration",
        boon: "Lunar Connection spells from the Cleric/Wizard lists",
        asc: "30-ft light: foes blinded, ally heals 3d8 (1/long rest)" },
      { face: "Ur-Nozgul", school: "Illusion / Enchantment",
        boon: "Larger spell pool (2 schools)",
        asc: "Enchantment hits a 2nd target (1/long rest)" }
    ] },
    { name: "Trien",   bg: "#4a7c40", faces: [
      { school: "Transmutation / Conjuration",
        boon: "Larger spell pool (2 schools)",
        asc: "40 ft walk + 60 ft hover, 1 min (1/short rest)" }
    ] },
    { name: "Forgon",  bg: "#9c2b1b", faces: [
      { school: "Evocation",
        boon: "+1 per damage die on evocations",
        asc: "Sculpt Spell on all evocations (1/long rest)" }
    ] },
    { name: "Ono",     bg: "#2f5d8a", faces: [
      { school: "Divination",
        boon: "PB ×2 for your Destiny Score",
        asc: "True Seeing, no slot (1/long rest)" }
    ] },
    { name: "Cerkato", bg: "#2b2b2b", faces: [
      { school: "Necromancy",
        boon: "×2 undead with Create / Raise Undead",
        asc: "Turn and sear Undead (1/long rest)" }
    ] }
  ];

  function infoOf(m) {
    var box = document.createElement("div");
    box.className = "fh-moon__info";
    m.faces.forEach(function (f) {
      var face = document.createElement("div");
      face.className = "fh-moon__face";
      if (f.face) {
        var fn = document.createElement("div");
        fn.className = "fh-moon__facename";
        fn.textContent = f.face;
        face.appendChild(fn);
      }
      var sc = document.createElement("div");
      sc.className = "fh-moon__school";
      sc.textContent = f.school;
      face.appendChild(sc);
      [["Boon", f.boon], ["Lv 14", f.asc]].forEach(function (r) {
        var line = document.createElement("div");
        line.className = "fh-moon__fx";
        var tag = document.createElement("span");
        tag.className = "fh-moon__tag";
        tag.textContent = r[0] + " · ";
        line.appendChild(tag);
        line.appendChild(document.createTextNode(r[1]));
        face.appendChild(line);
      });
      box.appendChild(face);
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
      cell.appendChild(infoOf(m));
      grid.appendChild(cell);
      return { cell: cell, disc: disc, st: st, bg: m.bg };
    });

    function roll() {
      cells.forEach(function (c) {
        var n = 1 + Math.floor(Math.random() * 10);
        var s = stateOf(n);
        c.disc.textContent = n;
        c.cell.className = "fh-moon " + s[1];
        c.st.textContent = s[0];
      });
    }

    btn.addEventListener("click", roll);
    host.appendChild(btn);
    host.appendChild(grid);
  });
})();
