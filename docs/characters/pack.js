/* Pack : le sac du builder, douze places par écran, rangé en sacoches, avec le sac commun de la campagne. Glisser range ; le
   collecteur et Send portent l'objet, le donnent au groupe ou le vendent. « edit sections » ajoute une sacoche, la renomme,
   l'efface ou la déplace sur la roue, comme dans le builder. */
import { el, card, close, btn } from "./ui.js";
import { construireLeSac, poserLesDalles, CASES_DU_SAC, COLS_GRILLE } from "./sac-ecran.js"; // douze cases, comme CASES dans coffre.js
import { fait } from "./calcul.js";
import { G, article, commun, lireCommun, reprendre, aUnCommun, atelier, encombrement, capacite, pesee, lb, sePorte, porteur, confierLeCommun, ranger, poserSur, portesDuCorps, DEPOT, PARTY, pocheDe, surLui, laisses, partDuCommun, auGroupeEst, sacDuGroupe, nomDuSac, nomsDuGroupe, changerLesSacs, changerDeSac, sacPlein, nomNeuf, pocheNeuve } from "./coffre.js";
import { ctx, change, lireObjet, carte, met, boire, motBoire, vendre, donner, donnerNeuf, motPasser, passer, detruire } from "./objet.js";
import { tally } from "./wares.js";
import { ouEstLeCommun, rendreLePoidsTouchable } from "./poids.js";
import { F } from "./etat.js";
import { sure } from "./portrait.js";

/** dalle : l'écran du sac qu'on regarde ; col : ce que tient le collecteur, un objet du sac ou la clef d'un objet du groupe ;
    edition : « edit sections » est ouvert ; renommage : le nom de la sacoche sous la loupe s'écrit ; porteur : la sacoche dont on choisit le porteur */
const P = { dalle: 0, vue: null, col: null, dest: "gear", edition: false, renommage: false, porteur: null };
const siens = () => G.sacs.backpack, duGroupe = (c) => typeof c === "string" && c[0] === "p", objet = (c) => (duGroupe(c) ? commun.items.find((i) => "p" + i.id === c) : siens()[Number(c?.slice(1))]);
/** La clef de ce que tient le collecteur, ou null : l'objet a pu partir, ou changer de rang. */
const tenue = () => { if (!P.col || duGroupe(P.col)) return P.col; const i = siens().indexOf(P.col); return i < 0 ? null : "b" + i; };
const lache = (c) => { if (tenue() === c) P.col = null; };
const repeins = () => ctx.repeindre();

