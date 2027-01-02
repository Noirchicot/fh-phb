/* La carte d'un objet, la même sur Gear, Pack et Wares, et les gestes qui valent partout : le boire, le vendre, l'acheter. */
import { el, card, close, btn, avis, rnd, show } from "./ui.js";
import { F, S, essaie } from "./etat.js";
import { fait, attaqueDe, autreNom } from "./calcul.js";
import { damage } from "./jets.js";
import { annoncerLEcart } from "./monnaie.js";
import { modeleObjet } from "./cartes-fiche.js";
import { G, article, ranger, avecTexte, valeur, direPrix, peut, payer, encaisser, recevoir, retirer, deposer, porter, sePorte, aUnCommun, basesDe, chargesDe, porteur, confier } from "./coffre.js";

/** Ce que la fiche prête aux trois écrans : trouver une attaque, en faire la carte, se redessiner. */
export const ctx = { attaque: null, carte: null, redessiner: null, chiffres: null, repeindre: null };
/** Quelque chose a été mis ou retiré du corps : les nombres d'abord, l'écran ensuite. */
export const change = () => { ctx.chiffres(); ctx.repeindre(); };

const SOINS = { "Potion of Healing": [2, 4, 2], "Potion of Greater Healing": [4, 4, 4], "Potion of Superior Healing": [8, 4, 8], "Potion of Supreme Healing": [10, 4, 20] };

/** Sa classe d'armure avec cet objet sur lui, à la place de l'armure ou du bouclier qu'il porte. */
function avecLui(o, x) {
  const b = Object.fromEntries(Object.entries(G.boites).filter(([, y]) => { const z = y && fait(y); return y && !(x.armure && z.armure) && !(x.bouclier && z.bouclier); }));
  return essaie({ ...b, essai: { ...o, equipped: true, attuned: true } }).ac;
}

/* ── les charges ── Eric, 28/12 : « Oui on compte les charges ». L'objet garde ce qu'il a dépensé (`ch`) ; la fiche l'enregistre avec le reste. */
function ligneDesCharges(o, c) {
  const reste = () => c.max - Math.min(c.max, o.ch || 0), b = el("b", { "aria-live": "polite" }), aube = c.aube === "all" ? "all" : c.aube && (c.aube[0] ? `${c.aube[0]}d${c.aube[1]}${c.aube[2] ? " + " + c.aube[2] : ""}` : String(c.aube[2]));
  const moins = el("button", { cls: "tch", "aria-label": "Spend a charge", on: () => pose((o.ch || 0) + 1) }, "−"), plus = el("button", { cls: "tch", "aria-label": "Give a charge back", on: () => pose((o.ch || 0) - 1) }, "+");
  /* la case « Uses » de la carte suit les boutons */
  const uses = () => [...document.querySelectorAll(".fc-voile .fc-faits dt")].find((d) => d.textContent === "Uses")?.nextSibling;
  const dit = () => { b.textContent = `${reste()} / ${c.max}`; moins.disabled = !reste(); plus.disabled = !o.ch; const u = uses(); if (u && b.isConnected) u.textContent = `${reste()} of ${c.max}`; };
  function pose(v) { const n = Math.max(0, Math.min(c.max, v)); if (n) o.ch = n; else delete o.ch; dit(); }
  const leve = () => { const des = c.aube === "all" ? [] : Array.from({ length: c.aube[0] }, () => rnd(c.aube[1])), n = c.aube === "all" ? c.max : des.reduce((a, x) => a + x, 0) + c.aube[2], avant = reste(); pose((o.ch || 0) - n);
    show(o.nom, `${aube === "all" ? "all" : aube} charges at dawn`, reste() - avant, des.map((x) => ({ sides: c.aube[1], result: x }))); };
  dit(); return el("div", { cls: "ln qt chg" }, el("span", {}, "Charges"), moins, b, plus, aube && btn(`Dawn, ${aube}`, "sm", leve));
}

/** La carte d'un objet, sien ou en rayon : ce que `card` attend. Ses charges se comptent au-dessus de son texte.
    @param {object} o l'objet @param {{neuf?:boolean, sous?:string}} p neuf : en rayon ; sous : où il est, quand ce n'est pas sur lui */
