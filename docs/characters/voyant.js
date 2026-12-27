/* ══ LE VOYANT DE LA TABLE ══════════════════════════════════════════════════════
   Une pastille sur le bouton Campaign : pleine, AboveVTT écoute ; à moitié, la table est ouverte mais le DM n'y a pas encore
   branché AboveVTT ; vide, elle est fermée. Les mêmes trois formes que les maîtrises : on la lit sans la couleur.
   Elle ne commande rien : la table s'ouvre chez le DM. */
import { $, el } from "./ui.js";
import { table, sonde } from "./transport.js";

const DIT = {
  live: ["AboveVTT is listening", "What you send appears in the game log at once.", "What anyone sends appears in the game log at once."],
  open: ["The table is open, AboveVTT is not connected", "What you send waits, and appears once the DM connects AboveVTT.", "Open your campaign in AboveVTT, then press Connect in the Fate’s Hand bridge. What was sent before will appear."],
  closed: ["The table is closed", "Your rolls stay on this screen. They are not sent later.", "Start the table on your Mac: “Lancer la table”, in fh-table. Until then rolls stay on each player’s screen, and are not sent later."],
  doute: ["No answer yet", "This screen looks again by itself.", "This screen looks again by itself."],
};
let etat = null, mj = false, court = null, minuteur = 0;
function peint() {
  const b = $("camp"), e = etat || "doute";
  if (!table.code) { delete b.dataset.table; b.removeAttribute("aria-label"); b.removeAttribute("title"); return; }
  b.dataset.table = e; b.title = DIT[e][0]; b.setAttribute("aria-label", `Campaign. ${DIT[e][0]}`);
  const l = $("voyant"); if (l) l.replaceChildren(...ligne());
}
const ligne = () => { const e = etat || "doute"; return [el("i", { cls: "vt", "data-table": e, "aria-hidden": "true" }), el("span", {}, el("b", {}, DIT[e][0]), el("span", {}, DIT[e][mj ? 2 : 1]))]; };
/** Regarde maintenant ; deux demandes à la fois n'en font qu'une. Puis chaque minute, tant que la page est à l'écran. */
export function regarde() {
  clearTimeout(minuteur); if (!table.code) { etat = null; peint(); return null; }
  return (court ||= sonde().then((e) => { etat = e; }, () => { etat = null; }).finally(() => { court = null; peint(); minuteur = setTimeout(() => document.hidden || regarde(), 60000); }));
}
/** Un envoi vient de dire si la table répond : quand ça contredit la pastille, on regarde. */
export const parti = (ok) => { if (ok ? etat !== "live" : etat !== "closed") regarde(); };
/** La ligne de la carte Campaign. */
export function voyant(dm) { mj = dm; regarde(); return table.code ? el("div", { cls: "voyant", id: "voyant", role: "status" }, ligne()) : null; }

addEventListener("fh-ouverte", regarde);
addEventListener("visibilitychange", () => { if (!document.hidden && $("camp").dataset.table) regarde(); });
