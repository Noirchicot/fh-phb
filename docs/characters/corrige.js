/* ══ CORRIGER LA DESTINÉE À LA MAIN ═════════════════════════════════════════════
   Eric, 27/12 : « Pour la destinée un truc qui permet de régler les éléments à la main. Remettre un compteur comme il faut suite à
   une erreur ou un mauvais tirage de carte. » Ici, les compteurs en jeu (D, destiny.js) : Points, dés, Vibrations, pouvoir. Rien
   ne se lance et aucun dé ne revient tout seul : on écrit ce qui doit être. L'Arcane et le Score, eux, sont au DM (modifie.js).
   On règle un brouillon ; Save le pose d'un coup, avec une seule ligne au journal, et se défait comme le reste. */
import { el, open, close, btn } from "./ui.js";

const MAX = 99;
let p = null, d = null;
const copie = (e) => ({ ...e, dice: [...e.dice], vibs: [...e.vibs] });
const combien = (l, i) => l.filter((x) => x === i).length;

/** @param {{ etat:{pts:number, dice:boolean[], vibs:number[], power:boolean, born:boolean}, score:number, arcane:{name:string, auto:boolean, vib:{name:string, vp:number}[]}|null,
    humain:boolean, des:{nom:string, ouvre:number|null, image:Node}[], annule:{quoi:string, faire:Function}|null, garder:(neuf:object, avant:object, dit:string)=>void}} porte */
export function ecranCorrige(porte) { p = porte; d = copie(p.etat); peins(); }

/** Ce qui a changé, en une ligne pour le journal ; vide si rien. */
function ecarts() {
  const e = p.etat, l = [], s = (n) => (n === 1 ? "" : "s");
  if (d.pts !== e.pts) l.push(`${e.pts} → ${d.pts} Point${s(d.pts)}`);
  const des = (pris) => p.des.filter((_, i) => d.dice[i] === pris && Boolean(e.dice[i]) !== pris).map((x) => x.nom).join(", ");
  if (des(true)) l.push(`${des(true)} in hand`); if (des(false)) l.push(`${des(false)} spent`);
  p.arcane?.vib.forEach((v, i) => { const n = combien(d.vibs, i) - combien(e.vibs, i); if (n) l.push(`${n > 0 ? "+" : "−"}${Math.abs(n) > 1 ? Math.abs(n) + " " : ""}${v.name}`); });
  if (d.power !== e.power) l.push(`power ${d.power ? "ready" : "used"}`); if (d.born !== e.born) l.push(`Twice-Born ${d.born ? "used" : "ready"}`);
  return l.join(", ");
}
const pas = (quoi, moins, valeur, plus) => { const b = (mot, dit, f) => el("button", { type: "button", cls: "tch", "aria-label": `${dit} ${quoi}`, disabled: !f, on: () => { f(); peins(); } }, mot); return el("span", { cls: "pas-a-pas" }, b("−", "One less", moins), valeur, b("+", "One more", plus)); };
const bascule = (nom, oui, non, vaut, avant, f) => el("button", { type: "button", cls: "ln pk", role: "switch", "aria-checked": String(vaut), on: () => { f(); peins(); } }, el("b", {}, nom), el("b", { cls: vaut === avant ? null : "mg-on" }, vaut ? oui : non));

function peins() {
  const e = p.etat, haut = document.querySelector("#pop .long")?.scrollTop || 0, vp = d.vibs.reduce((a, i) => a + p.arcane.vib[i].vp, 0);
  /* le nombre se tape aussi : la note suit sans redessiner, pour ne pas perdre le clavier ni le bouton qu'on va toucher */
  const note = el("small"), champ = el("input", { cls: "cz-n", type: "text", inputmode: "numeric", maxlength: 2, "aria-label": "Destiny Points", value: d.pts, autocomplete: "off" });
  const dire = () => { note.textContent = [d.pts !== e.pts && `was ${e.pts}`, `Score ${p.score}`, d.pts > p.score && `${d.pts - p.score} temporary`].filter(Boolean).join(", "); champ.classList.toggle("mg-on", d.pts !== e.pts); };
  champ.addEventListener("input", () => { champ.value = champ.value.replace(/\D/g, ""); d.pts = Math.min(MAX, Number(champ.value) || 0); dire(); }); champ.addEventListener("focus", () => champ.select()); dire();
  open(el("h3", {}, "Correct by hand"), el("div", { cls: "st" }, "For a mistake or a wrong draw. Nothing is rolled, and no die comes back by itself."),
    p.annule && el("button", { type: "button", cls: "ln pk mg-ou", on: p.annule.faire }, el("b", {}, "Undo the last change"), el("span", {}, p.annule.quoi)),
    el("div", { cls: "long mod" },
      el("div", { cls: "ln" }, el("span", {}, el("b", {}, "Destiny Points"), note), pas("Destiny Point", d.pts > 0 && (() => { d.pts--; }), champ, d.pts < MAX && (() => { d.pts++; }))),
      el("h4", {}, "Destiny Dice"),
      el("div", { cls: "cz-des" }, p.des.map((x, i) => el("button", { type: "button", role: "switch", "aria-checked": String(Boolean(d.dice[i])), "aria-label": `${x.nom}, in hand`, on: () => { d.dice[i] = !d.dice[i]; peins(); } }, x.image.cloneNode(true), el("b", { cls: Boolean(d.dice[i]) === Boolean(e.dice[i]) ? null : "mg-on" }, d.dice[i] ? "In hand" : x.ouvre ? "Locked" : "Spent"), el("small", {}, x.ouvre ? `Score ${x.ouvre}` : x.nom)))),
      p.arcane && [el("h4", {}, `Vibrations, ${vp} of ${p.score}`), vp > p.score && el("p", { cls: "faute" }, `More than the pool holds: it equals the Destiny Score, ${p.score}.`), p.arcane.vib.map((v, i) => { const n = combien(d.vibs, i); return el("div", { cls: "ln" }, el("span", {}, el("b", {}, v.name), el("small", {}, `VP ${v.vp}`)), pas(v.name, n > 0 && (() => { d.vibs.splice(d.vibs.indexOf(i), 1); }), el("b", { cls: n === combien(e.vibs, i) ? null : "mg-on" }, String(n)), n < 9 && (() => { d.vibs.push(i); }))); })],
      ((p.arcane && !p.arcane.auto) || p.humain) && [el("h4", {}, "Until a Long Rest"), p.arcane && !p.arcane.auto && bascule(`Power of ${p.arcane.name}`, "Ready", "Used", d.power, e.power, () => { d.power = !d.power; }), p.humain && bascule("Twice-Born", "Ready", "Used", !d.born, !e.born, () => { d.born = !d.born; })],
      el("p", { cls: "note" }, "The Destiny Score and the Major Arcana are changed by the DM, in Cheat.")),
    el("div", { cls: "row" }, btn("Save", "ok", () => { const dit = ecarts(); if (dit) p.garder(d, p.etat, dit); close(); }), btn("Cancel", "", close)));
  document.querySelector("#pop .long").scrollTop = haut;
}
