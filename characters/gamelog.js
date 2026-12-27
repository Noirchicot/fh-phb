/* « Send to game log » : la carte part au journal d'AboveVTT par le même chemin que les Vibrations du Destiny Tracker.
   La forme envoyée est celle que la table comprend déjà (fh-table, destiny.mjs, cleanCard) : dans le texte, [[2d10]]
   est un vrai jet, le pont le laisse nu et AboveVTT en fait un bouton. */
import { btn, journal } from "./ui.js";
import { S, F } from "./etat.js";
import { poster, DEMO } from "./transport.js";

/* les dés d'un texte deviennent des jets ; « 1d10 + 5 » garde son bonus */
export const des = (t) => String(t).replace(/\b(\d+d\d+)(?:\s*([+−-])\s*(\d+))?/g, (_, d, s, n) => `[[${d}${s ? (s === "+" ? "+" : "-") + n : ""}]]`);
const texte = (n) => (n == null || n === false ? [] : Array.isArray(n) ? n.flatMap(texte) : n.nodeType ? (n.matches?.("p") ? [n.textContent.trim()] : [...n.querySelectorAll("p")].map((p) => p.textContent.trim())) : [String(n)]);

/** La carte au format de la table. */
export function pli({ kind = "spell", title, sub = "", facts = [], body, text, foot = "", table = [], img }) {
  return { kind, title, sub, arcana: "", n: F.arc || "0", by: F.nom, fields: (facts || []).map(([k, v]) => [k, String(v)]), text: des(text ?? texte(body).join("\n\n")), table, note: "", foot, ...(img ? { img } : {}) };
}
export async function envoyer(c) { const r = await poster(F.nom.split(" ")[0], pli(c)); return r.ok; }

/** Le bouton de chaque carte : il dit ce qui s'est passé, et la carte reste ouverte. */
export function bouton(c) {
  const b = btn("Send to game log", "info", async () => { b.disabled = true; b.textContent = "Sending…"; const ok = await envoyer(c); b.textContent = ok ? "Sent" : "Table closed"; if (ok && DEMO) b.replaceWith(btn("Sent, see the log", "info", DEMO.voir)); });
  return b;
}
journal.bouton = bouton;
journal.jet = ({ label, formula, total }) => { if (S.auto && F.nom) envoyer({ kind: "roll", title: `${label}: ${total}`, sub: formula.replace(/−/g, "-"), text: "" }); };
