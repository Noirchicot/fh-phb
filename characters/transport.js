/* Qui répond à la porte, et qui reçoit les cartes du journal : le serveur de la campagne, et la table du DM.
   Le code, le nom et la clé voyagent en en-têtes, jamais dans une adresse. */
const SERVEUR = "https://fh-builds.noirchicot.workers.dev";
/** La table à qui parle le journal : celle de la campagne ouverte. */
export const table = { code: null };
export const DEMO = null;

/** @returns {Promise<{ok:boolean,status:number,body:object}>} jette quand le serveur ne répond pas */
export async function appel(moi, method, path, body) {
  /* connecté : le nom du joueur et son code ; sinon l'ancienne porte, code de campagne et nom du personnage */
  const headers = moi.player ? { "X-FH-Player": encodeURIComponent(moi.player), Authorization: "Bearer " + moi.code.replace(/[^ -~]/g, "?") } : { "X-FH-Code": moi.code, "X-FH-Name": encodeURIComponent(moi.name) }, envoi = body && JSON.stringify(body);
  if (moi.key) headers.Authorization = "Bearer " + moi.key;
  if (envoi) headers["Content-Type"] = "application/json";
  /* keepalive : le dernier geste part même si la page se ferme ; le navigateur le refuse au-delà de 64 Kio */
  const r = await fetch(SERVEUR + (moi.player ? "/account" : "/campaign") + path, { method, headers, body: envoi, cache: "no-store", keepalive: Boolean(envoi) && envoi.length < 60000 });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({ error: "The campaign server did not answer as expected." })) };
}

/** Le sac commun de la campagne, celui de la page Party inventory et de l'atelier de Soulforge : les mêmes objets, partout. */
export async function reserve(method, chemin, body) {
  const envoi = body && JSON.stringify(body), r = await fetch(`${SERVEUR}/inv/${encodeURIComponent(table.code)}${chemin}`, { method, headers: envoi ? { "Content-Type": "application/json" } : {}, body: envoi, cache: "no-store" });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) };
}

/* le journal : la table du DM se retrouve par le code (comme le Destiny Tracker), puis la carte part vers AboveVTT */
let adresse = null, pour = null;
async function trouve(code) {
  const r = await fetch(`${SERVEUR}/table/${encodeURIComponent(code)}`, { cache: "no-store" }), d = await r.json();
  return r.ok && d.live && d.url ? d.url.replace(/\/+$/, "") : null;
}
export async function poster(pseudo, card) {
  const { code } = table; if (!code) return { ok: false };
  try {
    if (!adresse || pour !== code) { adresse = await trouve(code); pour = code; }
    if (!adresse) return { ok: false };
    const r = await fetch(`${adresse}/destiny/${encodeURIComponent(code)}/${encodeURIComponent(pseudo)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "share", client: "sheet", card }) });
    if (!r.ok) adresse = null;
    return { ok: r.ok, roll: r.ok ? (await r.json().catch(() => ({}))).roll : null };
  } catch { adresse = null; return { ok: false }; }
}
/** Les jets à faire dans AboveVTT (vtt.js) : la table tient la réponse jusqu'à ce que l'un d'eux soit lancé, vingt secondes au plus.
    @returns {Promise<object|null>} { id: { state, result } } ; null : elle ne répond pas */
export async function attends(pseudo, ids, signal) {
  const { code } = table; if (!code) return null;
  try {
    if (!adresse || pour !== code) { adresse = await trouve(code); pour = code; }
    if (!adresse) return null;
    const r = await fetch(`${adresse}/destiny/${encodeURIComponent(code)}/${encodeURIComponent(pseudo)}/rolls?ids=${ids.join(",")}&wait=20`, { cache: "no-store", signal: AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(40000)]) : signal });
    if (!r.ok) { adresse = null; return null; }
    return (await r.json()).rolls;
  } catch { if (!signal.aborted) adresse = null; return null; }
}
/** Où en est la table : « live » (AboveVTT écoute), « open » (la table tourne, le pont du DM n'y est pas branché), « closed ».
    On demande à la table elle-même ; le serveur ne sert qu'à la retrouver. null : pas de réseau, on ne sait pas. */
export async function sonde() {
  const { code } = table; if (!code) return null;
  const sante = async () => { try { const r = await fetch(`${adresse}/health`, { cache: "no-store", signal: AbortSignal.timeout(6000) }), d = r.ok && await r.json(); return d && d.code === code ? (d.ws > 0 ? "live" : "open") : null; } catch { return null; } };
  if (adresse && pour === code) { const e = await sante(); if (e) return e; }
  try { adresse = await trouve(code); pour = code; } catch { adresse = null; return null; }
  return adresse ? (await sante()) || "closed" : "closed";
}