/* ── les sacoches ── */
const dans = (id) => siens().filter((o) => pocheDe(o) === id), nomDe = (p) => (p.id === DEPOT ? "Backpack - drop" : auGroupeEst(p) ? nomDuSac(p.id) : p.nom);
/* le groupe : ce qu'on y voit, et tout ce qui y est, mis de côté pour un autre compris */
const duSacCommun = (id) => commun.items.filter((i) => sacDuGroupe(i) === id), toutDuSac = (id) => commun.tout.filter((i) => sacDuGroupe(i) === id);
const visible = (p) => !auGroupeEst(p) || (aUnCommun() && nomDuSac(p.id) !== null);
/** Les écrans du sac, dans l'ordre de la roue : un par sacoche ; d'autres seulement pour ce qu'une sacoche d'avant tient en trop. */
function ecrans() {
  const l = [];
  for (const p of siennes()) {
    const party = auGroupeEst(p), n = Math.max(1, Math.ceil((party ? duSacCommun(p.id) : dans(p.id)).length / CASES_DU_SAC));
    for (let k = 0; k < n; k++) l.push({ poche: p, page: k, party });
  }
  return l;
}
const ecran = (k = P.dalle) => { const l = ecrans(); return l[Math.max(0, Math.min(k, l.length - 1))]; };
/** Range l'objet dans cette sacoche, au rang r parmi ceux qui y sont. Pleine, celui qui tenait la place prend la sienne. */
function mettre(o, id, r) {
  const l = siens(), de = pocheDe(o); l.splice(l.indexOf(o), 1); const la = dans(id), plein = de !== id && la.length >= CASES_DU_SAC; if (id === DEPOT) delete o.sac; else o.sac = id;
  const apres = la[r] || (plein ? la.at(-1) : undefined); if (plein) { if (de === DEPOT) delete apres.sac; else apres.sac = de; }
  l.splice(apres ? l.indexOf(apres) : l.length, 0, o);
}
const siennes = () => G.poches.filter(visible);
/** Un sac commun change pour tout le groupe : le serveur d'abord, l'écran ensuite. */
let enRoute = false;
async function auServeur(corps, suite) {
  if (enRoute) return; enRoute = true; let faute; try { faute = await changerLesSacs(corps); } finally { enRoute = false; }
  if (!faute) { suite?.(); return change(); }
  repeins(); card({ title: "Party storage", sub: "Nothing changed", body: [el("p", {}, faute)], acts: [btn("OK", "ok", () => { close(); relire(); })] });
}
/** Ouvre la roue sur le premier écran de cette sacoche. */
const montre = (p) => { P.dalle = Math.max(0, ecrans().findIndex((e) => e.poche === p)); P.vue = { id: p.id, page: 0 }; };
function ajouter(genre) {
  P.renommage = false;
  if (genre === "party") { const avant = new Set(G.poches.map((p) => p.id)); return auServeur({ add: nomNeuf("party", nomsDuGroupe()) }, () => { const p = G.poches.find((x) => !avant.has(x.id)); if (p) montre(p); }); }
  const p = pocheNeuve(genre === "dehors" ? "dehors" : "depot", G.poches);
  /* après la dernière de son genre : « Storage 2 » suit « Storage 1 » */
  const avant = G.poches.findLast((x) => x.id !== DEPOT && !auGroupeEst(x) && Boolean(x.dehors) === Boolean(p.dehors)) || (p.dehors && G.poches.findLast((x) => !auGroupeEst(x))) || G.poches.find((x) => x.id === DEPOT);
  G.poches.splice(G.poches.indexOf(avant) + 1, 0, p); montre(p); change();
}
function renommer(k, nom) {
  const p = ecran(k).poche; P.renommage = false; if (p.id === DEPOT || p.id === PARTY) return repeins();
  const dit = String(nom).trim().slice(0, 22);
  if (auGroupeEst(p)) return !dit || dit === nomDe(p) ? repeins() : auServeur({ rename: p.id.slice(1), name: dit });
  if (dit !== p.nom) p.nom = dit || nomNeuf(p.dehors ? "dehors" : "depot", G.poches.map((x) => x.nom));
  change();
}
/** « Peut être effacé sauf si déjà rempli » (Eric, 01/01) : un sac rempli reste, et la fiche dit ce qu'il tient. */
const rempli = (p, l) => card({ title: `${nomDe(p)} is not empty`, sub: `${l.length} ${l.length > 1 ? "items" : "item"} inside`, body: [el("p", {}, `${l.slice(0, 4).join(", ")}${l.length > 4 ? ` and ${l.length - 4} more` : ""}. Empty it before deleting it.`)], acts: [btn("OK", "ok", close)] });
function supprimer() {
  const p = ecran().poche; if (p.id === DEPOT || p.id === PARTY) return;
  if (auGroupeEst(p)) return supprimerDuGroupe(p);
  const l = dans(p.id); if (l.length) return rempli(p, l.map((o) => o.nom));
  const i = G.poches.indexOf(p); G.poches.splice(i, 1); P.renommage = false; montre(G.poches[Math.max(0, i - 1)]); change();
}
/** Un autre joueur a pu le remplir entre-temps : on relit avant de répondre, et avant d'effacer. */
async function supprimerDuGroupe(p) {
  const libre = async () => { if (!(await lireCommun())) { card({ title: "Party storage", sub: "Nothing changed", body: [el("p", {}, commun.dit)], acts: [btn("OK", "ok", close)] }); return false; } repeins(); const l = toutDuSac(p.id); if (l.length) rempli(p, l.map((i) => i.name + (i.owner ? ` (set aside for ${i.owner})` : ""))); return !l.length; };
  if (!(await libre()) || !siennes().some((x) => x.id === p.id)) return;
  const ote = async () => { close(); if (!(await libre())) return; const v = siennes(), avant = v[Math.max(0, v.findIndex((x) => x.id === p.id) - 1)]; P.renommage = false; auServeur({ remove: p.id.slice(1) }, () => montre(avant)); };
  card({ title: `Delete ${nomDe(p)}?`, sub: "It is empty", body: [el("p", {}, "It disappears for the whole group.")], acts: [btn("Delete", "ok", ote), btn("Cancel", "", close)] });
}
/** Déplace la sacoche d'un cran sur la roue, parmi celles qu'on voit. */
function deplacer_(sens) {
  const p = ecran().poche, vues = siennes(), i = vues.indexOf(p), autre = vues[i + sens]; if (!autre) return;
  const a = G.poches.indexOf(p), b = G.poches.indexOf(autre); G.poches[a] = autre; G.poches[b] = p; montre(p); change();
}

