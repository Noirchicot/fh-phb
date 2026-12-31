/* ══ UN MONSTRE, POUR LE DM ════════════════════════════════════════════════════════
   Eric, 31/12 : les monstres propres à Fate's Hand sont dans FHD, pour le DM seul. Le serveur garde leurs textes et ne les donne qu'à lui
   (GET /account/monsters). ⛔ PUBLIC : aucun nom ni texte de monstre dans ce fichier. */
import { el } from "./ui.js";
import { ouvrirCarte } from "./carte.js";
import { FATE } from "./sources.js";
import { AB, LIGNES, lire, mod, sansBalises, sauvegardes, sectionsDe, signe } from "./statblock.js";

const net = (t) => sansBalises(t).trim();
/** Le modèle de sa carte, lu dans son statblock AboveVTT. */
export function modeleDuMonstre(m) {
  const lu = lire(m.html), s = lu.sb || lu;
  return { s, modele: { fam: "monster", name: m.name, sub: s.meta, src: FATE[0], srcNom: FATE[1], facts: { AC: s.ac, Initiative: s.init, HP: s.hp, Speed: s.speed },
    body: [...LIGNES.filter(([k]) => k !== "saves" && s[k]).map(([k, mot]) => `**${mot.replace(/^Damage /, "")}** ${net(s[k])}`), `**CR** ${s.cr}${s.pb ? `, Proficiency Bonus ${s.pb}` : ""}`,
      ...sectionsDe(s.corps).flatMap(([titre, paras]) => [`**${titre.toUpperCase()}**`, ...paras.map((p) => (p.liste ? `**${p.liste}:** ${net(p.t)}` : p.nom ? `**${p.nom}${p.point ? "." : ""}** ${net(p.t)}` : net(p.t)))])] } };
}
export function voirLeMonstre(m) {
  const { s, modele } = modeleDuMonstre(m), sv = sauvegardes(s);
  const scores = el("div", { cls: "mo-ab" }, AB.map((a, i) => el("div", {}, el("span", {}, a), el("b", {}, String(s.abil[i])), el("small", {}, signe(mod(s.abil[i]))), el("small", {}, `Save ${signe(sv[i])}`))));
  const zone = el("textarea", { cls: "mo-code", rows: 6, readonly: true, spellcheck: "false", "aria-label": "The statblock, written for AboveVTT" }); zone.value = m.html;
  const copie = async (e, c) => {
    let ok = false; try { await navigator.clipboard.writeText(m.html); ok = true; } catch { /* plus bas : le code se montre */ }
    if (ok) c.dire("Copied. Paste it in a token’s statblock in AboveVTT."); else { c.dire("Select this text and copy it.", zone); zone.focus(); zone.select(); }
  };
  ouvrirCarte(modele, { avant: scores, actes: [{ mot: "Copy for AboveVTT", ton: "ok", on: copie }] });
}
