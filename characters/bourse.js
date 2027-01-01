/* La bourse : on écrit un montant, par monnaie, puis on l'ajoute, on le dépense ou on l'envoie. Le même popup sur Gear, Pack et Wares.
   Eric, 01/01 : « la bourse peut être mieux faite dropdown pour envoyer à un autre joueur ». */
import { el, avis } from "./ui.js";
import { F } from "./etat.js";
import { total, PIECES, G, porteur, aUnCommun, commun, lireCommun, direPieces, gagner, depenser, peutDonner, lesAutres, donnerPieces, envoyerPieces, recevoirPieces } from "./coffre.js";
import { ctx } from "./objet.js";

/** Ses cotes, en unités de l'écran (375 × 500) : appuis.js la place avec. */
export const LARGE = 236, HAUT = 308;
const JOUEUR = "j:", SIDEKICK = "s:", MOI = "moi", court = (n) => n.split(/\s+/)[0];
/* ce qu'on a écrit survit au repeint ; lu : quand le groupe a été demandé au serveur */
let montant = {}, vers = "", enRoute = false, mot = "", lu = 0;

/** À qui : les autres joueurs de la campagne, ses sidekicks, et le personnage quand on regarde la bourse d'un sidekick. */
function aQui() {
  const p = porteur(), j = lesAutres(), prenoms = j.map(court), dit = (n) => (prenoms.filter((x) => x === court(n)).length > 1 ? n : court(n));
  return [...(p ? [[MOI, court(F.nom) || "Your character"]] : []), ...j.map((n) => [JOUEUR + n, dit(n)]), ...(ctx.sidekicks?.() || []).filter((s) => s.id !== p?.id).map((s) => [SIDEKICK + s.id, s.nom])];
}
/** Ce qu'on lui a envoyé entre dans sa bourse, et la fiche le dit. */
export async function releverLaBourse() {
  const l = await recevoirPieces(); if (!l.length) return;
  ctx.repeindre?.(); const de = [...new Set(l.map((p) => court(p.de)))].join(", ");
  avis({ ico: "ico-heal", titre: l.length > 1 ? `Coins from ${de}` : `${direPieces(l[0].or)} from ${de}`, sous: l.length > 1 ? l.map((p) => direPieces(p.or)).join(" + ") : "Now in your purse" });
}