/* ── qui porte ce sac ── Eric, 01/01 : « Les party bags auront leur propre poids et qui le porte ; Idem pour les External Storage ». Le
   popup est celui du builder. Un rangement loin de lui garde un nom, pour mémoire : son poids ne va sur personne. Le sac du groupe se
   partage ou se confie au serveur, et tous voient le même choix ; chaque sac a le sien, sauf si le serveur, d'avant le 02/01, n'en tient qu'un pour tous. */
const moi = () => porteur()?.nom || F.nom, aSoi = () => (porteur() ? null : sure(F.portrait?.face));
const pesant = (p, part = partDuCommun()) => (auGroupeEst(p) ? (commun.lu ? lb(pesee((part ? toutDuSac : duSacCommun)(p.id).map((i) => ({ nom: i.name, qte: i.qty || 1 })))) : "") : lb(pesee(dans(p.id))));
function motDuPorteur(p, part) {
  if (p.dehors) return { mot: p.porteur ? `Carried by ${p.porteur}` : "Left behind", choix: true };
  if (!auGroupeEst(p)) return { mot: "On you", choix: false };
  const s = part?.sacs.find((x) => x.id === p.id), qui = s && (s.autre || s.porteur);
  return !s ? { mot: "Shared by the party", choix: false } : { mot: qui ? `Carried by ${qui}` : part.nombre > 1 ? `Shared by ${part.nombre}` : "On you", choix: part.nombre > 1 || Boolean(commun.porteurs) };
}
async function confieAuGroupe(v, sac) {
  if (enRoute) return; enRoute = true; let faute; try { faute = await confierLeCommun(v, sac); } finally { enRoute = false; }
  repeins(); if (faute) card({ title: "Party storage", sub: "Nothing changed", body: [el("p", {}, faute)], acts: [btn("OK", "ok", close)] });
}
function choixDuPorteur() {
  const p = P.porteur && G.poches.find((x) => x.id === P.porteur), part = partDuCommun(); if (!p || !motDuPorteur(p, part).choix || p.id !== P.vue?.id) { P.porteur = null; return null; }
  const fini = () => { P.porteur = null; }, surFermer = () => { fini(); repeins(); };
  if (auGroupeEst(p)) {
    const s = part.sacs.find((x) => x.id === p.id), chacun = Boolean(commun.porteurs), poids = chacun ? s.poids : part.poids;
    return { titre: chacun ? `Who carries ${nomDe(p)}?` : "Who carries the party storage?", note: `${!chacun && commun.sacs?.length ? `All party storages are carried together, ${lb(poids)} in all. ` : ""}The whole group sees the same choice.`, surFermer,
      gens: [{ valeur: "", nom: "Everyone", sous: `${lb(poids / part.nombre)} each`, sansPortrait: true, choisi: !s.porteur && !s.autre }, ...commun.groupe.map((n) => ({ valeur: n, nom: n, image: n === part.moi ? aSoi() : null, sous: n === part.moi ? "you" : "", choisi: s.porteur === n }))],
      autre: chacun ? { valeur: s.autre || "", sous: "weight not counted" } : null,
      surChoix: (v) => { fini(); if (v === (s.autre || s.porteur || "")) return repeins(); confieAuGroupe(v, p.id); } };
  }
  /* lui d'abord, puis ses sidekicks et les autres du groupe, chacun une fois */
  const noms = [...new Set([moi(), ...(porteur() ? [F.nom] : []), ...(ctx.sidekicks?.() || []).map((s) => s.nom), ...(aUnCommun() && commun.groupe ? commun.groupe.filter((n) => n !== part?.moi) : [])].filter(Boolean))];
  return { titre: `Who carries ${p.nom}?`, note: `An external storage keeps its own weight, ${pesant(p)}. It is never added to the one who carries it.`, surFermer,
    gens: [...noms.map((n, i) => ({ valeur: n, nom: n, image: i ? null : aSoi(), choisi: p.porteur === n })), { valeur: "", nom: "Nobody", sous: "left behind", sansPortrait: true, choisi: !p.porteur }],
    autre: { valeur: p.porteur && !noms.includes(p.porteur) ? p.porteur : "", sous: "weight not counted" },
    surChoix: (v) => { fini(); if (v) p.porteur = v; else delete p.porteur; change(); } };
}

