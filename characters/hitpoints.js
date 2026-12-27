/* Les points de vie, en trois gestes : taper ouvre le pavé, glisser retire ou soigne, le bandeau annonce, annule
   et propose le jet de concentration. Rien n'est appliqué tant que le doigt n'a pas confirmé ; le panneau montre l'essai. */
import { $, el, encre, avis, dehors } from "./ui.js";
import { habilleEnParchemin } from "./parchemin.js";

let c = null; // { S, MAX, paint, concentration }
let avant = null, apres = null; // pour annuler le dernier changement

function essai(mode, v) {
  const { hp, temp } = c.S;
  if (mode === "heal") return { hp: Math.min(c.MAX, hp + v), temp };
  if (mode === "temp") return { hp, temp: v };
  const t = Math.min(temp, v);
  return { hp: Math.max(0, hp - (v - t)), temp: temp - t };
}
/* l'essai se lit dans le panneau : le nombre, et sur la barre ce qui part ou ce qui revient */
function voir(mode, v) {
  c.paint();
  if (!v) return;
  const { hp, temp } = c.S, r = essai(mode, v), pc = (n) => (n / c.MAX) * 100 + "%", g = $("ghost");
  $("hp").textContent = r.hp; $("temp").textContent = r.temp;
  $("hp").classList.toggle("moins", r.hp < hp); $("hp").classList.toggle("plus", r.hp > hp); $("temp").classList.toggle("moins", r.temp < temp); $("temp").classList.toggle("plus", r.temp > temp);
  $("bar").style.width = pc(Math.min(hp, r.hp)); $("grip").style.left = pc(r.hp);
  g.style.left = pc(Math.min(hp, r.hp)); g.style.width = pc(Math.abs(hp - r.hp)); g.className = r.hp < hp ? "moins" : "plus";
}
const rien = () => { c.paint(); for (const n of ["hp", "temp"]) $(n).classList.remove("moins", "plus"); $("ghost").style.width = 0; };

function appliquer(mode, v) {
  const { S, MAX } = c, d = { hp: S.hp, temp: S.temp }, r = essai(mode, v), pris = d.temp - r.temp;
  Object.assign(S, r); rien();
  if (d.hp === r.hp && d.temp === r.temp) return avis({ ico: "ico-heal", titre: mode === "temp" ? "Nothing changes" : "Already at full", sous: `${S.hp} of ${MAX} Hit Points` });
  avant = d; apres = r;
  const acts = [["Undo", annuler]];
  if (mode === "heal") return avis({ ico: "ico-heal", ton: "ok", titre: `+${r.hp - d.hp} Hit Points`, sous: `${d.hp} → ${r.hp}`, acts });
  if (mode === "temp") return avis({ ico: "ico-heal", titre: `${v} Temporary Hit Points`, sous: "They replace the old ones, they never add up", acts });
  const reste = v - d.temp - d.hp;
  if (r.hp && c.concentration) acts.unshift([`Concentration DC ${Math.min(30, Math.max(10, Math.floor(v / 2)))}`, () => c.concentration(Math.min(30, Math.max(10, Math.floor(v / 2))))]);
  avis({ ico: "ico-damage", ton: "ko", titre: `−${v} Hit Points`, sous: r.hp ? `${d.hp} → ${r.hp}${pris ? `, ${pris} taken by Temp` : ""}` : reste >= MAX ? "Massive damage: the rest reaches your maximum, instant death" : "Down to 0: Unconscious, Death Saving Throws begin", acts });
}
const peutAnnuler = () => avant && c.S.hp === apres.hp && c.S.temp === apres.temp;
function annuler() { if (!peutAnnuler()) return; Object.assign(c.S, avant); avant = null; rien(); avis({ ico: "ico-heal", titre: "Undone", sous: `Back to ${c.S.hp} of ${c.MAX}${c.S.temp ? `, ${c.S.temp} Temp` : ""}` }); }

/* ══ LE PAVÉ ═══════════════════════════════════════════════════════════════
   ½ et ×2 touchent le dernier nombre : une résistance ne divise que son type de dégâts, + ajoute le suivant. */