export function carteObjet(o, { neuf = false, sous } = {}) {
  /* l'arme d'un sidekick ne se lit pas avec les chiffres du personnage */
  const nom = o.nom.replace(/, second$/, ""), x = fait(o), arme = porteur() ? null : ctx.attaque(o.nom) || ctx.attaque(nom) || attaqueDe(F, { ...o, attuned: true }), protege = x.armure || x.bouclier || x.magie?.ac || x.magie?.base, ch = chargesDe(nom);
  const c = arme && !neuf ? ctx.carte(arme, o) : { apres: [], acts: [] }, m = modeleObjet(o, { neuf, attaque: arme, tags: [sous] });
  return { ...c, m, log: true, avant: [], apres: [...c.apres, neuf && ch && el("p", {}, el("b", {}, "Charges."), " The sheet counts them once the item is yours.")].filter(Boolean),
    pied: !neuf && ch ? [ligneDesCharges(o, ch)] : neuf && protege && !porteur() ? [el("p", { cls: "note" }, "On you: ", el("b", {}, `Armor Class ${avecLui(o, x)}`), `, now ${F.ac}`)] : [] };
}
/** `carteObjet`, une fois son texte venu : `suite` reçoit la carte. */
export const lireObjet = (o, p, suite) => avecTexte(o.nom, () => suite(carteObjet(o, p)));
/** Montre la carte, avec d'autres boutons que ses jets. */
export const carte = (c, ...plus) => card({ ...c, acts: [...(c.acts || []), ...plus.flat()] });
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
  if (s && porteur()) { porteur().soigne(damage(o.nom, s, "healing")); ctx.repeindre(); } // la potion d'un sidekick le soigne, lui
  else if (s) { S.hp = Math.min(F.max, S.hp + damage(o.nom, s, "healing")); ctx.redessiner(); }
  else { ctx.repeindre(); avis({ ico: "ico-heal", titre: `${o.nom}, used`, sous: "One less in the pack" }); }
}
/** Détruire ce qu'il a : la carte le propose à son pied, la question le confirme ; d'une pile, autant qu'il dit. `retire(n)` l'ôte de là où il est. */
export function detruire(o, retire = (n) => retirer(o, n), sous = "It is gone for good") {
  let n = o.qte; const b = btn("", "ko", () => { close(); retire(n); }), dit = () => { b.textContent = o.qte > 1 ? `Destroy ${n === o.qte ? `all ${n}` : n}` : "Destroy"; };
  dit(); card({ title: `Destroy ${o.nom}?`, sub: sous, body: [combien(n, o.qte, (k) => { n = k; dit(); })].filter(Boolean), acts: [b, btn("Cancel", "", close)] });
}
/* ── passer un objet du sac à un sidekick, ou d'un sidekick au personnage (Gear le fait aussi, par « Send ») ── */
const autres = () => (ctx.sidekicks?.() || []).filter((s) => s.id !== porteur()?.id);
export const motPasser = () => (porteur() || autres().length ? "Hand over…" : null);
export function passer(o) {
  const moi = F.nom.split(/\s+/)[0] || "Your character", tous = ctx.sidekicks?.() || [];
  const va = (vers, nom) => { retirer(o, o.qte); confier({ ...o }, vers, tous); close(); ctx.repeindre(); avis({ ico: "ico-manage", titre: `${o.nom}, handed over`, sous: `Now in the pack of ${nom}` }); };
  card({ title: "Hand over", sub: o.nom + (o.qte > 1 ? ` ×${o.qte}` : ""), body: [el("p", {}, "The whole stack goes to the pack of the one you choose.")], acts: [porteur() && btn(moi, "ok", () => va(null, moi)), ...autres().map((s) => btn(s.nom, "ok", () => va(s.id, s.nom)))] });
}
export const motBoire = (o) => { const s = soin(o); return s ? `Drink it, ${s[0]}d${s[1]} + ${s[2]}` : estBu(o) ? "Use it now" : null; };
/** L'équipement se revend la moitié de son prix ; le DM peut toujours en décider autrement, la bourse s'écrit à la main. */
export function vendre(o, retire = (n) => retirer(o, n)) {
  const v = valeur(o.nom, o.note), plein = article(o.nom)?.gemme || article(o.nom)?.plein; if (v == null) return refus("No known price", `Nothing in the shop says what ${o.nom} is worth. Agree on a price with the DM, then write it in the purse.`);
  let n = 1; const moitie = (k) => Math.floor((v * k) / (plein ? 1 : 2)), b = btn("", "ok", () => { const c = moitie(n); retire(n); encaisser(c); close(); change(); annoncerLEcart(c); }), dit = () => { b.textContent = `Sell for ${direPrix(moitie(n))}`; };
  dit(); card({ title: `Sell ${o.nom}?`, sub: plein ? "The market buys it back at its full price" : "The shop gives half the price", body: [combien(1, o.qte, (k) => { n = k; dit(); }), el("p", {}, `Worth ${direPrix(v)}${o.qte > 1 ? " each" : ""}.`)], acts: [b, btn("Cancel", "", close)] });
}
export async function donner(o, n = o.qte, poche) {
  if (!(await deposer({ ...o, qte: n }, poche))) { refus("The party storage did not answer", `${o.nom} is still with you. Try again in a moment.`); return false; }
  retirer(o, n); return true;
}
/** Donne au groupe ce qui n'est pas encore dans le sac : un achat, un objet de Gear. Sans réponse, il va au sac. */
export async function donnerNeuf(o, poche) {
  const l = G.sacs.backpack, { poches } = G, x = { ...o, sac: undefined, equipped: false }; l.push(x); // dans le sac en attendant : une page fermée trop tôt ne le perd pas
  const pris = await deposer(x, poche), k = l.indexOf(x); if (k >= 0) l.splice(k, 1); if (pris) return true;
  ranger(x, l, poches); refus("The party storage did not answer", `${o.nom} is in your pack. Try again in a moment.`); return false;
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
  if (!a.plus && bases.length < 2) return suite(a.livre && bases.length ? `${nom}, ${bases[0]}` : nom); // la fiche lit la base dans le nom
  const liste = (mot, l) => el("label", { cls: "ln ch-l" }, el("span", {}, mot), el("select", { cls: "pipeline-dropdown" }, l.map(([v, m]) => el("option", { value: v }, m))));
  const b = bases.length > 1 && liste("Made from", bases.map((x) => [x, x])), n = a.plus && liste("Bonus", a.plus.map((p, i) => [i + 1, `+${i + 1}, ${direPrix(p)}`])), lu = (x) => x.querySelector("select").value;
  card({ title: nom, sub: "Which one?", body: [b, n].filter(Boolean), acts: [btn("Choose", "ok", () => suite(a.plus ? `${b ? lu(b) : bases[0] || court} +${lu(n)}` : `${nom}, ${lu(b)}`)), btn("Cancel", "", close)] });
}
export const prixNeuf = (nom) => { const v = valeur(nom); return v == null ? null : Math.round(v * (article(nom)?.lot || 1)); };
export const arrive = { backpack: "in the pack", gear: "on you", sol: "on the ground", party: "in the party storage" };
/** Ce qu'un article donne une fois pris : son lot, et la note de celui qui l'a fabriqué. */
export const objetNeuf = (nom, n, note) => ({ nom, qte: n * (article(nom)?.lot || 1), equipped: false, attuned: false, locked: false, ...(note ? { note } : {}) });
/** Livre un article déjà payé, là où il doit aller. */
export async function livrer(nom, n, dest, note) {
  if (dest === "party" && aUnCommun() && !article(nom)?.dedans && (await deposer(objetNeuf(nom, n, note)))) return "party";
  const o = note && !article(nom)?.dedans ? ranger(objetNeuf(nom, n, note)) : recevoir(nom, n); return dest === "gear" && sePorte(o) && porter(o) ? "gear" : "backpack";
}
/** Comment l'a-t-il eu ? Eric, 02/01 : « Le drag de wares à ailleurs doit demander, crafted, found ou bought », « préciser le prix de chacune des
    opérations ». Fabriqué, il coûte la moitié en matières (la règle du SRD, celle de Blueprint), arrondie au cuivre du dessus, et le dit sur sa
    carte ; une gemme, une œuvre d'art ne se fabriquent pas. `dest` : un des lieux, ou ce qui livre à l'endroit choisi ; `ou` : le nom de cet endroit. */