/* ── « edit sections » ── l'établi des sacoches est celui du builder, repris tel quel. Sans campagne, ou si le serveur n'en
   tient qu'un, il n'y a pas de sac commun à ajouter. */
const habiller = (noeud) => { if (!aUnCommun() || !commun.sacs) { noeud.querySelector('.sac-notice [data-organe="ajout-party"]')?.remove(); noeud.dataset.ajouts = "2"; } };

async function relire() { if (await lireCommun()) repeins(); else if (commun.dit) card({ title: "Party storage", sub: "No answer", body: [el("p", {}, commun.dit)], acts: [btn("Try again", "ok", () => { close(); relire(); })] }); }
async function prend(i, suite) {
  if (await reprendre(i)) { P.col = null; if (suite) return suite(siens().find((o) => o.nom === i.name)); return repeins(); }
  repeins(); card({ title: "Too late", sub: "Party storage", body: [el("p", {}, `${i.name} is no longer in the party storage: someone took it first, or the table is not answering.`)], acts: [btn("OK", "ok", () => { close(); relire(); })] });
}
async function auGroupe(o, poche) { if (!(await donner(o, o.qte, poche))) return; P.col = null; close(); repeins(); }

function lire(c) {
  const o = objet(c); if (!o) return;
  if (duGroupe(c)) return lireObjet({ nom: o.name, qte: o.qty || 1 }, { sous: `${nomDuSac(sacDuGroupe(o))}${o.owner ? `, set aside for ${o.owner}` : ""}${o.note ? `, ${o.note}` : ""}` }, (c) => carte(c, !atelier(o) && btn("Take it", "ok", () => { close(); prend(o); }),
    !atelier(o) && btn("Destroy…", "", () => detruire({ nom: o.name, qte: 1 }, () => prend(o, (x) => { if (x) { if (x.qte > (o.qty || 1)) x.qte -= o.qty || 1; else siens().splice(siens().indexOf(x), 1); } change(); }), `${(o.qty || 1) > 1 ? `All ${o.qty}, g` : "G"}one for the whole group`))));
  const b = motBoire(o);
  lireObjet(o, { sous: o.locked ? "Locked in the pack" : undefined }, (x) => carte(x, b ? btn(b, "ok", () => boire(o)) : sePorte(o) ? btn("Wear it", "ok", () => met(o)) : btn(o.qte > 1 ? "Use one" : "Use it", "ok", () => boire(o)),
    !o.locked && aUnCommun() && btn("Give to the party", "", () => auGroupe(o)), !o.locked && motPasser() && btn(motPasser(), "", () => passer(o)), !o.locked && btn("Sell…", "", () => vendre(o)), !o.locked && btn("Destroy…", "", () => detruire(o, (n) => { if (P.col === o && n >= o.qte) P.col = null; siens().includes(o) && (o.qte > n ? (o.qte -= n) : siens().splice(siens().indexOf(o), 1)); change(); }))));
}
function envoyer() {
  const o = P.col && objet(tenue()); if (!o) return card({ title: "Nothing to send", sub: "The collector is empty", body: [el("p", {}, "Put an item on “Drop here” first, then choose where it goes.")], acts: [btn("OK", "ok", close)] });
  if (duGroupe(P.col)) return prend(o, P.dest === "gear" ? (x) => sePorte(x) ? met(x) : repeins() : null);
  if (P.dest === "party") return auGroupe(o);
  if (P.dest === "sell") return vendre(o);
  if (P.dest === "gear" && sePorte(o)) { P.col = null; return met(o); }
  P.col = null; repeins();
}
/** Le rang d'une place dans sa sacoche : l'écran, puis la case. */
const rang = (creneau, e) => { const [, r, col] = /case-(\d+)-(\d+)/.exec(creneau).map(Number); return e.page * CASES_DU_SAC + (r - 1) * COLS_GRILLE + col - 1; };
/** D'un sac commun à un autre : pour tout le groupe. */
async function autreSac(o, poche) {
  if (sacPlein(poche)) return card({ title: "No room left", sub: nomDuSac(poche), body: [el("p", {}, `It already holds ${CASES_DU_SAC} items. ${o.name} stays where it is.`)], acts: [btn("OK", "ok", close)] });
  if (await changerDeSac(o, poche)) return repeins();
  repeins(); card({ title: "It did not move", sub: nomDuSac(poche) || "Party storage", body: [el("p", {}, `${o.name} is no longer there, or the table is not answering.`)], acts: [btn("OK", "ok", () => { close(); relire(); })] });
}
/** Lâché sur une place : du sac au groupe ou l'inverse, sinon un autre rang, dans la sacoche qu'on regarde. */
function placer(c, creneau) {
  const o = objet(c), e = ecran(); lache(c);
  if (duGroupe(c) && e.party) return sacDuGroupe(o) === e.poche.id ? repeins() : autreSac(o, e.poche.id);
  if (duGroupe(c)) return atelier(o) ? repeins() : prend(o, (x) => { if (x) mettre(x, e.poche.id, rang(creneau, e)); change(); });
  if (e.party) return auGroupe(o, e.poche.id);
  mettre(o, e.poche.id, rang(creneau, e)); change();
}