export function popupBourse() {
  const ferme = () => { G.bourse = false; montant = {}; mot = ""; ctx.repeindre(); }, v = el("div", { cls: "gear-voile", on: (e) => { if (e.target === v) ferme(); } });
  const champs = {}, somme = () => Object.fromEntries(PIECES.map(([k]) => [k, montant[k] || 0])), rien = () => !PIECES.some(([k]) => montant[k]);
  const pose = (k, n) => { montant[k] = Math.max(0, Math.min(99999, n || 0)); champs[k].value = montant[k] || ""; dit(); };
  const fini = (m) => { montant = {}; mot = m; ctx.repeindre(); };
  const colonne = ([k, m, nom]) => {
    champs[k] = el("input", { cls: "gear-monnaie-saisie", inputmode: "numeric", placeholder: "0", maxlength: 5, "aria-label": `How many ${nom.toLowerCase()} pieces` }); champs[k].value = montant[k] || "";
    champs[k].addEventListener("input", () => { const n = champs[k].value.replace(/\D/g, ""); champs[k].value = n; montant[k] = Number(n); dit(); });
    const cran = (s) => el("button", { type: "button", cls: "gear-monnaie-bouton", "aria-label": `${s > 0 ? "One more" : "One less"} ${m}`, on: () => pose(k, (montant[k] || 0) + s) }, s > 0 ? "+" : "−"), moins = cran(-1); moins.dataset.moins = k;
    const c = el("div", { cls: "gear-monnaie" }, el("span", { cls: "bourse-piece", title: `${nom} pieces` }, m), el("span", { cls: "gear-monnaie-compte", "aria-label": `${G.or[k]} ${nom.toLowerCase()} pieces` }, G.or[k].toLocaleString("en-US")), cran(1), champs[k], moins); c.dataset.piece = k; return c;
  };
  const geste = (ton, t, on) => { const b = el("button", { type: "button", cls: "gear-porte", on }, t); b.dataset.bourse = ton; return b; };
  const plus = geste("plus", "Add", () => { const m = somme(); gagner(m); fini(`${direPieces(m)} added`); });
  const moins = geste("moins", "Spend", () => { const m = somme(); if (depenser(m)) fini(`${direPieces(m)} spent`); });
  const choix = el("select", { cls: "pipeline-dropdown", "aria-label": "Send coins to" }), part = geste("envoi", "Send", envoie), ligne = el("p", { cls: "bourse-mot", role: "status" });
  choix.addEventListener("change", () => { vers = choix.value; dit(); });
  function destinataires() {
    const l = aQui(); if (!l.some(([x]) => x === vers)) vers = "";
    choix.replaceChildren(el("option", { value: "" }, l.length ? "Choose…" : aUnCommun() && !commun.lu && !commun.dit ? "Looking…" : "No one yet"), ...l.map(([x, n]) => el("option", { value: x }, n))); choix.value = vers; choix.disabled = !l.length;
  }
  function dit() {
    const vide = rien(), assez = peutDonner(somme());
    for (const b of v.querySelectorAll("[data-moins]")) b.disabled = !montant[b.dataset.moins];
    plus.disabled = vide || enRoute; moins.disabled = vide || !assez || enRoute; part.disabled = vide || !assez || !vers || enRoute;
    ligne.textContent = enRoute ? "Sending…" : !vide && !assez ? "More than the purse holds" : vide ? mot || "Set an amount, then Add, Spend or Send" : direPieces(somme());
  }
  async function envoie() {
    const m = somme(), a = vers, nom = choix.selectedOptions[0].textContent;
    if (!a.startsWith(JOUEUR)) { if (donnerPieces(m, a === MOI ? null : a.slice(SIDEKICK.length), ctx.sidekicks?.() || [])) fini(`${direPieces(m)} sent to ${nom}`); return; }
    enRoute = true; dit(); const ok = await envoyerPieces(m, a.slice(JOUEUR.length)); enRoute = false;
    if (!ok) { mot = ""; ctx.repeindre(); return avis({ ico: "ico-manage", titre: "The coins did not leave", sous: "The campaign server did not take them. They are still in the purse." }); }
    fini(`${direPieces(m)} sent to ${nom}`); avis({ ico: "ico-manage", titre: `${direPieces(m)} sent to ${nom}`, sous: "In their purse as soon as their sheet is open" });
  }
  v.append(el("div", { cls: "gear-bourse", role: "group", "aria-label": "Purse" },
    el("h3", { cls: "gear-bourse-titre" }, porteur() ? `Purse of ${porteur().nom}` : "Purse"), el("span", { cls: "gear-bourse-total" }, `${total().toLocaleString("en-US")} GP in all`), el("button", { type: "button", cls: "bourse-croix", "aria-label": "Close", on: ferme }, "×"),
    el("div", { cls: "gear-bourse-grille" }, PIECES.map(colonne)), ligne, el("div", { cls: "bourse-rangee" }, plus, moins),
    el("div", { cls: "bourse-rangee" }, el("label", { cls: "sac-destination" }, el("span", { cls: "destination-mot" }, "send to"), choix), part)));
  destinataires(); dit();
  /* le groupe et ce qu'on lui a envoyé se relisent à l'ouverture, pas à chaque repeint */
  if (aUnCommun() && Date.now() - lu > 15000) { lu = Date.now(); lireCommun().then(() => { if (v.isConnected) { destinataires(); dit(); } else if (G.bourse) ctx.repeindre(); return releverLaBourse(); }); }
  return v;
}
