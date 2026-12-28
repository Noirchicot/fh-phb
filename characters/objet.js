/* La carte d'un objet, la même sur Gear, Pack et Wares, et les gestes qui valent partout : le boire, le vendre, l'acheter. */
import { el, card, close, btn, prose, avis, rnd, show } from "./ui.js";
import { F, S, essaie } from "./etat.js";
import { fait, attaqueDe, autreNom } from "./calcul.js";
import { damage } from "./jets.js";
import { annoncerLEcart } from "./monnaie.js";
import { G, article, texteDe, valeur, poidsDe, lb, direPrix, peut, payer, encaisser, recevoir, retirer, deposer, porter, sePorte, aUnCommun, basesDe, chargesDe } from "./coffre.js";

/** Ce que la fiche prête aux trois écrans : trouver une attaque, en dessiner la carte, se redessiner. */
export const ctx = { attaque: null, carte: null, redessiner: null, chiffres: null, repeindre: null };
/** Quelque chose a été mis ou retiré du corps : les nombres d'abord, l'écran ensuite. */
export const change = () => { ctx.chiffres(); ctx.repeindre(); };

const SOINS = { "Potion of Healing": [2, 4, 2], "Potion of Greater Healing": [4, 4, 4], "Potion of Superior Healing": [8, 4, 8], "Potion of Supreme Healing": [10, 4, 20] };
const dessin = (n, x) => (x.bouclier ? "ink-shield-l" : x.armure || /Leather|Petal/.test(n) ? "ink-leather-l" : /^(Cloak|Cape|Mantle|Robe)\b/.test(n) ? "ink-cloak-l" : null);
const entre = (acts, ...k) => [...acts.slice(0, -1), ...k.flat().filter(Boolean), ...acts.slice(-1)];
const armureDe = (a) => (a.dex === 0 ? String(a.ac) : `${a.ac} + Dexterity${a.dex ? `, ${a.dex} at most` : ""}`);

/** Sa classe d'armure avec cet objet sur lui, à la place de l'armure ou du bouclier qu'il porte. */
function avecLui(o, x) {
  const b = Object.fromEntries(Object.entries(G.boites).filter(([, y]) => { const z = y && fait(y); return y && !(x.armure && z.armure) && !(x.bouclier && z.bouclier); }));
  return essaie({ ...b, essai: { ...o, equipped: true, attuned: true } }).ac;
}

/* ── les charges ── Eric, 28/12 : « Oui on compte les charges ». L'objet garde ce qu'il a dépensé (`ch`) ; la fiche l'enregistre avec le reste. */
function ligneDesCharges(o, c) {
  const reste = () => c.max - Math.min(c.max, o.ch || 0), b = el("b", { "aria-live": "polite" }), aube = c.aube === "all" ? "all" : c.aube && (c.aube[0] ? `${c.aube[0]}d${c.aube[1]}${c.aube[2] ? " + " + c.aube[2] : ""}` : String(c.aube[2]));
  const moins = el("button", { cls: "tch", "aria-label": "Spend a charge", on: () => pose((o.ch || 0) + 1) }, "−"), plus = el("button", { cls: "tch", "aria-label": "Give a charge back", on: () => pose((o.ch || 0) - 1) }, "+");
  const dit = () => { b.textContent = `${reste()} / ${c.max}`; moins.disabled = !reste(); plus.disabled = !o.ch; };
  function pose(v) { const n = Math.max(0, Math.min(c.max, v)); if (n) o.ch = n; else delete o.ch; dit(); }
  const leve = () => { const des = c.aube === "all" ? [] : Array.from({ length: c.aube[0] }, () => rnd(c.aube[1])), n = c.aube === "all" ? c.max : des.reduce((a, x) => a + x, 0) + c.aube[2], avant = reste(); pose((o.ch || 0) - n);
    show(o.nom, `${aube === "all" ? "all" : aube} charges at dawn`, reste() - avant, des.map((x) => ({ sides: c.aube[1], result: x }))); };
  dit(); return el("div", { cls: "ln qt chg" }, el("span", {}, "Charges"), moins, b, plus, aube && btn(`Dawn, ${aube}`, "sm", leve));
}