/* ── ce qui vient d'à côté, ou y va ── */
/** L'écran du sac sur lequel un article est lâché, et son nom : celui de la dalle visée, sinon celui qu'on regarde. */
export const lieuDuSac = (d) => { const dalle = d ? Number(d.dataset.dalle) : P.dalle; return { dalle, nom: nomDe(ecran(dalle).poche) }; };
/** Un objet de Gear, ou un achat, lâché sur une place du sac (`creneau`), ou sur le sac sans viser de place ("") ; dans l'écran du groupe, il est pour le groupe. @returns où il est */
export async function dansLeSac(o, creneau, dalle) {
  const e = ecran(dalle);
  if (e.party) return (await donnerNeuf(o, e.poche.id)) ? "party" : "backpack";
  const avant = siens().length, x = ranger(e.poche.id === DEPOT || dans(e.poche.id).length >= CASES_DU_SAC ? o : { ...o, sac: e.poche.id });
  if (creneau && siens().length > avant) mettre(x, e.poche.id, rang(creneau, e)); // sinon il a rejoint sa pile
  return "backpack";
}
/** Un objet du sac lâché sur une case libre de Gear : il y va avec sa pile. */
function porterSur(c, k) {
  const o = objet(c), pose = (x) => { if (x) poserSur(x, k); change(); }; lache(c);
  if (duGroupe(c)) prend(o, pose); else pose(o);
}
const ORDRE = (o) => { const x = fait(o); return x.arme ? 0 : x.armure || x.bouclier ? 1 : motBoire(o) ? 2 : x.magie || article(o.nom)?.m ? 3 : 4; };
const trier = () => { const l = siens().splice(0); l.forEach((o) => ranger(o)); siens().sort((a, b) => ORDRE(a) - ORDRE(b) || a.nom.localeCompare(b.nom)); P.col = null; repeins(); };

