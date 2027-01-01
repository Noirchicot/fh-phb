/* ══ CE QUE LE DM AVAIT CHANGÉ À LA MAIN ═══════════════════════════════════════
   Le Cheat est né le 27/12 (« le modify, c'est un cheat […] mets-le côté DM uniquement ») et parti le 28/12 : « On dégage le
   cheat », au profit de « Modify my character », qui se fait dans le builder et s'écrit dans le document du personnage.
   Il ne reste ici que le calcul : les écarts déjà rangés avec l'état de jeu (S.main, que le serveur garde au DM) s'appliquent
   encore à la fiche, jusqu'à ce que le DM les efface depuis Manage (campagne.js, effacerLaMain). Plus rien n'en écrit. */
import { AB, RANGS, evolue, groupesDe, mod } from "./calcul.js";
import { abDOutil } from "./regles-jeu.js";
import ARCANES from "./arcanes.js";

const RANG = ["", "½", "1", "2"], idx = (r) => RANG.indexOf(r || "");
const vide = (d) => !d || !Object.values(d).some((v) => (typeof v === "object" ? Object.values(v).some(Boolean) : v));

/** La fiche avec ses écarts : { abil: {STR: 2}, max, ac, init, speed, score, arc: "XVIII" ou "none", dc, hit, save: {STR: ±1}, sk: {nom: rangs}, tools, langues: {nom: ±1} }
    @returns {object} un bloc `fiche` neuf ; sans écart, celui qu'on donne */
export function applique(f0, d) {
  if (vide(d)) return f0;
  const f = structuredClone(evolue(f0, { abil: f0.abil.map((s, i) => Math.max(1, Math.min(30, s + (d.abil?.[AB[i]] || 0)))) })), m = f.abil.map(mod);
  if (d.arc) { const pese = () => ARCANES[f.arc]?.impact || 0, avant = pese(); f.arc = d.arc === "none" ? null : d.arc; f.score += pese() - avant; } // le Score suit l'Impact de la carte
  for (const k of ["max", "ac", "init", "speed", "score"]) f[k] = Math.max(k === "init" ? -20 : k === "speed" ? 0 : 1, f[k] + (d[k] || 0));
  if (f.mag) { f.mag.dc += d.dc || 0; f.mag.hit += d.hit || 0; f.att = f.att.map((a) => (a.spell ? { ...a, hit: a.hit + (d.hit || 0) } : a)); }
  for (const [n, v] of Object.entries(d.save || {})) { const i = AB.indexOf(n), a = f.prof.includes(i); if (v > 0 && !a) { f.prof.push(i); f.save[i] += f.pb; } if (v < 0 && a) { f.prof = f.prof.filter((x) => x !== i); f.save[i] -= f.pb; } }
  const vaut = (r) => RANGS[r]?.(f.pb) || 0, neuf = (r, plus) => RANG[Math.max(0, Math.min(3, idx(r) + plus))];
  for (const [n, plus] of Object.entries(d.sk || {})) if (plus) { const ab = f.sk[n]?.[2] || groupesDe(f.rules).flatMap(([, l]) => l || []).find(([x]) => x === n)?.[1]; if (!ab) continue; const [b = m[AB.indexOf(ab)], r] = f.sk[n] || [], x = neuf(r, plus); f.sk[n] = [b + vaut(x) - vaut(r), x || undefined, ab]; }
  for (const [n, plus] of Object.entries(d.tools || {})) if (plus) {
    const t = f.tools.find((t) => t[0] === n && t.length > 2), ab = t?.[1] || abDOutil(n), x = neuf(t?.[3], plus), l = [n, ab, (t?.[2] ?? m[AB.indexOf(ab)]) + vaut(x) - vaut(t?.[3]), x]; if (!ab) continue;
    f.tools = x ? (t ? f.tools.map((y) => (y === t ? l : y)) : [l, ...f.tools]) : f.tools.filter((y) => y !== t); if (Boolean(t) !== Boolean(x)) f.train[2] = mots(f.train[2], n, x);
  }
  for (const [n, v] of Object.entries(d.langues || {})) if (v) f.train[3] = mots(f.train[3], n, v > 0);
  return f;
}
const mots = (t, n, avec) => { const l = (t === "None" ? [] : t.split(", ")).filter((x) => x !== n); return (avec ? [...l, n] : l).join(", ") || "None"; };