/** @param {object} o l'objet, sien ou en rayon @param {{neuf?:boolean, sous?:string}} p @returns ce que `card` attend, « Close » en dernier bouton */
export function carteObjet(o, { neuf = false, sous } = {}) {
  const nom = o.nom.replace(/, second$/, ""), x = fait(o), a = article(nom), t = texteDe(nom), v = valeur(nom), p = poidsDe({ nom, qte: 1 }), arme = ctx.attaque(o.nom) || ctx.attaque(nom) || attaqueDe(F, { ...o, attuned: true });
  const c = arme ? ctx.carte(arme) : { ink: dessin(nom, x), body: [], facts: [], log: true, acts: [btn("Close", "", close)] }, protege = x.armure || x.bouclier || x.magie?.ac || x.magie?.base;
  const faits = [...c.facts, x.armure && !arme && ["Armor Class", armureDe(x.armure)], x.bouclier && ["Shield", `+${2 + x.plus}`], neuf && protege && ["On you", `AC ${avecLui(o, x)}, now ${F.ac}`], a?.m && !/Varies/.test(a.m) && ["Rarity", a.m], (a?.at || x.at) && ["Attunement", o.attuned ? "Yes" : "Required"],
    v != null && [neuf ? "Price" : "Worth", direPrix(v * (neuf ? a?.lot || 1 : 1)) + (neuf && a?.lot > 1 ? ` for ${a.lot}` : "")], p && ["Weight", lb(p * (neuf ? a?.lot || 1 : 1))], o.qte > 1 && ["Quantity", o.qte]].filter(Boolean);
  const ch = chargesDe(nom), corps = [!neuf && ch && ligneDesCharges(o, ch), neuf && ch && el("p", {}, el("b", {}, "Charges."), ` ${ch.max}. The sheet counts them once the item is yours.`), ...(t ? prose(t) : []), ...c.body.filter(Boolean), o.note && el("p", {}, el("b", {}, o.note + ".")), a?.dedans && el("p", {}, el("b", {}, "Inside."), " ", a.dedans.map(([n, q]) => (q > 1 ? `${n} ×${q}` : n)).join(", ") + "."), x.armure?.str && el("p", {}, `Asks for Strength ${x.armure.str}, or Speed drops by 10 feet.`), x.armure?.stealth && el("p", {}, "Disadvantage on Stealth checks.")].filter(Boolean);
  return { ...c, title: o.nom, sub: sous || c.sub || (x.armure ? `${x.armure.cat} armor` : x.bouclier ? "Shield" : a?.m || x.magie ? "Magic item" : a ? "Gear" : "Personal item"), facts: faits,
    body: corps.length ? corps : [el("p", {}, a ? "Everyday gear: the DM decides what it can do in a scene." : "No rules text for this one. Ask the DM if it does something special.")], acts: neuf ? c.acts.slice(-1) : c.acts };
}
export const carte = (c, ...plus) => card({ ...c, acts: entre(c.acts, ...plus) });
const refus = (title, mot) => card({ title, body: [el("p", {}, mot)], acts: [btn("OK", "ok", close)] });

/* ── une quantité ── */
function combien(n, max, dit) {
  const b = el("b", { "aria-live": "polite" }, String(n)), pose = (v) => { n = Math.max(1, Math.min(max, v)); b.textContent = n; dit(n); };
  return max < 2 ? null : el("div", { cls: "ln qt" }, el("span", {}, "How many"), el("button", { cls: "tch", "aria-label": "One less", on: () => pose(n - 1) }, "−"), b, el("button", { cls: "tch", "aria-label": "One more", on: () => pose(n + 1) }, "+"), max < 999 && btn("All", "sm", () => pose(max)));
}

/* ── ce qu'on fait de ce qu'on a ── */
const soin = (o) => SOINS[o.nom] || SOINS[autreNom(o.nom)];
const estBu = (o) => soin(o) || article(o.nom)?.boire;
export function boire(o, apres) {
  const s = soin(o); retirer(o, 1); close(); apres?.();
  if (s) { S.hp = Math.min(F.max, S.hp + damage(o.nom, s, "healing")); ctx.redessiner(); }
  else { ctx.repeindre(); avis({ ico: "ico-heal", titre: `${o.nom}, used`, sous: "One less in the pack" }); }
}
export const motBoire = (o) => { const s = soin(o); return s ? `Drink it, ${s[0]}d${s[1]} + ${s[2]}` : estBu(o) ? "Use it now" : null; };
/** L'équipement se revend la moitié de son prix ; le DM peut toujours en décider autrement, la bourse s'écrit à la main. */
export function vendre(o, retire = (n) => retirer(o, n)) {
  const v = valeur(o.nom); if (v == null) return refus("No known price", `Nothing in the shop says what ${o.nom} is worth. Agree on a price with the DM, then write it in the purse.`);
  let n = 1; const moitie = (k) => Math.floor((v * k) / 2), b = btn("", "ok", () => { const c = moitie(n); retire(n); encaisser(c); close(); change(); annoncerLEcart(c); }), dit = () => { b.textContent = `Sell for ${direPrix(moitie(n))}`; };
  dit(); card({ title: `Sell ${o.nom}?`, sub: "The shop gives half the price", body: [combien(1, o.qte, (k) => { n = k; dit(); }), el("p", {}, `Worth ${direPrix(v)}${o.qte > 1 ? " each" : ""}.`)], acts: [b, btn("Cancel", "", close)] });
}
export async function donner(o, n = o.qte) {
  if (!(await deposer({ ...o, qte: n }))) { refus("The party bag did not answer", `${o.nom} is still with you. Try again in a moment.`); return false; }
  retirer(o, n); return true;
}
/** Le met sur lui, ou dit pourquoi ce n'est pas possible. */
export function met(o) {
  const k = porter(o); if (!k) return refus("No free place", "Take something off first: every place where this could go is taken.");
  close(); change(); return k;
}

