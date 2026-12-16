/* Fate's Hand — Artisans of Nymedes: a 1d100 roller for the crafting chapter.
   It reads the table that follows it on the page (one source of truth), rolls
   1d100 with the site's 3D dice (fh-static-dice.js) and lights the result. */
(function () {
  "use strict";
  var MAT = { fill: "#d9b25e", rim: "#62420c", num: "#3a2606" };

  function randomFace(max) {
    if (window.crypto && crypto.getRandomValues) {
      var v = new Uint32Array(1), limit = Math.floor(0x100000000 / max) * max;
      do { crypto.getRandomValues(v); } while (v[0] >= limit);
      return v[0] % max + 1;
    }
    return Math.floor(Math.random() * max) + 1;
  }
  function parseRange(txt) {
    var t = (txt || "").replace(/\s/g, "");
    if (!t || t === "—" || t === "-") return null;
    var m = t.match(/^(\d+)(?:[–-](\d+))?$/);
    if (!m) return null;
    var lo = Number(m[1]), hi = Number(m[2] || m[1]);
    return [lo === 0 ? 100 : lo, hi === 0 ? 100 : hi];
  }
  function nextTable(el) {
    var all = document.querySelectorAll("table");
    for (var i = 0; i < all.length; i++) {
      if (el.compareDocumentPosition(all[i]) & Node.DOCUMENT_POSITION_FOLLOWING) return all[i];
    }
    return null;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function setup(box) {
    if (box.dataset.ready) return;
    var table = nextTable(box);
    if (!table) return;
    box.dataset.ready = "1";
    var heads = Array.prototype.map.call(table.querySelectorAll("thead th"), function (th) {
      return th.innerHTML.split(/<br\s*\/?>/i)[0].replace(/<[^>]+>/g, "").trim();
    });
    var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr"));
    var FIRST = 3, cols = heads.slice(FIRST);
    var col = Number(localStorage.getItem("fh-artisan-col"));
    if (!(col >= 0 && col < cols.length)) col = 2;

    box.innerHTML =
      '<div class="fh-art-pick" role="group" aria-label="Settlement">' +
      cols.map(function (c, i) { return '<button type="button" data-col="' + i + '">' + esc(c) + "</button>"; }).join("") +
      '</div><div class="fh-art-row"><div class="fh-art-die"></div>' +
      '<div class="fh-art-out"><button type="button" class="fh-art-roll">Roll 1d100</button><p class="fh-art-res" aria-live="polite">Choose the settlement, then roll.</p></div></div>';
    var dieHost = box.querySelector(".fh-art-die"), res = box.querySelector(".fh-art-res");

    function paintPick() {
      box.querySelectorAll(".fh-art-pick button").forEach(function (b) {
        b.setAttribute("aria-pressed", Number(b.dataset.col) === col ? "true" : "false");
      });
      rows.forEach(function (r) { Array.prototype.forEach.call(r.cells, function (td, i) { td.classList.toggle("fh-art-col", i === FIRST + col); }); });
      table.querySelectorAll("thead th").forEach(function (th, i) { th.classList.toggle("fh-art-col", i === FIRST + col); });
    }
    function die(face, pending) {
      var p = face === 100 ? "00" : String(face).padStart(2, "0");
      var part = function (d) { return '<span class="fh-cd-static-die-part"><canvas aria-hidden="true"></canvas><b class="fh-cd-static-die-result" aria-hidden="true">' + (pending ? "" : d) + "</b></span>"; };
      dieHost.innerHTML = '<span class="fh-cd-static-die is-percentile" data-sides="100" data-result="' + face + '" data-pending="' + (pending ? "1" : "0") +
        '" data-material="gold" data-index="0" data-animate="' + (pending ? "0" : "1") + '" style="--fh-static-die-size:92px;--fh-static-fill:' + MAT.fill + ";--fh-static-rim:" + MAT.rim + ";--fh-static-num:" + MAT.num +
        '" role="img" aria-label="d100 ' + (pending ? "ready" : "result " + face) + '">' + part(p.charAt(0)) + part(p.charAt(1)) +
        '<span class="fh-cd-static-die-fallback">' + (pending ? "?" : face) + "</span></span>";
      if (window.FHStaticDice) window.FHStaticDice.mount(dieHost);
    }
    function roll() {
      var face = randomFace(100), hit = null;
      rows.forEach(function (r) {
        r.classList.remove("fh-art-hit");
        var range = parseRange(r.cells[FIRST + col] && r.cells[FIRST + col].textContent);
        if (range && face >= range[0] && face <= range[1]) hit = r;
      });
      die(face, false);
      res.textContent = "Rolling…";
      var wait = window.FHStaticDice ? window.FHStaticDice.sound.rollDuration + 80 : 0;
      setTimeout(function () {
        if (!hit) { res.innerHTML = "<b>" + face + "</b> — no row matches."; return; }
        hit.classList.add("fh-art-hit");
        var rank = hit.cells[0].textContent.trim(), bonus = hit.cells[1].textContent.trim(), price = hit.cells[2].textContent.trim();
        res.innerHTML = "<b>" + face + "</b> in the " + esc(cols[col].toLowerCase()) + " — <b>" + esc(rank) + "</b>" +
          (bonus && bonus !== "—" ? " (" + esc(bonus) + ", " + esc(price.replace(/¹/g, "")) + ")" : "") + ".";
      }, wait);
    }
    box.querySelector(".fh-art-pick").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      col = Number(b.dataset.col);
      try { localStorage.setItem("fh-artisan-col", String(col)); } catch (err) {}
      rows.forEach(function (r) { r.classList.remove("fh-art-hit"); });
      res.textContent = "Roll for the " + cols[col].toLowerCase() + ".";
      paintPick();
    });
    box.querySelector(".fh-art-roll").addEventListener("click", roll);
    paintPick();
    die(1, true);
  }

  if (!document.getElementById("fh-artisans-css")) {
    var css = document.createElement("style");
    css.id = "fh-artisans-css";
    css.textContent =
      ".fh-artisan-roller{margin:1em 0;padding:14px;border:1px solid rgba(217,179,91,.45);border-radius:12px;background:rgba(18,24,39,.35)}" +
      ".fh-art-pick{display:flex;flex-wrap:wrap;gap:6px}" +
      ".fh-art-pick button,.fh-art-roll{font:inherit;font-size:.8rem;padding:6px 12px;border-radius:7px;border:1px solid rgba(217,179,91,.5);background:transparent;color:inherit;cursor:pointer}" +
      ".fh-art-pick button[aria-pressed=true]{background:#d9ae54;color:#271b07;border-color:#f0cc77}" +
      ".fh-art-roll{background:#d9ae54;color:#271b07;font-weight:700;letter-spacing:.05em}" +
      ".fh-art-row{display:flex;align-items:center;gap:16px;margin-top:12px}" +
      ".fh-art-die{width:132px;height:96px;display:grid;place-items:center;flex:0 0 auto}" +
      ".fh-art-res{margin:.5em 0 0}" +
      "td.fh-art-col,th.fh-art-col{background:rgba(217,179,91,.10)}" +
      "tr.fh-art-hit td{background:rgba(217,179,91,.28)!important;font-weight:600}";
    document.head.appendChild(css);
  }
  function init() { document.querySelectorAll(".fh-artisan-roller").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  /* Material's instant navigation swaps pages without reloading scripts. */
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
}());