const LIEUX = { backpack: "Backpack - drop", gear: "Gear", party: "Party - drop" };
export function acheter(nom, dest, fini, ou = LIEUX[dest]) {
  const p = prixNeuf(nom), a = article(nom), lot = a?.lot || 1, fabrique = !a?.gemme && !a?.plein; let n = 1;
  const prix = { bought: () => (p == null ? null : p * n), crafted: () => (p == null || !fabrique ? null : Math.ceil(p / 2) * n), found: () => 0 };
  const prend = async (mot) => {
    const c = prix[mot](); if (c && !payer(c)) return; close(); const note = mot === "crafted" ? `Crafted by ${F.nom}` : undefined, la = await (typeof dest === "function" ? dest(nom, n, note) : livrer(nom, n, dest, note)); fini?.(); change(); if (c) annoncerLEcart(-c);
    const o = la === "backpack" && G.sacs.backpack.find((x) => x.nom === nom); avis({ ico: "ico-heal", titre: `${nom}${n * lot > 1 ? ` ×${n * lot}` : ""}, ${mot}`, sous: `Now ${arrive[la]}${c ? `, ${direPrix(c)} paid` : ""}`, acts: o && sePorte(o) ? [["Wear it", () => met(o)]] : [] });
  };
  const geste = (mot, dit) => { const s = el("small"), b = btn("", "prov", () => prend(mot)); b.append(el("b", {}, dit), s); return { b, mot, s }; };
  const trois = [geste("bought", "Bought"), geste("crafted", "Crafted"), geste("found", "Found")], q = el("p", { cls: "note" });
  const dit = () => {
    for (const { b, mot, s } of trois) { const c = prix[mot](); s.textContent = mot === "found" ? "free" : c == null ? "no price" : direPrix(c); b.disabled = c == null || !peut(c); }
    q.textContent = p == null ? "No known price: the DM sets it. Found keeps the purse as it is." : !peut(prix.crafted() ?? prix.bought()) ? "Not enough coin in the purse." : !fabrique ? "It cannot be crafted." : "Crafted costs half the price, in raw materials.";
  };
  dit(); card({ title: nom, sub: `How did you get it?${ou ? ` It goes to ${ou}.` : ""}`, body: [lot > 1 && el("p", {}, `They come ${lot} at a time.`), combien(1, 999, (k) => { n = k; dit(); }), q].filter(Boolean), acts: [...trois.map((t) => t.b), btn("Cancel", "", close)] });
}
