---
hide:
  - navigation
  - toc
---

<!-- ⛔ PAS d'attribut `markdown` sur ce bloc, et c'est la correction du 2026-09-04.
     Avec `markdown`, l'image écrite en syntaxe Markdown est enveloppée dans un `<p>`,
     et le `<p>` porte la mesure de lisibilité de la PROSE — `.md-typeset p { max-width: 65ch }`,
     soit 639 px à 17 px. Le bandeau sortait donc à 639 px dans 1188 disponibles, collé à
     gauche. Une image n'est pas de la prose : elle n'a rien à faire dans la mesure du texte.
     🔴 C'est exactement le défaut du LOT 113 (le bouton de reprise, 639 px pour 1188), même
     cause et même remède — l'attribut `markdown` retiré, l'élément redevient lui-même. -->
<div class="fh-cover">
  <img class="fh-banner" src="assets/img/cover-fates-hand.jpg"
       alt="Fate's Hand — a hand of fate over the Demon Forest">
  <h1 class="fh-cover-title">Fate's Hand — Player's Handbook</h1>
</div>

<!-- ⭐ « What makes Fate's Hand different? » EN HAUT, à la place du paragraphe
     d'intro — Eric, 2026-09-04 : « House rules for the fate's hand system…
     enlève tout ça » puis « met what makes FH different en haut à la place ».
     📌 Ça remet la page sur son propre croquis : `croquis/2026-08-31-home-page-portes.jpg`
     plaçait déjà ce bloc AU-DESSUS des six portes. La page avait dérivé, pas le plan.
     ⛔ La classe `fh-home-intro` reste dans la feuille : `docs/dm.md` s'en sert. -->
<section class="fh-difference" aria-labelledby="fh-difference-title">
  <p class="fh-difference-kicker">THE 5+ LAYER</p>
  <h2 id="fh-difference-title">What makes Fate's Hand different?</h2>
  <div class="fh-difference-grid">
    <div><b>More ways to be skilled</b><span>Expanded skills, tools, expertise and synergies.</span></div>
    <div><b>Destiny matters</b><span>Spend, recover and risk Destiny when the moment turns.</span></div>
    <div><b>Arcana shape characters</b><span>A Major Arcana gives every hero a distinct thread of fate.</span></div>
    <div><b>Monsters become gear</b><span>Identify, harvest, prepare and Soulforge what you defeat.</span></div>
  </div>
</section>

<div class="fh-home-actions fh-home-actions--six" markdown>

<a class="fh-home-action fh-home-action--gold" href="https://noirchicot.github.io/fhpc/ui/builder/" data-fh-widget>
  <span class="fh-home-action__icon">✦</span>
  <span><b>Create a character</b><small>Guided level 1 builder</small></span>
</a>

<!-- ⭐ LA PORTE DU LIVRE EN PLUS GROS — Eric, 2026-12-07 : « ce bouton est plus gros ». -->
<a class="fh-home-action fh-home-action--big" href="rules/">
  <span class="fh-home-action__icon">📖</span>
  <span><b>Fate's Hand PHB</b><small>Every rule, by the question it answers</small></span>
</a>

<a class="fh-home-action" href="chapters/primordial-forces/">
  <span class="fh-home-action__icon">🜂</span>
  <span><b>The lore of the world</b><small>Primordial forces · cosmology</small></span>
</a>

<!-- ⭐ LA PORTE « YOUR CHARACTERS » DEVIENT LE TIRAGE — Eric, 2026-12-07 : « l'accès
     via le bouton entouré en rouge ». La place était un « Coming » inerte ; elle
     ouvre maintenant `tarot.html`, l'Éveil arcanique (§7) hors du builder.
     ⚠️ `tarot.html` est CONSTRUIT par `tools/tarot/build_tarot.py`, jamais à la main. -->
<a class="fh-home-action" href="tarot.html">
  <span class="fh-home-action__icon"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" style="color:#8a6a2c"><rect x="6" y="2.5" width="12" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" fill="currentColor"/></svg></span>
  <span><b>Draw a tarot card</b><small>Arcane Awakening · Major Arcana or full deck</small></span>
</a>

<a class="fh-home-action" href="https://noirchicot.github.io/fh-srd/" target="_blank" rel="noopener">
  <span class="fh-home-action__icon">⚖</span>
  <span><b>SRD rules</b><small>The base layer, EN &amp; FR</small></span>
</a>

<!-- ⭐ LA SERRURE DU MJ CÈDE SA PLACE AU SOULFORGE WORKSHOP — Eric, 2026-12-07 (croquis :
     « The DM's table » barré, « Soulforge workshop » à sa place). La page `dm/` reste en
     ligne ; on n'y entre plus depuis l'accueil. -->
<a class="fh-home-action" href="soulforge-workshop.html">
  <span class="fh-home-action__icon">⚒</span>
  <span><b>Soulforge workshop</b><small>Creature index · forge a piece step by step</small></span>
</a>

</div>

<!-- ⛔ LA SECONDE RANGÉE A ÉTÉ RETIRÉE — Eric, 2026-12-07 : « Finish building your
     character » et « The Interface Bible » barrés sur le croquis. `bible/lois.md` reste
     en ligne, sans porte depuis l'accueil. -->

