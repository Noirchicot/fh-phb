/* La bourse : ses quatre monnaies, un pas à la fois ou par le nombre qu'on écrit. Le même popup sur Gear, Pack et Wares. */
import { el } from "./ui.js";
import { total, PIECES } from "./coffre.js";
import { ctx } from "./objet.js";

export function popupBourse(G) {
  const ferme = () => { G.bourse = false; ctx.repeindre(); }, v = el("div", { cls: "gear-voile", on: (e) => { if (e.target === v) ferme(); } }), b = el("div", { cls: "gear-bourse", role: "group", "aria-label": "Purse" }, el("h3", { cls: "gear-bourse-titre" }, "Purse"));
  b.append(el("div", { cls: "gear-bourse-grille" }, PIECES.map(([k, m, nom]) => {
    const champ = el("input", { cls: "gear-monnaie-saisie", inputmode: "numeric", placeholder: "1", "aria-label": `How many ${m} to add or remove` });
    const cran = (s) => el("button", { cls: "gear-monnaie-bouton", "aria-label": (s > 0 ? "Add " : "Remove ") + m, disabled: s < 0 && !G.or[k], on: () => { G.or[k] = Math.max(0, Math.min(99999, G.or[k] + s * (parseInt(champ.value, 10) || 1))); ctx.repeindre(); } }, s > 0 ? "+" : "−");
    return el("div", { cls: "gear-monnaie" }, el("span", { cls: "gear-monnaie-tete" }, el("span", { cls: "gear-monnaie-mot" }, m), el("span", { cls: "gear-monnaie-nom" }, nom), el("span", { cls: "gear-monnaie-nom" }, "pieces")), el("span", { cls: "gear-monnaie-compte" }, String(G.or[k])), cran(1), champ, cran(-1));
  })), el("div", { cls: "gear-bourse-total" }, el("span", { cls: "gear-bourse-total-mot" }, "Total in GP"), el("span", { cls: "gear-bourse-total-valeur" }, String(total()))));
  v.append(b); return v;
}
