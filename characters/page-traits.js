/* Les capacités : classe, sous-classe, espèce, dons. Celles qui se comptent portent leurs losanges et leur jet. */
import { el, card, close, btn } from "./ui.js";
import { F, S, duree, encours, tient, uses, left, spent, spend } from "./etat.js";
import { damage, fmt, optDegats } from "./jets.js";
import { avec } from "./menu.js";
import { estCiel, ligneCiel } from "./ciel.js";
import { rangDesFormes } from "./formes-ecran.js";
import { citeFate } from "./sources.js";
import { modeleTrait, modeleGroupe } from "./cartes-fiche.js";

let outils = null; // { pips, redessiner }
export const brancher = (o) => { outils = o; };
/** Le groupe d'une ligne, son titre : la carte y lit sa famille. */
const titreDe = (t) => F.traits.find(([, l]) => l.includes(t))?.[0] || "";
/** Ce qui peut être en cours chez lui : Rage, et les capacités de ENCOURS. */
export const durables = () => tous().filter((t) => t[2]?.rage || duree(t));
export const actif = ([n, , o]) => (o?.rage ? S.rage : encours(n));
export const arrete = ([n, , o]) => { if (o.rage) S.rage = false; else S.etats = S.etats.filter((x) => x !== n); };
/** Une utilisation dépensée, et la capacité est en cours. */
export const commence = ([n, , o]) => { spend(o.res, o.cout || 1); if (o.aussi && uses(o.aussi[0])) spend(...o.aussi); if (o.rage) { S.rage = true; S.conc = null; } else { tient(n); if (o.temp) S.temp = Math.max(S.temp, o.temp); } };
export const tous = () => F.traits.flatMap(([, l]) => l);

function carte(ligne_, groupe) {
  const [n, , o = {}] = ligne_, titre = n;
  const r = o.res && uses(o.res), prix = o.cout || 1, aussi = o.aussi && uses(o.aussi[0]) ? o.aussi : null, reste = r && left(o.res), court = r && (reste < prix || (aussi && left(aussi[0]) < aussi[1])), paie = () => { if (r) spend(o.res, prix); if (aussi) spend(...aussi); }, fait = (f) => () => { f(); close(); outils.redessiner(); }, acts = [];
  if (o.rend) { const [k, n] = o.rend, u = uses(k); acts.push(btn(`Use it, up to ${n} ${u.n} back`, "ok", fait(() => { if (r) spend(o.res); if (o.roll) S.hp = Math.min(F.max, S.hp + damage(titre, o.roll.slice(0, 3), "healing")); S.used[k] = Math.max(0, spent(k) - n); }), r && !reste)); }
  else if (o.rage) acts.push(S.rage ? btn("End the Rage", "ko", fait(() => arrete(ligne_))) : btn("Rage", "ok", fait(() => commence(ligne_)), !reste));
  else if (r && duree(ligne_)) acts.push(encours(n) ? btn("End it", "ko", fait(() => arrete(ligne_))) : btn(`Start, ${duree(ligne_)[0]}`, "ok", fait(() => commence(ligne_)), court));
  else if (o.heal) acts.push(btn(`Use it, ${fmt(o.heal)}`, "ok", fait(() => { paie(); S.hp = Math.min(F.max, S.hp + damage(n, o.heal, "healing")); }), court));
  else if (o.roll) {
    const lance = () => damage(n, o.roll.slice(0, 3), o.roll[3]);
    acts.push(avec(btn(`${r ? "Use it, " : "Roll "}${fmt(o.roll)}`, "ok", fait(() => { paie(); lance(); }), court), () => optDegats(n, o.roll)));
    if (r && o.encore) acts.push(avec(btn(`Roll again, ${fmt(o.roll)}`, "", fait(lance)), () => optDegats(n, o.roll))); // les tours suivants : rien à dépenser
  }
  else if (o.font) acts.push(...[2, 3, 5, 6, 7].slice(0, F.mag.slots.length).map((c, i) => btn(`Level ${i + 1} slot, ${c} points`, "ok", fait(() => { spend("sp", c); S.slots[i]--; }), reste < c || !S.slots[i])));
  else if (r) acts.push(btn(prix > 1 ? `Spend ${prix}` : "Use one", "ok", fait(() => { paie(); if (o.temp) S.temp = Math.max(S.temp, o.temp); if (o.pact) S.pact = Math.max(0, S.pact - 1); }), court));
  card({ m: modeleTrait(ligne_, groupe || titreDe(ligne_)), log: true, acts });
}
/** Une ligne : le nom ouvre la carte ; un compteur se touche tout de suite. */
export const ligne = (t) => {
  if (estCiel(t)) return ligneCiel(t);
  const [n, sub, o = {}] = t, r = o.res && uses(o.res), ouvre = () => carte(t), on = (o.rage && S.rage) || (duree(t) && encours(n));
  return avec(el("div", { cls: (r ? "large" : "") + (on ? " vit" : "") }, el("button", { cls: "nw", on: ouvre }, n, el("small", {}, !on ? sub : o.rage ? `Raging: +${F.rage || 2} damage with Strength, Resistance to weapon damage` : `Active: ${duree(t)[1]}`)), r && compteur(o.res)), ouvre);
};
export function compteur(k) {
  const r = uses(k);
  if (r.max < 5) return outils.pips(r.max, spent(k), (v) => { S.used[k] = v; }, r.n);
  const pas = (n, mot) => el("button", { cls: "tch", "aria-label": `${mot} ${r.n}`, disabled: n > 0 ? !left(k) : !spent(k), on: () => { spend(k, n); outils.redessiner(); } }, n > 0 ? "−" : "+");
  return el("span", { cls: "pas-a-pas" }, pas(1, "Spend one of"), el("b", {}, `${left(k)}/${r.max}`), pas(-1, "Give back one of"));
}
export const liste = (l) => el("div", { cls: "slots trs" }, l.flatMap((t) => (t[0] === "Wild Shape" ? [ligne(t), rangDesFormes()] : [ligne(t)])));
/* le titre d'un groupe ouvre la carte de la classe, de la sous-classe, de l'espèce */
const titreOuvert = (titre) => { const m = modeleGroupe(titre); return m ? el("button", { cls: "h-carte", "aria-label": `${titre}, open the card`, on: () => card({ m, log: true }) }, citeFate(titre)) : citeFate(titre); };
export const pageTraits = () => F.traits.map(([titre, l]) => [el("h2", {}, titreOuvert(titre)), liste(l)]).flat();
export const parAction = (a) => tous().filter(([, , o]) => o?.a === a);
export const opportunite = () => el("div", { cls: "slots trs" }, ligne(["Opportunity Attack", "Reaction, one melee attack"]));