/** Ouvrir le sac relit celui du groupe : un autre joueur a pu y passer. */
export const ouvrirPack = () => { P.col = null; P.edition = P.renommage = false; P.porteur = null; if (aUnCommun()) relire(); };
export function ecranPack(porte, { lune, double }) {
  const E = ecrans(), rangDe = new Map(siens().map((o, i) => [o, i])), retenu = tenue(), tenu = retenu && objet(retenu);
  const jeton = (o) => ({ index: "b" + rangDe.get(o), nom: o.nom, qte: o.qte, locked: o.locked, attuned: o.attuned }), duSac = (o) => ({ index: "p" + o.id, nom: o.name, qte: o.qty || 1, locked: atelier(o) });
  const dalles = E.map((e, k) => { const l = (e.party ? duSacCommun(e.poche.id) : dans(e.poche.id)).slice(e.page * CASES_DU_SAC, (e.page + 1) * CASES_DU_SAC).map(e.party ? duSac : jeton); return { section: k, objets: Array.from({ length: CASES_DU_SAC }, (_, i) => l[i] || null) }; });
  /* les deux drops ne s'effacent ni ne se renomment ; une sacoche loin de lui se dit « dehors », comme dans le builder */
  /* la tuile ne dit que le nom ; le poids et le porteur sont dans l'en-tête du sac ouvert (Eric, 01/01) */
  const part = partDuCommun();
  const sections = E.map((e) => ({ nom: nomDe(e.poche) + (e.page ? ` (${e.page + 1})` : ""), poids: pesant(e.poche, part), porteur: motDuPorteur(e.poche, part), ...(e.party ? { party: true, ...(e.poche.id === PARTY ? { fige: true, renommable: false } : e.page ? { renommable: false, mot: "Shared by the whole party." } : {}) } : e.poche.id === DEPOT ? { depot: true, fige: true, renommable: false } : { ...(e.poche.dehors ? { dehors: true } : { depot: true }), ...(e.page ? { renommable: false, mot: e.poche.dehors ? "Kept away, on a horse or in a chest. It never weighs on you." : "Carried on you. It counts in Encumbrance." } : {}) }) })); // une sacoche se renomme sur son premier écran
  /* la vue suit sa sacoche, pas son rang sur la roue : un écran qui naît ou s'en va avant elle ne la déplace pas */
  const memes = P.vue ? E.filter((e) => e.poche.id === P.vue.id) : []; if (memes.length) P.dalle = E.indexOf(memes[Math.min(P.vue.page, memes.length - 1)]);
  P.dalle = Math.max(0, Math.min(P.dalle, dalles.length - 1)); P.vue = { id: E[P.dalle].poche.id, page: E[P.dalle].page };
  /* l'objet tenu reste dans le collecteur quelle que soit la page ouverte */
  if (tenu) { const t = dalles.flatMap((d) => d.objets).find((o) => o?.index === retenu); for (const d of dalles) if (!d.objets.includes(t)) d.objets.push(t); } else P.col = null;
  const groupe = duGroupe(retenu), dest = [...(groupe ? [{ valeur: "backpack", mot: "Backpack - drop" }] : []), { valeur: "gear", mot: "Wear it" }, ...(groupe ? [] : [{ valeur: "party", mot: "Party - drop", actif: aUnCommun() }, { valeur: "sell", mot: "Sell it" }])];
  if (!dest.some((d) => d.valeur === P.dest)) P.dest = dest[0].valeur;
  const porte_ = pesee(portesDuCorps()), poids = encombrement(), max = capacite(), loin = laisses(), compte = (l) => { const n = l.reduce((t, o) => t + o.qte, 0); return `${n} ${n === 1 ? "item" : "items"}`; };
  const { noeud } = construireLeSac({ sections, section: P.dalle, dalle: P.dalle, dalles, retenu: tenu && retenu, compteurs: { tally: G.tally.length }, destinations: dest, destination: P.dest, bourseOuverte: G.bourse === "backpack", lune, recoitVoisin: double, surDepotVoisin: double && porterSur,
    porteurs: P.edition ? null : choixDuPorteur(), surPorteur: (k) => { P.porteur = E[k]?.poche.id || null; repeins(); if (P.porteur && aUnCommun()) { const vu = JSON.stringify(partDuCommun()); lireCommun().then(() => { if (JSON.stringify(partDuCommun()) !== vu) repeins(); }); } },
    edition: P.edition, renommage: P.renommage, surSections: () => { P.edition = !P.edition; P.renommage = false; repeins(); }, surEditer: () => { P.renommage = !P.renommage; repeins(); }, surAjouter: ajouter, surRenommer: renommer, surSupprimer: supprimer, surDeplacerSection: deplacer_,
    /* la troisième colonne : sa part du sac commun, qui compte dans le total ; sinon ce qu'il a laissé loin de lui */
    poids: { encombrement: `Encumbrance : ${lb(poids)}${poids > max ? `, over the ${max} you can carry` : ` of ${max}`}`, gear: { poids: `Gear ${lb(porte_)}`, compte: `${portesDuCorps().length} items` }, backpack: { poids: `Backpack ${lb(pesee(surLui()))}`, compte: compte(surLui()) },
      autre: part ? { poids: `Party ${lb(part.part)}`, compte: ouEstLeCommun(part) } : loin.length ? { poids: `Other ${lb(pesee(loin))}`, compte: compte(loin) } : aUnCommun() ? { poids: "Party", compte: commun.lu ? `${commun.items.length} items` : "opening" } : null },
    surDalle: (k) => { P.dalle = k; if (E[k]) P.vue = { id: E[k].poche.id, page: E[k].page }; }, surJeton: lire, surTrier: trier, surCollecte: (c) => { P.col = duGroupe(c) ? c : objet(c); repeins(); }, surPlacer: placer, surVider: () => { P.col = null; repeins(); }, surDestination: (v) => { P.dest = v; },
    surPorte: (p) => (p === "send" ? envoyer() : p === "purse" ? (G.bourse = "backpack", repeins()) : p === "tally" ? tally() : porte(p)) });
  if (P.edition) habiller(noeud);
  rendreLePoidsTouchable(noeud.querySelector('[data-organe="poids-total"]'));
  return { noeud, poser: poserLesDalles };
}
