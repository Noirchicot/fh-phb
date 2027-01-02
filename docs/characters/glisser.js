/* Repris de fhpc/ui/builder/glisser.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
const SEUIL_GLISSER = 6;
function creneauSous(x, y) {
  if (typeof document.elementFromPoint !== "function") return null;
  const cible = document.elementFromPoint(x, y);
  return cible && typeof cible.closest === "function" ? cible.closest("[data-creneau]") : null;
}
export function creneauProche(x, y, aimant, jeton) {
  const racine = (jeton && typeof jeton.closest === "function" && (jeton.closest("[data-demi-ecran]") || jeton.closest(".app"))) || document;
  if (!racine || typeof racine.querySelectorAll !== "function") return null;
  const limite = (Number(aimant.rayon) || 0) * (facteurZoomCourant() || 1);
  let mieux = null, court = Infinity;
  for (const c of racine.querySelectorAll("[data-creneau]")) {
    if (aimant.vers && !aimant.vers(c)) continue;
    let r = null;
    try { r = c.getBoundingClientRect(); } catch (_) { r = null; }
    if (!r || !(r.width > 0) || !(r.height > 0)) continue;
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d < court) { court = d; mieux = c; }
  }
  return mieux && court <= limite ? mieux : null;
}
function moitieDe(n) {
  return n && typeof n.closest === "function" ? n.closest("[data-demi-ecran]") : null;
}
function pageVoisineSous(jeton, x, y) {
  const n = typeof document.elementFromPoint === "function" ? document.elementFromPoint(x, y) : null;
  const m = moitieDe(n);
  return m && m.dataset.recoitPage === "true" && estUnCreneauVoisin(jeton, m) ? m : null;
}
export function estUnCreneauVoisin(jeton, creneau) {
  const a = moitieDe(jeton);
  const b = moitieDe(creneau);
  return Boolean(a && b && a !== b);
}
function ancreDuGeste() { return document; }
let gesteVivant = null;
let deplacementArme = null;
const DUREE_DU_FLASH_MS = 400;
export function destinationsDe(jeton, { portee, accepte, onDepotVoisin, accepteVoisin } = {}) {
  const doc = (jeton && jeton.ownerDocument) || document;
  const racine = portee
    || (typeof jeton.closest === "function" && (jeton.closest("[data-demi-ecran]") || jeton.closest(".app")))
    || doc;
  const libre = (c) => c && c !== jeton && c.dataset
    && !(typeof jeton.contains === "function" && jeton.contains(c));
  const siens = [...racine.querySelectorAll("[data-creneau]")].filter((c) => libre(c) && (!accepte || accepte(c)));
  const voisins = onDepotVoisin
    ? [...doc.querySelectorAll('[data-recoit-voisin="true"]')]
      .filter((c) => libre(c) && estUnCreneauVoisin(jeton, c) && (!accepteVoisin || accepteVoisin(c)))
    : [];
  return [...new Set([...siens, ...voisins])];
}
function flasher(el, sorte) {
  if (!el || !el.dataset) return;
  el.dataset.flash = sorte;
  setTimeout(() => { if (el.dataset && el.dataset.flash === sorte) delete el.dataset.flash; }, DUREE_DU_FLASH_MS);
}
export function eteindreLeDeplacement() {
  const d = deplacementArme;
  if (!d) return;
  deplacementArme = null;
  if (d.jeton && d.jeton.dataset) delete d.jeton.dataset.deplacement;
  for (const x of d.destinations) if (x && x.dataset) delete x.dataset.destination;
  d.doc.removeEventListener("pointerdown", d.surAppui, true);
  d.doc.removeEventListener("keydown", d.surTouche, true);
  if (d.veille) d.veille.disconnect();
}
export function objetArme() { return deplacementArme ? deplacementArme.jeton : null; }
const armeurs = new WeakMap();   // nœud armable → { cle, armer }
function jumeauDe(jeton) {
  const lui = armeurs.get(jeton);
  if (!lui || typeof lui.cle !== "string" || lui.cle === "") return null;
  const doc = jeton.ownerDocument || document;
  const vivants = [...doc.querySelectorAll(`[data-${MARQUE_ARME}="true"]`)]
    .filter((n) => n !== jeton && n.isConnected && !n.disabled && armeurs.has(n) && armeurs.get(n).cle === lui.cle);
  return vivants.length === 1 ? vivants[0] : null;
}
function armerLObjet(jeton, reglages) {
  const vivant = jeton.isConnected ? jeton : jumeauDe(jeton);
  return vivant && armeurs.has(vivant) ? armeurs.get(vivant).armer(reglages) : false;
}
export function suivreLObjetArme() {
  const d = deplacementArme;
  if (!d || d.jeton.isConnected) return;
  const jumeau = jumeauDe(d.jeton);
  eteindreLeDeplacement();
  if (jumeau) armeurs.get(jumeau).armer({ basculer: false, refus: false, flash: false });
}
function allumer(jeton, o, poser, { basculer = true, refus = true, flash = true } = {}) {
  const deja = deplacementArme && deplacementArme.jeton === jeton;
  if (deja && !basculer) return true;
  eteindreLeDeplacement();
  if (deja) return false;
  const destinations = destinationsDe(jeton, o);
  if (!destinations.length) { if (refus) flasher(jeton, "refus"); return false; }
  const doc = jeton.ownerDocument || document;
  jeton.dataset.deplacement = "arme";
  if (flash) flasher(jeton, "halo");
  for (const d of destinations) d.dataset.destination = "oui";
  const etat = { jeton, destinations, doc };
  etat.surAppui = (e) => {
    const t = e && e.target;
    if (!jeton.isConnected) {
      suivreLObjetArme();
      if (deplacementArme && deplacementArme !== etat) deplacementArme.surAppui(e);
      return;
    }
    const dest = t && typeof t.closest === "function" ? destinations.find((d) => d === t || (typeof d.contains === "function" && d.contains(t))) : null;
    if (dest) {
      if (typeof e.stopPropagation === "function") e.stopPropagation();
      if (e.cancelable && typeof e.preventDefault === "function") e.preventDefault();
      const x0 = e.clientX, y0 = e.clientY, id = e.pointerId;
      const fin = (u) => {
        if (u && u.pointerId !== undefined && id !== undefined && u.pointerId !== id) return;
        doc.removeEventListener("pointerup", fin, true);
        if (Math.hypot((u.clientX || 0) - (x0 || 0), (u.clientY || 0) - (y0 || 0)) >= SEUIL_GLISSER) return;
        eteindreLeDeplacement();
        poser(dest);
      };
      doc.addEventListener("pointerup", fin, true);
      return;
    }
    if (t && typeof t.closest === "function" && t.closest('[data-glissable="true"]')) return;
    eteindreLeDeplacement();
  };
  etat.surTouche = (e) => { if (e && e.key === "Escape") eteindreLeDeplacement(); };
  doc.addEventListener("pointerdown", etat.surAppui, true);
  doc.addEventListener("keydown", etat.surTouche, true);
  if (typeof MutationObserver === "function") {
    etat.veille = new MutationObserver(() => { if (deplacementArme === etat && !jeton.isConnected) suivreLObjetArme(); });
    etat.veille.observe(doc, { childList: true, subtree: true });
  }
  deplacementArme = etat;
  return true;
}
const MARQUE_ARME = "glissable";
const ATTRIBUTS_DU_GESTE = ["data-glisse", `data-${MARQUE_ARME}`];
export const MAINTIEN_EQUIPEMENT_MS = 500;
export function armerJeton(jeton, options) {
  const { onTap, onDepot, onLever, onBouger, onPoser, viseur, onHorsCible, maintien, onDepotVoisin, accepteVoisin, pageVoisine = false,
    aimant,
    grammaire = false, onVoir, portee, accepte,
    tapAuDoigt,
    clicGauche,
    cle } = options;
  const poserSur = (cible) => {
    if (estUnCreneauVoisin(jeton, cible)) { if (onDepotVoisin) onDepotVoisin(cible.dataset.creneau, cible); return; }
    onDepot(cible.dataset.creneau);
  };
  armeurs.set(jeton, { cle, armer: (reglages) => allumer(jeton, { portee, accepte, onDepotVoisin, accepteVoisin }, poserSur, reglages) });
  const avecGrammaire = grammaire === true;
  let dernierType = null;
  if (avecGrammaire) {
    jeton.addEventListener("contextmenu", (e) => {
      if (e && typeof e.preventDefault === "function") e.preventDefault();
      if ((e && e.pointerType && e.pointerType !== "mouse") || dernierType === "touch" || dernierType === "pen") return;
      if (onVoir) onVoir();
    });
  }
  if (jeton && jeton.dataset) jeton.dataset[MARQUE_ARME] = "true";
  jeton.addEventListener("pointerdown", (ev) => {
    if (jeton.disabled) return;
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    if (gesteVivant) {
      const remplace = gesteVivant.pointeur === ev.pointerId || ev.isPrimary === true;
      if (!remplace) return;
      gesteVivant.clore();
    }
    const ancre = ancreDuGeste();
    const pointeur = ev.pointerId;
    const x0 = ev.clientX, y0 = ev.clientY;
    dernierType = ev.pointerType || null;
    const duree = avecGrammaire && ev.pointerType !== "mouse"
      ? (Number.isFinite(maintien) ? maintien : MAINTIEN_EQUIPEMENT_MS) : 0;
    let appuiLongTire = false;
    let minuteurDeLAppuiLong = duree > 0
      ? setTimeout(() => {
        minuteurDeLAppuiLong = null;
        appuiLongTire = true;
        armerLObjet(jeton, { basculer: false });
      }, duree)
      : null;
    const arreterLAppuiLong = () => {
      if (minuteurDeLAppuiLong) { clearTimeout(minuteurDeLAppuiLong); minuteurDeLAppuiLong = null; }
    };
    let glisse = false;
    let vise = null;
    let clos = false;
    const dUnAutre = (e) => e && e.pointerId !== undefined && pointeur !== undefined
      && e.pointerId !== pointeur;
    const retenir = (e) => {
      if (clos) return;
      if (typeof e.preventDefault === "function") e.preventDefault();
    };
    const ouVise = (e) => (viseur ? viseur(e.clientX, e.clientY) : [e.clientX, e.clientY]);
    const cibleSous = (e) => {
      const p = ouVise(e), c = creneauSous(...p) || (aimant ? creneauProche(p[0], p[1], aimant, jeton) : null);
      const page = () => (pageVoisine && onDepotVoisin ? pageVoisineSous(jeton, ...p) : null);
      if (!c) return page();
      if (!estUnCreneauVoisin(jeton, c)) return c;
      return onDepotVoisin && c.dataset && c.dataset.recoitVoisin === "true"
        && (!accepteVoisin || accepteVoisin(c)) ? c : page();
    };
    const viser = (creneau) => {
      if (vise === creneau) return;
      if (vise) vise.dataset.vise = "false";
      vise = creneau;
      if (vise) vise.dataset.vise = "true";
    };
    const bouge = (e) => {
      if (clos || dUnAutre(e)) return;
      if (!glisse && Math.hypot(e.clientX - x0, e.clientY - y0) < SEUIL_GLISSER) return;
      if (!glisse) {
        glisse = true;
        arreterLAppuiLong();
        if (typeof jeton.setPointerCapture === "function") {
          try { jeton.setPointerCapture(e.pointerId); } catch {  }
        }
        jeton.dataset.glisse = "true";
        if (onLever) onLever(e.clientX, e.clientY);
        if (avecGrammaire) armerLObjet(jeton, { basculer: false, refus: false });
      }
      if (onBouger) onBouger(e.clientX, e.clientY);
      viser(cibleSous(e));
    };
    const clore = () => {
      if (clos) return false;
      clos = true;
      arreterLAppuiLong();
      ancre.removeEventListener("pointermove", bouge);
      ancre.removeEventListener("pointerup", fini);
      ancre.removeEventListener("pointercancel", fini);
      ancre.removeEventListener("touchmove", retenir);
      jeton.removeEventListener("lostpointercapture", perdu);
      if (gesteVivant === billet) gesteVivant = null;
      delete jeton.dataset.glisse;
      if (glisse && onPoser) onPoser();
      if (glisse && avecGrammaire) eteindreLeDeplacement();
      return true;
    };
    const perdu = (e) => {
      if (dUnAutre(e)) return;
      if (e && e.target && e.target !== jeton) return;
      if (clore()) viser(null);
    };
    function fini(e) {
      if (clos || dUnAutre(e)) return;
      const etaitGlisse = glisse;
      clore();
      const cible = etaitGlisse ? cibleSous(e) : null;
      viser(null);
      if (!etaitGlisse && avecGrammaire) {
        if (e.type === "pointercancel") return;
        const armer = () => armerLObjet(jeton);
        if (ev.pointerType === "mouse") { if (clicGauche) clicGauche(armer); else armer(); return; }
        if (appuiLongTire) return;
        if (tapAuDoigt) { tapAuDoigt(armer); return; }   // 🎲 lot 355 — un objet sans fiche décide de son tap
        if (onVoir) onVoir();
        return;
      }
      if (!etaitGlisse) { onTap(ev.pointerType); return; }   // sous le seuil : un tap
      if (e.type === "pointercancel") return;
      if (cible) { poserSur(cible); return; }
      if (onHorsCible) onHorsCible();
    }
    const billet = { pointeur, clore };
    gesteVivant = billet;
    ancre.addEventListener("touchmove", retenir, { passive: false });
    ancre.addEventListener("pointermove", bouge);
    ancre.addEventListener("pointerup", fini);
    ancre.addEventListener("pointercancel", fini);
    jeton.addEventListener("lostpointercapture", perdu);
  });
}
export function armerImmobile(jeton, { onVoir } = {}) {
  if (!jeton) return jeton;
  let dernierType = null;
  jeton.addEventListener("pointerdown", (ev) => { dernierType = (ev && ev.pointerType) || null; });
  jeton.addEventListener("contextmenu", (e) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if ((e && e.pointerType && e.pointerType !== "mouse") || dernierType === "touch" || dernierType === "pen") return;
    if (onVoir) onVoir();
  });
  jeton.addEventListener("click", (ev) => {
    if (ev && ev.detail === 0) { if (onVoir) onVoir(); return; }   // le clavier voit
    if (dernierType === "mouse") { flasher(jeton, "refus"); return; }
    if (onVoir) onVoir();
  });
  return jeton;
}
