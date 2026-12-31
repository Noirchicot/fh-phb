/* ══ LE CATALOGUE D'UN LIVRE OUVERT ══════════════════════════════════════════════
   Eric, 31/12, 18:11 : « De base : catalogue SRD. Catalogue DMG. Quand FH est activé il a priorité sur les autres catalogues en ce qui
   concerne les gemmes, s'il en existe déjà de même valeur. »
   Un livre de l'étagère peut porter une ligne « wares » : ce qu'il ajoute à la boutique, en faits (nom, prix, rareté, rayon). Le texte
   d'un objet ne vient qu'en l'ouvrant, comme toute ligne de livre. ⛔ PUBLIC : aucun nom ni prix d'un livre acheté ici, tout vient du
   serveur, et seulement pour un personnage à qui ce livre est ouvert.
   La ligne : { goods: [{ name, kind: "gem" | "gear" | "item", aisle, shelf, cost?, weight?, unit?, category?, subtype?, rarity?, attunement?, slot?, line? }] } */
import { valeurDe } from "./atelier.js";
import { prixEnPO } from "./craft.js";

const CORPS = { neck: "tete", head: "tete", eyes: "tete", torso: "torse", back: "torse", hands: "fourreau", forearms: "fourreau", fingers: "fourreau", waist: "ceinture", feet: "pied" };
const droit = (t) => t.replace(/'/g, "’"), cuivre = (t) => (t ? Math.round(prixEnPO(t) * 100) : null), livres = (t) => (/^([\d.]+) lb/.exec(t || "") ? Number.parseFloat(t) : null);
const placeDe = (g) => (g.slot ? CORPS[g.slot] : g.category === "armor" ? (g.subtype === "Shield" ? "fourreau" : "torse") : ["weapon", "staff", "wand", "rod"].includes(g.category) ? "fourreau" : null);
const propre = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ""));

/** Un article dans la forme de la boutique (boutique.js). « Any Ammunition or Melee Weapon » : l'écran Blueprint ne bâtit que sur l'arme.
    `livre` : { id, name, version }, pour citer sa source et demander son texte. */
export function articleDuLivre(g, livre) {
  if (g.kind !== "item") return propre({ livre, prix: cuivre(g.cost), lb: livres(g.weight) ?? livres(g.unit), ...(g.kind === "gem" ? { gemme: prixEnPO(g.cost) } : {}), plein: 1, x: g.unit && g.unit !== "one" ? `The price is for ${g.unit}` : "" });
  const m = (g.rarity || "").split(" (Requires")[0], munition = /Ammunition/.test(g.name), v = valeurDe({ data: { rarity: m, category: g.category } }).cout, prix = v && !/[,(]/.test(m) ? cuivre(v) : null;
  return propre({ livre, m, at: g.attunement ? 1 : null, prix: prix && munition ? prix / 2 : prix, lot: munition ? 10 : null, boire: g.category === "potion" ? 1 : null, cat: g.category, st: g.subtype?.replace("Any Ammunition or ", "Any "), place: placeDe(g), ligne: g.line });
}
/** @returns {{objets:Object<string,object>, rayons:{nom:string,sous:{nom:string,objets:string[]}[]}[]}} */
export function catalogueDuLivre(data, livre) {
  const objets = {}, r = new Map();
  for (const g of data?.goods || []) {
    const nom = droit(g.name); objets[nom] = articleDuLivre(g, livre);
    const s = r.get(g.aisle) || r.set(g.aisle, new Map()).get(g.aisle); (s.get(g.shelf) || s.set(g.shelf, []).get(g.shelf)).push(nom);
  }
  return { objets, rayons: [...r].map(([nom, s]) => ({ nom, sous: [...s].map(([k, l]) => ({ nom: k, objets: l })) })) };
}
/** Fate's Hand d'abord : une gemme d'un autre catalogue ne se vend pas quand Fate's Hand en a déjà de cette valeur. */
export function apresFateHand(objets, siens) {
  const valeurs = new Set(Object.values(siens).map((a) => a.gemme).filter(Boolean));
  return (nom) => !siens[nom] && !(objets[nom].gemme && valeurs.has(objets[nom].gemme));
}
