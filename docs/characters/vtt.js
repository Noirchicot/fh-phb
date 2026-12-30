/* ══ ROLL IN VTT ═══════════════════════════════════════════════════════════════
   Eric, 28/12 : « sur un clic droit il doit y avoir une option roll in VTT […] ça publie un clic lié qui permet de faire le jet à
   partir du log. Et le spy peut de toute façon rapporter ce qui se passe et modif la fiche en conséquence, par exemple il roll un
   1 nat donc gain de destinée. »
   La fiche publie le jet, la table lui donne une marque (#K7Q), on le lance DANS AboveVTT, l'extension du MJ relit les dés et la
   table les tient prêts. Ici : ce qu'on attend, et ce que le résultat change. Un jet ne compte qu'une fois : la table ne garde que
   le premier clic, et cette page l'oublie avant de l'appliquer. */
import { $, el, show, avis, occupe } from "./ui.js";
import { S, F } from "./etat.js";
import { table, attends, DEMO } from "./transport.js";
import { porter, pseudo } from "./gamelog.js";
import { nat20, nat1, ajouteDestin } from "./destiny.js";
import { naturel, montre } from "./jet-lie.js";

/* ── ce qu'on attend ── gardé sur cet appareil : fermer la fiche ne perd pas un jet publié. Par campagne et par personnage. */
const COFFRE = "fh-vtt", VIE = 6 * 3600e3; // la table oublie un jet au bout de six heures
const lis = () => { try { return (JSON.parse(localStorage.getItem(COFFRE)) || memoire).filter((x) => Date.now() - x.at < VIE); } catch { return memoire; } };
let memoire = []; // un navigateur sans mémoire : le temps de la page
const garde = (l) => { memoire = l; try { localStorage.setItem(COFFRE, JSON.stringify(l)); } catch { /* idem */ } };
const qui = () => `${table.code}/${F.nom}`;
/** Les jets de ce personnage qui attendent dans AboveVTT. */
export const attendus = () => (table.code ? lis().filter((x) => x.qui === qui()) : []);
let peindre = () => {}, coupe = null, tourne = false;
/** f : redessine le lanceur quand la liste change. */
export const initVtt = (f) => { peindre = f; bouge(); };
function bouge() { const n = attendus().length, b = $("d20"); n ? (b.dataset.vtt = n) : delete b.dataset.vtt; b.setAttribute("aria-label", `Choose dice to roll${n ? `, ${n} waiting in AboveVTT` : ""}`); peindre(); }
export function oublie(id) { garde(lis().filter((x) => x.id !== id)); suites.delete(id); coupe?.abort(); bouge(); }

/* le sort qui attend ce jet (page-sorts.js) : il vit le temps de la page */
const suites = new Map();
let mien = null; // notre bandeau : un résultat peut prendre sa place, pas celle d'un autre
const dis = (o) => { avis(o); mien = $("avis").firstChild; };

/** Publie un jet. @returns {Promise<boolean>} faux : la table ne répond pas, rien n'est parti */
export async function poser({ nom, expr, genre, dit, destin = null, attente = null }) {
  const r = await porter({ kind: "roll", title: nom, sub: dit, text: `[[${expr}]]`, roll: { expr, type: genre } }); if (!r.ok) return false;
  const j = r.roll, seul = !j || (j.bridge > 0 && !j.reads);
  if (!seul) { garde([...lis(), { id: j.id, tag: j.tag, qui: qui(), nom, dit, destin, at: Date.now() }]); if (attente) suites.set(j.id, attente); coupe?.abort(); bouge(); veille(); }
  dis({ ico: "ico-initiative", titre: j ? `${nom} #${j.tag}` : nom, sous: seul ? "It is in the game log. The DM’s bridge is an older one: the result stays there." : j.bridge ? "Click it in AboveVTT’s game log. The result comes back here." : "It appears in the game log once the DM connects AboveVTT.", acts: DEMO ? [["See the log", DEMO.voir]] : [] });
  return true;
}

/* ── le retour ── une seule demande, tenue par la table jusqu'à vingt secondes ; rien tant que la page est cachée */
const dodo = (ms) => new Promise((f) => setTimeout(f, ms));
async function veille() {
  if (tourne) return; tourne = true; let recul = 4000;
  while (!document.hidden) {
    const l = attendus().filter((x) => !recus.has(x.id)); if (!l.length) break;
    coupe = new AbortController(); const debut = Date.now(), r = await attends(pseudo(), l.map((x) => x.id), coupe.signal);
    if (coupe.signal.aborted) continue; // la liste a changé
    if (!r) { await dodo(recul); recul = Math.min(recul * 2, 60000); continue; }
    recul = 4000; let su = 0;
    for (const x of l) { const v = r[x.id]; if (v?.state === "done") { su++; recus.add(x.id); file.push({ si: () => libre(true), f: () => arrive(x, v.result) }); } else if (v?.state === "gone") { su++; oublie(x.id); dis({ ico: "ico-initiative", ton: "ko", titre: `${x.nom} #${x.tag}`, sous: "The table was restarted: this one will not come back. Roll it again." }); } }
    avance(); if (!su && Date.now() - debut < 1500) await dodo(3000); // une table pressée répond tout de suite
  }
  tourne = false;
}
addEventListener("fh-ouverte", () => { bouge(); veille(); });
addEventListener("visibilitychange", () => { if (!document.hidden) { veille(); avance(); } });

/* chaque chose à son tour : ni sur une carte ouverte, ni sur le lanceur, ni dans une page qu'on ne regarde pas */
const recus = new Set(), file = [];
let tic = 0;
const libre = (surLeNotre) => { const a = $("avis"); return !document.hidden && !occupe() && !document.querySelector(".lance") && (a.hidden || (surLeNotre && a.firstChild === mien)); };
function avance() { clearTimeout(tic); if (!file.length) return; if (file[0].si()) file.shift().f(); tic = setTimeout(avance, 400); }

/* deux fenêtres ouvertes sur la même fiche : une seule l'applique */
const seule = (f) => (navigator.locks ? navigator.locks.request("fh-vtt", f) : f());
async function arrive(x, r) {
  if (!await seule(() => { const la = lis().some((y) => y.id === x.id); if (la) garde(lis().filter((y) => y.id !== x.id)); return la; })) return bouge();
  const attente = suites.get(x.id); suites.delete(x.id); bouge();
  const n = naturel(r.dice), total = Math.max(0, r.total), fh = F.rules !== "srd", mot = n === 20 || n === 1 ? `, natural ${n}` : "";
  /* la main d'une table peut être celle d'un autre jet en attente : la Destinée passe après ce que le jet a déclenché */
  show(x.nom, `${x.dit}${r.by ? `, rolled by ${r.by}` : ""} in AboveVTT${mot}`, total, montre(r.dice), n === 20 ? "crit" : n === 1 ? "fumble" : "", () => {
    const des = fh && x.destin != null && !mot, d = Date.now() + 1700;
    if (des) setTimeout(() => ajouteDestin(x.destin, x.nom, r.total, attente?.rendre), 1200); else attente?.rendre(total);
    if (fh && mot) { file.push({ si: () => Date.now() > d && libre(), f: n === 20 ? nat20 : nat1 }); avance(); }
  }, true);
}
