/* Repris de fhpc/ui/builder/x5-ecran.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import * as D from "./x5-disposition.js";
import { pouvoirsDe, coteDe, encorePossibles, basesDe, bonusDe, enPieces, prixSaisi, prixEnPO, PLAFOND_QTE,
  coteDUneVariante, recordDUneVariante, estMunition, LOT_MUNITION } from "./craft.js";
import { DESTINATIONS, montantDeLaBourse, popupDeLaBourse, reglesDeLaBourse } from "./appuis.js";
import { lieuxDEnvoi } from "./collecteur-envoi.js";
import { corpsDuJeton } from "./jeton-objet.js";
import { armerJeton, fantome, MAINTIEN_EQUIPEMENT_MS } from "./appuis.js";
import { nomCrafte, variantesDe } from "./objet-crafte.js";
const estFicheParchemin = () => false, construireX5Parchemin = null;
import { construireX5Soulforge, estFicheSoulforge } from "./x5-soulforge.js";
const px = (v) => `${Math.round(v * 100) / 100}px`;
function elx(balise, classe, texte) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
}
export function feuilleDesCotesX5({ grandEcran = true } = {}) {
  const regles = [`.x5[data-objet="x5"]{flex:0 0 auto;height:${px(D.DALLE.h)}}`];
  for (const o of D.ORGANES) {
    if (o.grandEcran === true && !grandEcran) continue;
    const b = o.cible || o;
    const portee = o.famille && D.ORGANES.some((x) => x !== o && x.nom === o.nom)
      ? `[data-famille="${o.famille}"]` : "";
    const bords = o.sorte === "lune" ? `;background-size:${px(o.l)} ${px(o.h)}` : "";
    regles.push(
      `.x5${portee} [data-organe="${organeDe(o.nom)}"]{position:absolute;left:${px(b.x)};top:${px(b.y)};`
      + `width:${px(b.l)};height:${px(b.h)}${bords}}`);
  }
  regles.push(...reglesDeLaBourse(".x5", D.ORGANES.find((x) => x.nom === "PURSE"), D.DALLE, 0));
  const suivent = D.ORGANES.filter((o) => !o.famille && (o.cible || o).y > hauteurDe("POWER 1")
    && (grandEcran || o.grandEcran !== true));
  regles.push(`.x5[data-pouvoirs="aucun"] [data-organe^="POWER"]{display:none}`);
  for (const o of suivent) {
    const b = o.cible || o;
    regles.push(`.x5[data-pouvoirs="aucun"] [data-organe="${organeDe(o.nom)}"]{top:${px(b.y - D.H_RANGEE)}}`);
  }
  return regles.join("\n");
}
const CLEF_DOM = { PURSE: "purse", MONTANT: "montant", LUNE: "lune" };
function organeDe(nom) { return CLEF_DOM[nom] || nom; }
export function organesDeLaFamille(famille) {
  const siens = D.ORGANES.filter((o) => o.famille === famille);
  const noms = new Set(siens.map((o) => o.nom));
  const garde = (D.COMMUNS_DE || {})[famille];
  const communs = D.ORGANES.filter((o) => !o.famille && !noms.has(o.nom) && (!garde || garde.includes(o.nom)));
  return [...communs, ...siens];
}
function hauteurDe(nom) {
  const o = D.ORGANES.find((x) => x.nom === nom);
  return o ? (o.cible || o).y : Infinity;
}
function menu(nom, valeur, options, surChoix, { aucun = null } = {}) {
  const s = elx("select", "x5-drop");
  s.dataset.organe = nom;
  s.setAttribute("aria-label", nom.toLowerCase());
  const toutes = [...(aucun ? [{ valeur: "", mot: aucun }] : []), ...(options || [])];
  for (const o of toutes) {
    const opt = elx("option", null, o.mot);
    opt.value = o.valeur;
    if (o.inactif) opt.disabled = true;
    if (o.valeur === (valeur ?? "")) opt.selected = true;
    s.append(opt);
  }
  const choisissables = toutes.filter((o) => !o.inactif);
  s.disabled = choisissables.length < 2;
  if (surChoix) s.addEventListener("change", () => surChoix(nom, s.value));
  return s;
}
function encart(cote, status, base, prix, surPrix, alerte, type) {
  const e = elx("section", "x5-encart");
  e.dataset.organe = "ENCART";
  if (!cote.legal) {
    e.dataset.regime = "refus";
    e.append(elx("p", "x5-encart-refus", motDuRefus(cote.raison)));
  } else if (status === "Buying") {
    e.dataset.regime = "buying";
    const unite = prix ?? cote.venteUnitaire;
    const c1 = elx("div", "x5-encart-col");
    c1.append(champ("Price", unite, prix !== null, surPrix));
    const c2 = elx("div", "x5-encart-col x5-encart-droite");
    c2.append(ligne(`Qty ${cote.qte} · Total`, or(unite * cote.paiements)));
    e.append(c1, c2);
  } else {
    e.dataset.regime = "crafting";
    const partBase = cote.coutBase / 2;
    const partMagie = cote.magie / 2;
    const unite = partBase + partMagie;
    const c1 = elx("div", "x5-encart-col x5-encart-couts");
    const t = elx("div", "x5-encart-tete");
    t.append(elx("span", null, "Crafting"), elx("span", null, "Cost"));
    c1.append(t,
      ...(base ? [ligne(base.data.name, or(partBase))] : []),
      ligne("Enchanting", or(partMagie)),
      ligne("Total", or(unite)));
    const c2 = elx("div", "x5-encart-col x5-encart-droite");
    c2.append(ligne("Crafting time", cote.temps || ""));
    const rarete = cote.rarete || cote.categorie;
    c2.append(elx("p", "x5-encart-rarete", rarete ? `${rarete} ${type.toLowerCase()}` : ""));
    c2.append(champ(`Qty ${cote.qte} · Total`, prix ?? unite * cote.paiements, prix !== null, surPrix));
    e.append(c1, c2);
  }
  if (alerte) {
    const a = elx("p", "x5-encart-refus", alerte);
    a.setAttribute("role", "alert");
    e.append(a);
  }
  return e;
}
function champ(clef, valeur, manuel, surPrix) {
  const l = elx("label", "x5-ligne x5-ligne-champ");
  const c = elx("input", "x5-prix");
  c.type = "text";
  c.inputMode = "decimal";
  c.value = or(valeur);
  c.dataset.manuel = manuel ? "oui" : "non";
  c.setAttribute("aria-label", `${clef} — type a total to change it, empty it to go back`);
  if (surPrix) c.addEventListener("change", () => surPrix(c.value));
  else c.disabled = true;
  l.append(elx("span", "x5-ligne-clef", clef), c);
  return l;
}
function ligne(clef, valeur) {
  const l = elx("div", "x5-ligne");
  l.append(elx("span", "x5-ligne-clef", clef), elx("span", "x5-ligne-valeur", valeur));
  return l;
}
function or(n) {
  if (!Number.isFinite(n)) return "—";
  const c = enPieces(n);
  if (!c) return "0 CP";
  if (c.gp) return `${c.gp.toLocaleString("en-US")} GP`;
  if (c.sp) return `${c.sp} SP`;
  return `${c.cp} CP`;
}
export function montantDuStatut(cote, status = "Crafting", prix = null) {
  if (!cote || !cote.legal || status === "Found") return 0;
  if (prix !== null && prix !== undefined) return status === "Buying" ? prix * cote.paiements : prix;
  return status === "Buying" ? cote.venteTotale : cote.craftTotal;
}
function motDuRefus(raison) {
  return {
    "au-dela-de-la-limite": "Beyond Legendary+ — no crafter can make this. Remove a power.",
    "rarete-illisible": "This property has no readable rarity.",
    "sans-propriete": "Choose a bonus or a power first.",
  }[raison] || "Not craftable.";
}
export function construireX5(o = {}) {
  if (o.plan && variantesDe(o.plan.data).length >= 2) return construireX5Variante(o);
  if (estFicheParchemin(o)) return construireX5Parchemin(o, { menu, laBourse, lePied, or, feuilleDesCotesX5 });
  if (estFicheSoulforge(o)) return construireX5Soulforge(o, { menu, laBourse, lePied, or, feuilleDesCotesX5 });
  const { plan = null, bases = [], itemsMagiques = [], choix = {}, fh = true,
    surChoix = null, surAnnuler = null, surEnvoyer = null, surJeton = null, alerte = "",
    bourse = null, bourseOuverte = false, surBourse = null, surFermerBourse = null, surMonnaie = null,
    surDepotVoisin = null } = o;
  const offertesBases = plan ? basesDe(plan, bases) : bases;
  const base = offertesBases.find((b) => b.data.name === choix.base) || offertesBases[0] || null;
  const bonus = plan ? bonusDe(plan) : [];
  const bonusChoisi = bonus.find((b) => b.rarete === choix.bonus) || null;
  const dispos = base ? pouvoirsDe(base, itemsMagiques) : [];
  const parNom = new Map(dispos.map((r) => [r.data.name, r]));
  const pris = (choix.pouvoirs || []).map((n) => parNom.get(n)).filter(Boolean);
  const status = choix.status || "Crafting";
  const qteParDefaut = estMunition(base) ? LOT_MUNITION : 1;
  const qte = Math.max(1, Math.min(PLAFOND_QTE, Math.floor(Number(choix.qte)) || qteParDefaut));
  const cote = coteDe({
    base, bonus: bonusChoisi && bonusChoisi.rarete, qte,
    pouvoirs: pris.map((p) => p.data.rarity),
  });
  const n = elx("section", "x5");
  n.dataset.objet = "x5";
  n.dataset.ecran = "X5";
  n.setAttribute("role", "group");
  n.setAttribute("aria-label", "Blueprint");
  n.dataset.status = status.toLowerCase();
  const feuille = elx("style");
  feuille.setAttribute("data-fhpc", "x5");
  feuille.textContent = feuilleDesCotesX5({ grandEcran: Boolean(o.lune) });
  n.append(feuille);
  if (!dispos.length) n.dataset.pouvoirs = "aucun";
  const titre = elx("h2", "x5-titre", "Blueprint");
  titre.dataset.organe = "TITRE";
  n.append(titre);
  const type = plan && plan.data && plan.data.category === "armor" ? "Armor" : "Weapon";
  n.append(
    menu("TYPE", type, [{ valeur: type, mot: type }], null),
    menu("ITEM", base && base.data.name,
      offertesBases.map((b) => ({ valeur: b.data.name, mot: b.data.name })), surChoix),
    menu("BONUS", bonusChoisi && bonusChoisi.rarete,
      bonus.map((b) => ({ valeur: b.rarete, mot: b.mot })), surChoix, { aucun: "—" }));
  for (const [i, nom] of [[0, "POWER 1"], [1, "POWER 2"]]) {
    const autres = pris.filter((_, k) => k !== i);
    const socle = [bonusChoisi && bonusChoisi.rarete, ...autres.map((p) => p.data.rarity)].filter(Boolean);
    const offerts = encorePossibles(socle, dispos).filter((r) => !autres.includes(r));
    n.append(menu(nom, pris[i] ? pris[i].data.name : "",
      offerts.map((r) => ({ valeur: r.data.name, mot: r.data.name })), surChoix, { aucun: "—" }));
  }
  n.append(
    menu("STATUS", status, ["Crafting", "Buying", "Found"].map((v) => ({ valeur: v, mot: v })), surChoix),
    menu("QTY", String(qte), Array.from({ length: PLAFOND_QTE }, (_, k) => ({ valeur: String(k + 1), mot: String(k + 1) })), surChoix));
  const prix = prixSaisi(choix.prix);
  if (status !== "Found" || alerte) {
    n.append(encart(cote, status, base, prix, surChoix ? (v) => surChoix("PRIX", v) : null, alerte, type));
  }
  n.append(phraseDuStatut(status));
  const nomDuJeton = nomCrafte({ base: base ? base.data.name : "", bonus: bonusChoisi ? bonusChoisi.mot : null,
    pouvoirs: pris.map((p) => p.data.name) });
  const destination = choix.destination || "backpack";
  const destOk = lieuxDEnvoi(DESTINATIONS, choix).some((d) => d.valeur === destination && d.actif);
  const compose = Boolean(bonusChoisi) || pris.length > 0;
  const pret = Boolean(surEnvoyer) && Boolean(base) && cote.legal && compose && destOk;
  const envoi = () => ({
    base, bonus: bonusChoisi, pouvoirs: pris, cote, status, destination,
    cout: enPieces(montantDuStatut(cote, status, prix)),
  });
  const jeton = elx("button", "wares-jeton x5-jeton");
  jeton.type = "button";
  jeton.dataset.organe = "JETON";
  jeton.setAttribute("aria-label", `${nomDuJeton} — preview`);
  jeton.append(...corpsDuJeton({ nom: nomDuJeton }));
  if (surJeton && base) {
    const apercu = () => surJeton({ nom: nomDuJeton, base, bonus: bonusChoisi, pouvoirs: pris, cote, status });
    if (surDepotVoisin) jetonAuVoisin(jeton, { apercu, pret, envoi, surDepotVoisin });
    else jeton.addEventListener("click", apercu);
  } else jeton.disabled = true;
  n.append(jeton);
  n.append(...laBourse({ bourse, bourseOuverte, surBourse, surFermerBourse, surMonnaie }));
  if (o.lune) n.append(o.lune);
  n.append(...lePied({ destination, lieux: lieuxDEnvoi(DESTINATIONS, choix), surChoix, surAnnuler, pret,
    pourquoi: !compose ? "choose a bonus or a power first"
      : !cote.legal ? "this assembly is not craftable" : "not available here",
    envoyer: () => surEnvoyer(envoi()) }));
  return { noeud: n, cote };
}
function phraseDuStatut(status) {
  const phrase = elx("p", "x5-phrase", {
    Found: "You found it, it's a gift, or you stole it: it's free. Tap Send to put it in your equipment.",
    Buying: "Tap Send: the price × the quantity is taken from your purse, and the item goes to your equipment.",
  }[status] || "Tap Send: the total is taken from your purse, and the crafted item goes to your equipment.");
  phrase.dataset.organe = "PHRASE";
  return phrase;
}
export function jetonAuVoisin(jeton, { apercu, pret, envoi, surDepotVoisin }) {
  armerJeton(jeton, {
    maintien: MAINTIEN_EQUIPEMENT_MS,
    grammaire: true,
    cle: "x5:voisin",   // 🖐️ LOT 361 — LE jeton de l'écran en double écran : ce qui survit à un repeint
    onVoir: apercu,
    onTap: () => {},
    onLever: (x, y) => fantome.lever(jeton, x, y),
    onBouger: (x, y) => fantome.suivre(x, y),
    onPoser: () => fantome.ranger(),
    onDepot: () => {},
    onDepotVoisin: pret ? (creneau, cible) => surDepotVoisin({ envoi: envoi(), cible }) : undefined,
    accepteVoisin: (cible) => cible.dataset.creneau === "collecteur",
  });
  jeton.addEventListener("click", (ev) => { if (ev && ev.detail === 0) apercu(); });
}
function laBourse({ bourse, bourseOuverte, surBourse, surFermerBourse, surMonnaie }) {
  const purse = elx("button", "gear-bouton");
  purse.type = "button";
  purse.dataset.organe = "purse";
  purse.setAttribute("aria-label", "Purse");
  if (surBourse) purse.addEventListener("click", surBourse);
  const out = [purse, montantDeLaBourse({ bourse })];
  if (bourseOuverte) out.push(popupDeLaBourse({ bourse, surFermerBourse, surMonnaie }));
  return out;
}
const MOT_SEND = D.ORGANES.find((o) => o.nom === "SEND").mot;
function lePied({ destination, lieux, surChoix, surAnnuler, pret, pourquoi, envoyer, mot = MOT_SEND }) {
  const dit = mot.replace(/\s+/g, " ");
  const cancel = elx("button", "x5-porte", "Cancel");
  cancel.type = "button"; cancel.dataset.organe = "CANCEL";
  if (surAnnuler) cancel.addEventListener("click", surAnnuler);
  const send = elx("button", "x5-porte", mot);
  send.type = "button"; send.dataset.organe = "SEND";
  send.disabled = !pret;
  if (pret) {
    send.setAttribute("aria-label", `${dit} — create the item and put it in the character's equipment`);
    send.addEventListener("click", envoyer);
  } else {
    send.title = `${dit} — ${pourquoi}`;
    send.setAttribute("aria-label", `${dit} — not available: ${pourquoi}`);
  }
  return [cancel,
    menu("SEND TO", destination,
      lieux.map((d) => ({ valeur: d.valeur, mot: d.mot, inactif: !d.actif })), surChoix),
    send];
}
const MOT_DE_CATEGORIE = { "wondrous-item": "wondrous item", potion: "potion", wand: "wand",
  ring: "ring", rod: "rod", staff: "staff", scroll: "scroll" };
function construireX5Variante(o) {
  const { plan, plansFreres = [], valeurDe = null, choix = {}, fh = true,
    surChoix = null, surAnnuler = null, surEnvoyer = null, surJeton = null, alerte = "",
    bourse = null, bourseOuverte = false, surBourse = null, surFermerBourse = null, surMonnaie = null,
    surDepotVoisin = null } = o;
  const variantes = variantesDe(plan.data);
  const variante = variantes.find((v) => v.mot === choix.variante) || variantes[0];
  const status = choix.status || "Crafting";
  const qte = Math.max(1, Math.min(PLAFOND_QTE, Math.floor(Number(choix.qte)) || 1));
  const fini = recordDUneVariante(plan, variante.mot);
  const valeur = valeurDe && fini ? prixEnPO((valeurDe(fini) || {}).cout || "") : NaN;
  const cote = coteDUneVariante({ variante, valeur, qte });
  const n = elx("section", "x5");
  n.dataset.objet = "x5";
  n.dataset.ecran = "X5";
  n.dataset.famille = "variante";
  n.setAttribute("role", "group");
  n.setAttribute("aria-label", "Blueprint");
  n.dataset.status = status.toLowerCase();
  const feuille = elx("style");
  feuille.setAttribute("data-fhpc", "x5");
  feuille.textContent = feuilleDesCotesX5({ grandEcran: Boolean(o.lune) });
  n.append(feuille);
  n.dataset.pouvoirs = "aucun";
  const titre = elx("h2", "x5-titre", "Blueprint");
  titre.dataset.organe = "TITRE";
  n.append(titre);
  const motDuPlan = (r) => String(r.data.name).replace(/,\s*\+1,\s*\+2,?\s*or\s*\+3\s*$/i, "");
  const memes = plansFreres.filter((r) => r && r.data && r.data.category === plan.data.category);
  const freres = memes.some((r) => r.data.name === plan.data.name) ? memes : [plan, ...memes];
  n.append(
    menu("PLAN", plan.data.name, freres.map((r) => ({ valeur: r.data.name, mot: motDuPlan(r) })), surChoix),
    menu("VARIANT", variante.mot, variantes.map((v) => ({ valeur: v.mot, mot: v.detail ? `${v.mot} · ${v.detail}` : v.mot })), surChoix));
  n.append(
    menu("STATUS", status, ["Crafting", "Buying", "Found"].map((v) => ({ valeur: v, mot: v })), surChoix),
    menu("QTY", String(qte), Array.from({ length: PLAFOND_QTE }, (_, k) => ({ valeur: String(k + 1), mot: String(k + 1) })), surChoix));
  const prix = prixSaisi(choix.prix);
  const type = MOT_DE_CATEGORIE[plan.data.category] || "item";
  if (status !== "Found" || alerte) {
    n.append(encart(cote, status, null, prix, surChoix ? (v) => surChoix("PRIX", v) : null, alerte, type));
  }
  n.append(phraseDuStatut(status));
  const destination = choix.destination || "backpack";
  const destOk = lieuxDEnvoi(DESTINATIONS, choix).some((d) => d.valeur === destination && d.actif);
  const pret = Boolean(surEnvoyer) && cote.legal && destOk;
  const envoi = () => ({ plan, variante, cote, status, destination,
    cout: enPieces(montantDuStatut(cote, status, prix)) });
  const jeton = elx("button", "wares-jeton x5-jeton");
  jeton.type = "button";
  jeton.dataset.organe = "JETON";
  jeton.setAttribute("aria-label", `${variante.nom} — preview`);
  jeton.append(...corpsDuJeton({ nom: variante.nom }));
  if (surJeton) {
    const apercu = () => surJeton({ nom: variante.nom, plan, variante, cote, status });
    if (surDepotVoisin) jetonAuVoisin(jeton, { apercu, pret, envoi, surDepotVoisin });
    else jeton.addEventListener("click", apercu);
  } else jeton.disabled = true;
  n.append(jeton);
  n.append(...laBourse({ bourse, bourseOuverte, surBourse, surFermerBourse, surMonnaie }));
  if (o.lune) n.append(o.lune);
  n.append(...lePied({ destination, lieux: lieuxDEnvoi(DESTINATIONS, choix), surChoix, surAnnuler, pret,
    pourquoi: !cote.legal ? "this item has no readable value" : "not available here",
    envoyer: () => surEnvoyer(envoi()) }));
  return { noeud: n, cote };
}
export { PLAFOND_QTE };