/* ── acheter ── */
/** Un article qui existe en plusieurs sortes se précise d'abord : laquelle, sur quelle arme, à quel bonus. */
export function preciser(nom, suite) {
  const a = article(nom), bases = basesDe(a), court = nom.split(",")[0];
  if (a.v) return card({ title: nom, sub: "Which one?", body: a.v.map(([v, p]) => el("button", { cls: "ln pk", on: () => suite(v[0] === "=" ? v.slice(1) : `${nom}, ${v}`) }, el("b", {}, v.replace(/^=/, "")), el("span", {}, direPrix(p)))), acts: [btn("Cancel", "", close)] });
  if (!a.plus && bases.length < 2) return suite(nom);
  const liste = (mot, l) => el("label", { cls: "ln ch-l" }, el("span", {}, mot), el("select", { cls: "pipeline-dropdown" }, l.map(([v, m]) => el("option", { value: v }, m))));
  const b = bases.length > 1 && liste("Made from", bases.map((x) => [x, x])), n = a.plus && liste("Bonus", a.plus.map((p, i) => [i + 1, `+${i + 1}, ${direPrix(p)}`])), lu = (x) => x.querySelector("select").value;
  card({ title: nom, sub: "Which one?", body: [b, n].filter(Boolean), acts: [btn("Choose", "ok", () => suite(a.plus ? `${b ? lu(b) : bases[0] || court} +${lu(n)}` : `${nom}, ${lu(b)}`)), btn("Cancel", "", close)] });
}
export const prixNeuf = (nom) => { const v = valeur(nom); return v == null ? null : Math.round(v * (article(nom)?.lot || 1)); };
export const arrive = { backpack: "in the backpack", gear: "on you", sol: "on the ground", party: "in the party bag" };
/** Livre un achat déjà payé, là où il doit aller. */
export async function livrer(nom, n, dest) {
  if (dest === "party" && aUnCommun() && !article(nom)?.dedans && (await deposer({ nom, qte: n * (article(nom)?.lot || 1) }))) return "party";
  const o = recevoir(nom, n); return dest === "gear" && sePorte(o) && porter(o) ? "gear" : "backpack";
}
/** « Buy this item for 15 GP? » : la question du builder, avec sa quantité. `dest` : un des lieux, ou ce qui livre à l'endroit choisi. */
export function acheter(nom, dest, fini) {
  const p = prixNeuf(nom), lot = article(nom)?.lot || 1; let n = 1;
  const fait_ = async (c) => {
    if (c && !payer(c)) return; close(); const ou = await (typeof dest === "function" ? dest(nom, n) : livrer(nom, n, dest)); fini?.(); change(); if (c) annoncerLEcart(-c);
    const o = ou === "backpack" && G.sacs.backpack.find((x) => x.nom === nom); avis({ ico: "ico-heal", titre: `${nom}${n * lot > 1 ? ` ×${n * lot}` : ""}, ${c ? "bought" : "found"}`, sous: `Now ${arrive[ou]}${c ? `, ${direPrix(c)} paid` : ""}`, acts: o && sePorte(o) ? [["Wear it", () => met(o)]] : [] });
  };
  const oui = btn("", "ok", () => fait_(p * n)), q = el("p", {}), dit = () => { const c = p * n, ok = p != null && peut(c); oui.textContent = p == null ? "Buy" : `Buy for ${direPrix(c)}`; oui.disabled = !ok; q.textContent = p == null ? "No known price: the DM sets it. Found keeps the purse as it is." : ok ? "Found adds it without touching the purse." : "Not enough coin in the purse."; };
  dit(); card({ title: p == null ? nom : `Buy this item for ${direPrix(p)}?`, sub: p == null ? "No known price" : lot > 1 ? `${nom}, ${lot} of them` : nom, body: [combien(1, 999, (k) => { n = k; dit(); }), q], acts: [oui, btn("Found", "info", () => fait_(0)), btn("Cancel", "", close)] });
}