let boite = null, mode = "damage", termes = [], cours = "", clos = false;
const total = () => Math.min(999, termes.reduce((a, b) => a + b, 0) + (parseInt(cours, 10) || 0));
function touche(k) {
  if (/^\d$/.test(k)) { if (clos) { termes.push(+cours); cours = ""; clos = false; } cours = (cours + k).replace(/^0+(?=\d)/, "").slice(0, 3); }
  else if (k === "+") { if (cours) termes.push(+cours); cours = ""; clos = false; }
  else if (k === "½" || k === "×2") { if (!cours && termes.length) cours = String(termes.pop()); if (cours) { cours = String(k === "½" ? Math.floor(+cours / 2) : Math.min(999, +cours * 2)); clos = true; } }
  else if (k === "⌫") { if (clos) { cours = ""; clos = false; } else if (cours) cours = cours.slice(0, -1); else if (termes.length) cours = String(termes.pop()); }
  lire();
}
function lire() {
  const v = total(), suite = [...termes, ...(cours ? [cours] : [])];
  boite.querySelector("output").textContent = v;
  boite.querySelector(".pv-suite").textContent = termes.length ? suite.join(" + ") + (cours ? "" : " +") : { damage: "Damage taken", heal: "Hit Points back", temp: "Temporary Hit Points" }[mode];
  for (const b of boite.querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
  voir(mode, v);
}
/* un bouton sans montant choisit l'action ; avec un montant, il l'applique */
function agir(m) { const v = total(); if (!v && !(m === "temp" && mode === "temp")) { mode = m; return lire(); } fermer(); appliquer(m, v); }
export function fermer() { if (!boite) return; boite.remove(); boite = null; $("vital").classList.remove("vif"); rien(); }
function ouvrir(m) {
  if (boite) { if (total()) return agir(m); mode = m; return lire(); }
  mode = m; termes = []; cours = ""; clos = false;
  const t = (k, label, cls) => el("button", { cls: "tch " + (cls || ""), "aria-label": label || k, on: () => touche(k) }, k);
  const act = (m2, mot, ico, cls) => { const b = el("button", { cls: "act " + cls, on: () => agir(m2) }, ico && encre(ico), mot); b.dataset.mode = m2; return b; };
  boite = el("div", { cls: "pave", role: "dialog", "aria-label": "Hit Points keypad", tabindex: "-1" });
  const undo = el("button", { cls: "tch mot", disabled: !peutAnnuler(), on: () => { fermer(); annuler(); } }, "Undo");
  boite.append(habilleEnParchemin(boite, () => 6), el("div", { cls: "pv-lu" }, el("output", { "aria-live": "polite" }, "0"), el("span", { cls: "pv-suite" })),
    el("div", { cls: "pv-t" }, ["1", "2", "3"].map((k) => t(k)), t("½", "Half, for resistance or a successful save", "op"), ["4", "5", "6"].map((k) => t(k)), t("×2", "Double, for vulnerability", "op"), ["7", "8", "9"].map((k) => t(k)), t("+", "Add another damage type", "op haut"), undo, t("0"), t("⌫", "Erase")),
    el("div", { cls: "pv-a" }, act("heal", "Heal", "ico-heal", "ok"), act("temp", "Temp", null, ""), act("damage", "Damage", "ico-damage", "ko")),
    el("p", { cls: "pv-n" }, "Or slide the numbers, left or right."));
  $("vital").classList.add("vif"); $("vital").append(boite); lire(); boite.focus({ preventScroll: true });
}

/* ══ LE GLISSER ════════════════════════════════════════════════════════════
   Fin au départ, plus rapide au-delà de 20. S'écarter vers le haut ou le bas annule. */
const pas = (d) => Math.round(d <= 140 ? d / 7 : 20 + (d - 140) / 4);
function glisser(zone) {
  let muet = false;
  zone.addEventListener("click", (e) => { if (!muet) ouvrir(e.target.closest("#temp") ? "temp" : "damage"); });
  zone.addEventListener("pointerdown", (e) => {
    if (e.button || boite) return;
    const x0 = e.clientX, y0 = e.clientY, pan = zone.closest(".hp"), z = pan.getBoundingClientRect().width / pan.offsetWidth || 1;
    let bulle = null, v = 0, m = "damage", nul = false;
    const bouge = (p) => {
      const dx = (p.clientX - x0) / z, dy = (p.clientY - y0) / z;
      if (!bulle) {
        if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return;
        zone.setPointerCapture(p.pointerId); bulle = el("div", { cls: "bulle ink", "aria-hidden": "true" }, el("b"), el("span")); $("vital").classList.add("vif"); pan.append(bulle);
      }
      m = dx < 0 ? "damage" : "heal"; nul = Math.abs(dy) > 90;
      v = Math.min(pas(Math.max(0, Math.abs(dx) - 6)), m === "heal" ? c.MAX - c.S.hp : c.S.hp + c.S.temp);
      if (nul) rien(); else voir(m, v); if (!nul && !v) rien();
      bulle.className = "bulle ink " + (nul ? "" : m === "heal" ? "ok" : "ko");
      bulle.firstChild.textContent = nul ? "Cancel" : v ? (m === "heal" ? "+" : "−") + v : "0";
      bulle.lastChild.textContent = nul ? "let go, nothing changes" : m === "heal" && c.S.hp === c.MAX ? "already at full" : `${essai(m, v).hp} left`;
      const a = $("app").getBoundingClientRect(), x = Math.max(a.left + 70 * z, Math.min(a.right - 70 * z, p.clientX));
      bulle.style.left = (x - pan.getBoundingClientRect().left) / z + "px";
    };
    const fin = (p) => {
      for (const [n, f] of [["pointermove", bouge], ["pointerup", fin], ["pointercancel", fin]]) zone.removeEventListener(n, f);
      if (!bulle) return;
      bulle.remove(); $("vital").classList.remove("vif"); rien(); muet = true; setTimeout(() => { muet = false; });
      if (p.type === "pointerup" && !nul && v) appliquer(m, v);
    };
    for (const [n, f] of [["pointermove", bouge], ["pointerup", fin], ["pointercancel", fin]]) zone.addEventListener(n, f);
  });
}

export function initHP(o) {
  c = o; glisser($("life"));
  $("heal").onclick = () => ouvrir("heal"); $("hurt").onclick = () => ouvrir("damage"); $("keys").onclick = () => (boite ? fermer() : ouvrir("damage"));
  dehors(() => boite, (n) => n.closest(".pave,.hp"), fermer);
  addEventListener("keydown", (e) => {
    if (!boite || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = { Backspace: "⌫", Delete: "⌫", "/": "½", "*": "×2" }[e.key] || e.key;
    if (e.key === "Escape") fermer(); else if (e.key === "Enter" && !e.target.closest("button")) agir(mode); else if (/^(\d|\+|½|×2|⌫)$/.test(k)) touche(k); else return;
    e.preventDefault();
  });
}
