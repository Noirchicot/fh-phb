/* « Send to game log » : la carte part au journal d'AboveVTT par le même chemin que les Vibrations du Destiny Tracker.
   La forme envoyée est celle que la table comprend déjà (fh-table, destiny.mjs, cleanCard) : dans le texte, [[2d10]]
   est un vrai jet, le pont le laisse nu et AboveVTT en fait un bouton. */
import { btn, journal } from "./ui.js";
import { S, F } from "./etat.js";
import { poster, DEMO } from "./transport.js";
import { parti } from "./voyant.js";

/* les dés d'un texte deviennent des jets ; « 1d10 + 5 » garde son bonus */
export const des = (t) => String(t).replace(/\b(\d+d\d+)(?:\s*([+−-])\s*(\d+))?/g, (_, d, s, n) => `[[${d}${s ? (s === "+" ? "+" : "-") + n : ""}]]`);
const texte = (n) => (n == null || n === false ? [] : Array.isArray(n) ? n.flatMap(texte) : n.nodeType ? (n.matches?.("p") ? [n.textContent.trim()] : [...n.querySelectorAll("p")].map((p) => p.textContent.trim())) : [String(n)]);

/* AboveVTT montre l'arcane du personnage à côté de sa ligne. Sans arcane, la table retombe sur « 0 », le Fool : on demande
   le numéro d'après le dernier, XXII, dont l'image sur le site est le dos de carte (site.mjs). */
const DOS = "XXII";
/** La carte au format de la table. */
export function pli({ kind = "spell", title, sub = "", facts = [], body, text, foot = "", table = [], img, pics, roll }) {
  return { kind, title, sub, arcana: "", n: F.arc || DOS, by: F.nom, fields: (facts || []).map(([k, v]) => [k, String(v)]), text: roll ? text : des(text ?? texte(body).join("\n\n")), table, note: "", foot, ...(img ? { img } : {}), ...(pics ? { pics } : {}), ...(roll ? { roll } : {}) };
}
/* la table range par prénom et le montre dans AboveVTT ; elle ne prend que des lettres, des chiffres, l'espace, _ et -.
   L'apostrophe devient sa jumelle qui compte pour une lettre (ʼ), et « St. » emmène le mot suivant : DʼArtagnan, St John. */
const prenom = (nom) => { const m = nom.trim().split(/\s+/), n = m.findIndex((x) => !x.endsWith(".")) + 1; return m.slice(0, n || m.length).map((x) => x.replace(/['’‘`´]/g, "ʼ").replace(/[^\p{L}\p{N}_-]/gu, "")).filter(Boolean).join(" ").slice(0, 40).trim() || "Sheet"; };
export const pseudo = () => prenom(F.nom);
/** Envoie, et rend ce que la table a répondu : pour un jet à faire là-bas, sa marque (vtt.js). */
export async function porter(c) { const r = await poster(pseudo(), pli(c)); parti(r.ok); return r; }
export const envoyer = async (c) => (await porter(c)).ok;

/** Le bouton de chaque carte : il dit ce qui s'est passé, et la carte reste ouverte. */
export function bouton(c) {
  const b = btn("Send to game log", "info", async () => { b.disabled = true; b.textContent = "Sending…"; const ok = await envoyer(c); b.textContent = ok ? "Sent" : "Table closed"; if (ok && DEMO) b.replaceWith(btn("Sent, see the log", "info", DEMO.voir)); });
  return b;
}
journal.bouton = bouton;
journal.jet = ({ label, formula, total }) => { if (S.auto && F.nom) envoyer({ kind: "roll", title: `${label}: ${total}`, sub: formula.replace(/−/g, "-"), text: "" }); };
