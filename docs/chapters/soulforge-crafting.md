# Soulforge Crafting
*(La Forge des Esprits — système de craft itératif)*

The **Soulforge** presses power into matter, binding monster parts to the soul-stuff of the slain. What it produces is always a **soulforged item**.

Kin to soul harvesting and the [Harvest Chalice](magic-items.md#harvest-chalice), but it takes a creature's Essence, never its soul. Among the Ghost Tribe, **Calendir** keeps a gentler form — his nightly soul-cleansing rite (see Personnages de la Tribu Fantôme).

> [!important] Items evolve — they are never replaced
> A Soulforge item is grown across a campaign — new parts, stronger essence, fresh craft — keeping every power it has while gaining more.

> [!abstract] At a glance — 3 ingredients, 4 phases
> 1. **Knowledge** *(check)* — a **Study** action to locate and recognise its parts.
> 2. **Harvesting** *(check)* — recover the parts within 1d4 minutes of death (1 minute per attempt).
> 3. **Preparation** — craft the structure *(check)*, infuse the gem with essence *(a spell)*, ready the **catalyst** *(no check)*.
> 4. **Soulforging** *(check)* — fuse structure + gem + catalyst with a **Soulforging Tools (CHA)** check → the soulforged item.

---

## Ingredient notation

Everywhere (character sheets, loot pages, AboveVTT chest, log, Discord, D&D Beyond sheet, the site's inventory and workshop), an ingredient is written like this — spaces, order and bold exactly:

```
◆  **Catalyst** - Blue Crystal Horn - 2 PP Uncommon
**Origin** Ceratosaurus Alpha (Beast, CR 3)
**Target** weapon · **Stability** 30d · **Soulforging DC** 16
**Effect** +1 weapon
*A curved horn of translucent blue crystal, as long as a forearm. Held against the light, a pale vein runs unbroken from root to tip.*
```

On a sheet, it reads:

◆&nbsp; **Catalyst** - Blue Crystal Horn - 2 PP Uncommon  
**Origin** Ceratosaurus Alpha (Beast, CR 3)  
**Target** weapon · **Stability** 30d · **Soulforging DC** 16  
**Effect** +1 weapon  
*A curved horn of translucent blue crystal, as long as a forearm. Held against the light, a pale vein runs unbroken from root to tip.*

- **Line 1**: symbol, **two spaces**, the **type** in bold, ` - ` name ` - ` PP and rarity (` - ` value for a Soulgem). One name only: the part's, short, without the creature's name (`Hook-Claw`, not `Ceratosaurus Hook-Claw`). The power gets no name of its own.
- **Line 2**: **Origin** alone: the creature, then its type and CR in brackets.
- **Line 3**: the other fields (Target, Stability, Soulforging DC), separated by ` · `, labels in bold. A part with no other field skips this line.
- **Then**: **Effect** (catalyst; `unidentified` until *Identify* is cast) or **To infuse** (Essence), then the description, in italics.
- **◆ ready for Soulforging**: identified catalyst, Frame, Soulgem. **◇ raw**: Structure, Essence, unidentified catalyst. Both are plain text characters: they show in AboveVTT and on a D&D Beyond sheet.
- **Effect**: `unidentified` until an *Identify* spell is cast; then the effect (e.g. `+1 weapon`), and the symbol turns to ◆. Its uses are written once, in the effect itself (`1/short rest, when you hit…`), never repeated as a tag.
- **Description**: in *italics*, below, 3 lines at most. It describes the object, without presuming how it will be used.
- **Stability** = a duration only, never a date, on Catalyst and Structure: `30d` (*Gentle Repose* every 10 days: no limit). An Essence must be infused within the hour (10 h under *Gentle Repose*); Frame and Soulgem are stable.
- **Soulforging DC** on the Catalyst only (the forge DC follows the strongest catalyst).
- **Origin** on every part, Essence included (it counts for the purity bonus). With the creature's CR: `(Beast, CR 3)`; for a spirit creature: `(Beast Spirit, CR 3)`. A Structure's description hints at its origin; a Frame's reminds, in one line, that it is mostly made of a suitable material and carries fragments of the structure's bone.
- **Essence** (before infusion): a liquid, usually blood, bile or the like. Notation:

    ◇&nbsp; **Essence** - 3 PP Uncommon+  
    **Origin** Mammoth (Beast)  
    **To infuse** minimum gem value 250gp

- **Soulgem** (infused essence): 

    ◆&nbsp; **Soulgem** - 3 PP Uncommon+ - 250gp  
    **Origin** Mammoth (Beast)

- **Spirit creatures**: a sub-category, not a type (a spirit beast stays a Beast for rolls and organs; its name is unchanged). They are spiritual creatures native to a region. Their gem is **already included**: no *Transfer Essence* needed, it allows **Body Forging**, and the bounty sheet ticks the Soulgem by default. Origin reads `(Beast Spirit)`. In the engine: `"spirit": true` on the catalysts JSON entry (or on the encounter group).

Examples: ◇&nbsp; **Structure** - Bone - 3 PP Uncommon+ · ◆&nbsp; **Frame** - Sword - 3 PP Uncommon+.

---

## Power Budget & Item Equilibrium

Three ingredients make a piece; the fourth phase fuses them. Each ingredient brings its own number, and all three are measured in PP:

| Ingredient | What it is | Its number |
|---|---|---|
| **Structure** | one single harvested body part — bone, hide, scale, horn… — crafted into the item's frame | **Structural Power** — what the frame can hold together |
| **Soulgem** | a catalog gem infused with a slain creature's Essence — the item's fuel cell (max 3 per item) | **Power Supply** — the pooled PP that feeds the catalysts |
| **Catalyst** | the magical property itself, slotted in as is | **Power Consumption** — the PP its power burns |

> **Full price** of a piece = Frame craft *(core rules)* + the Soulgem(s) + Soulforge cost. You come to the Soulforge with the Frame already crafted and the Soulgems already bought and infused: the Soulforge cost pays for the soulforging alone.

### The three laws of equilibrium

1. **The frame rules.** The body is built from one Structure ingredient. No ingredient mounted on the item — gem or catalyst — may exceed its **Structural Power**.
2. **Three gems, no more.** The **Power Supply** is the sum of at most 3 **Soulgems**.
3. **Supply covers Consumption.** Total catalyst PP ≤ total Soulgem PP — there must always be enough power to feed every catalyst.

> [!example] A flame sword — legal
> *Structure 4 PP · two 4-PP Soulgems (Supply 8) · one 4-PP fire catalyst (Consumption 4).*
> *Frame ≥ every part ✓ · 2 gems ✓ · 4 ≤ 8 ✓ — and 4 PP of spare Supply left for growth.*

> [!example] The same sword, botched — illegal
> *Structure 2 PP · four 2-PP Soulgems (Supply 8) · one 4-PP fire catalyst (Consumption 4).*
> ***Two laws broken:** four gems (max 3), and a 4-PP catalyst mounted on a 2-PP frame.*

### Power level — one PP scale for everything

Power is measured in **Power Points (PP)**. Tiers are just names on the PP ladder — and the ladder is not linear: a Rare is worth two Uncommons.

| PP | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Tier** | Common | Uncommon | Uncommon+ | Rare | Rare+ | Very Rare | Very Rare+ | Legendary | Legendary+ | Epic | Epic+ |

Named tiers sit on even PP; the "+" half-tiers are the *between-tier* items (odd PP) — see *Growing an item*.

**Essence** is set by the creature's CR — a band of 2 CR per PP (`PP = ⌊(CR−1)/2⌋ + 1`):

| Creature CR | 0–½ | 1–2 | 3–4 | 5–6 | 7–8 | 9–10 | 11–12 | 13–14 | 15–16 | 17–18 | 19–20 | 21–22 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Essence (PP)** | *rider* | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |

- An ingredient's PP comes from the creature it was harvested from — its CR band above. A CR 9 dragon's scale is a 5-PP Structure; its breath sac carries a catalyst of up to 5 PP.
- *Artifact* / beyond-Epic essence is never rolled from CR — reserve it for unique sources.
- **CR 0 to ½ — too little Essence for a Soulgem.** These creatures give no Soulgem and no catalyst, only a **rider** (below). Transfer Essence on a rat yields nothing; Soulgems start at **CR 1**. Their body still gives a **1-PP Structure**: a rat's bone or a wolf's hide frames an item of up to 1 PP.

### Riders — *the small essences*

A **rider** is what a creature of **CR 0, 1/8, 1/4 or 1/2** leaves behind: an **edge on one skill or one tool, in a narrow context** — the cat's *Stealth in dim light*, the owl's *Hunting at night*, the pony's *Athletics to haul a load*. Nothing else: no sense, no movement, no resistance.

- **One rider per item.** It rides on the item for free: **0 PP**, Consumption doesn't move.
- **The item needs a real catalyst** (1 PP or more). There is no item made of riders alone.
- **It makes the forge harder and longer:** **+1 to the Soulforging DC** and **+1 day of maturation**. At creation it goes into the same roll as everything else.
- **Added or swapped later** = a change (*Growing an item*): one roll at the item's DC + 1, 1 day, half the item's Soulforge cost.
- **A body-forged gem** can carry its rider too.
- **The context is fixed by the creature** when it is harvested, written on the part, and the GM validates it. A narrow context excludes most scenes — a place (underwater, underground, in a forest, in a city), a time (at night), a state (still, flying, mounted), a target (beasts, undead), a precise gesture (knock prone, slip a grapple, carry a load). *"When I'm in danger"* is not narrow.
- **No stacking.** A rider's edge counts as the bearer's *individual* synergy, and two riders or catalysts never stack on the same roll — only one edge counts.
- **Harvest** like a catalyst part. **A summoned or conjured creature leaves nothing** (a familiar vanishes at 0 HP); a shapechanger reverts at 0 HP.
- **Market** — a rider sells for **10–25 gp**.

> [!note] Special essences
> In the **Demon Forest**, beasts carry their essence in the gems crusting their bodies — just take the gem. Taking the Essence of an **Aberrant** yields essence equal to its **Destiny Score**, and the **Arcana** it awakened to ([the Deck](fates-hand-mechanic.md#8-the-major-arcana)) becomes its own **catalyst** — a blade forged from a Devil-touched Eluzi bears the Devil's mark. A gem may also be fused into living flesh (see *Body Forging*, below).

### Essence is not the soul

- **Essence** is the power a creature's body held. [Transfer Essence](spells.md#transfer-essence) draws it into a gem; the soul goes its own way. The creature can still be raised, and a [Harvest Chalice](magic-items.md#harvest-chalice) can still claim its soul in the first 1d4 rounds: one creature can give its soul to a chalice and its Essence to a Soulgem.
- **A soul in a Soulgem.** A soul kept in a Harvest Chalice can fill a gem as that creature's Essence would (PP by its CR). It is an evil act: the soul is imprisoned in the item for as long as the item lasts.

---

## The four phases

A piece is made — or grown — in four phases.

### 1 · Knowledge — *what can it give?*

Can you find the right parts on the body? A **Study** action, skill by creature type, DC 12 + CR.

- **Success** tells you what to harvest.
- **Beat the DC by 5+** → skip this roll for the same creature type until your next short rest.
- **Met this creature before** → +2.
- You can spot and identify a **catalyst** part, but only an **_identify_ spell** reveals the power it will bring.

*e.g. a CR 4 Undead → Religion (INT) DC 16.*

| Roll with… | Creature types |
|---|---|
| **Arcana** | Aberrations, Elementals |
| **Religion** | Celestials, Fiends, Undead |
| **Investigation** | Constructs, Monstrosities |
| **Medicine** | Giants, Humanoids, Undead |
| **Nature** | Oozes, Plants, Beasts |
| **History** | Humanoids, Dragons, Fey |

### 2 · Harvesting — *recover the parts*

One window: 1d4 minutes from death. After it closes, the magic fades and nothing more can be taken. *(**[Gentle Repose](spells.md#gentle-repose)** buys one extra attempt beyond the window.)*

**The check** — one salvage attempt = 1 minute of work: a **Hunting** check, DC 12 + CR. Each attempt recovers one part (plus one more per 5 you beat the DC); the creature-type skill (above) gives an **edge**. One failed check and the body yields nothing more — salvage on that creature is over. *(Several kills at once force hard choices: a minute each, and the windows all run down together.)*

**Strike to not kill.** To drop a creature alive and intact, declare a non-lethal blow at 0 HP — it makes no CON save (cf. [Battlefield Rules](battlefield.md)). Unarmed is guaranteed; a weapon works at **disadvantage**. The creature then lies unconscious for an hour, and the 1d4-minute window opens only when harvesting begins.

**The deeper the kill, the worse the salvage** — −1 per HP below 0.

*e.g. Aberration CR 5 at −1 HP → DC 18. Roll 16 + 5 (Hunting) + 2 (Arcana proficiency) = 23, beating it by 5 → a Structure part and the Essence organ.*

### 3 · Preparation — *craft, infuse, ready*

- **Structure → a crafting check.** An artisan crafts the harvested part into the item's body at its production cost under the core rules, adding further materials of value to finish the object (a bone worked into a hilt, then the blade, fittings and leather that complete the weapon).
- **Essence → a spell, no check.** Within one hour of death, hold a gemstone beside the creature's **signature organ** (phase 2) and cast **[Transfer Essence](spells.md#transfer-essence)** *(1st-level)*. The gem becomes a **Soulgem** — one cell of the item's **Power Supply**. *(**Gentle Repose** stretches this to 10 hours.)*
- **Catalyst → no check.** Slotted in as is, carrying its power.

> [!note] Keeping the harvest
> - **Essence** must reach a gem within the hour (Gentle Repose → 10 hours), or it dissipates.
> - **Structure & Catalyst** parts, well harvested, stay viable for one month — recasting **Gentle Repose** every 10 days keeps them viable indefinitely.

**Soulgem** — never homebrewed; use any catalog gemstone whose value meets the tier (values interpolated geometrically along the PP ladder):

| PP | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Tier | Com | Unc | Unc+ | Rare | Rare+ | VR | VR+ | Leg | Leg+ | Epic | Epic+ |
| **Min gem** | 50 | 100 | 250 | 500 | 750 | 1k | 2.5k | 5k | 10k | 25k | 50k gp |

*(Beyond-Epic essence needs a unique gem — improvise.)*

### 4 · Soulforging — *complete the item*

**Come ready.** You arrive at the Soulforge with every ingredient prepared: the **Frame** crafted (phase 3, at its production cost under the core rules), the **Soulgems** bought and infused, the **catalysts** identified. The forge does the soulforging, nothing else.

One **Soulforging Tools (CHA)** check against the Soulforge DC finishes a piece — far faster than ordinary crafting. **DC and time** follow the PP of the **highest catalyst** (`DC ≈ 12 + 2·PP`). **Cost** follows the item's tier: its **total Consumption**, the sum of its catalysts' PP.

| PP | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Tier | Com | Unc | Unc+ | Rare | Rare+ | VR | VR+ | Leg | Leg+ | Epic | Epic+ |
| **DC** *(highest catalyst)* | 13 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 32 | 34 |
| **Maturation** *(highest catalyst)* | hours | 1 day | 2 days | 3 days | 5 days | 1 wk | 2 wk | 1 mo | 6 wk | 2 mo | 3 mo |
| **Soulforge cost** *(total Consumption)* | 25 | 100 | 300 | 1k | 3k | 10k | 22.5k | 50k | 110k | 250k | 560k gp |

- **Why this cost.** It is a quarter of the DMG 2024 price of a magic item of the same tier (Common 100, Uncommon 400, Rare 4,000, Very Rare 40,000, Legendary 200,000 gp). Finding the ingredients is the real price, and a soulforged item has no true resale value: it binds to its bearer, and taking someone else's needs a costly re-forging. The "+" tiers sit halfway between their neighbours; beyond Legendary, ×5 per named tier.

> [!example] A flame sword +1
> *A +1 catalyst (2 PP) and a 1d6 fire catalyst (2 PP): Consumption 4, a Rare item. DC 16 and 1 day of maturation (highest catalyst: 2 PP); Soulforge cost 1,000 gp (total: 4 PP).*

**Work and maturation.** The work at the forge takes one day. The item then matures for the time in the table (3 months means 3 months), watched over by whoever keeps the Soulforge.

> **Before you roll** — check the **[three laws of equilibrium](#the-three-laws-of-equilibrium)**: frame ≥ every part · max 3 gems · Supply ≥ Consumption.

**Who forges.** Soulforging is an art, and a **dark ritual** that is the declared exception of the [Dark Rituals](dark-rituals.md#2-who-can-lead-a-rite): it is learned with a tool, not studied as a rite. Every Soulforge keeps its grimoire; anyone at least **Novice** with **Soulforging Tools** can forge there, and grows better as they progress in the tool. Unlike other Dark Rituals it resolves on a single roll: the **Soulforger** who leads the rite makes the check — **Soulforging Tools (CHA)** vs the Soulforge DC.

- The **Soulforger** leads the rite and makes the check. They must be at least **Novice** with **Soulforging Tools**.
- The **circle** performs while the Soulforger works. Each performer makes one **Performance (CHA)** check, DC **8 + PP** (the PP of the highest catalyst); each success gives **+2** to the Soulforger's check. Anyone can perform.
- **Help.** One member of the circle who does not perform and is at least **Novice** with **Soulforging Tools** may take the **Help** action: **+2** to the Soulforger's check.
- **The circle's size.** The Soulforger, the performers and the helper together are at most the item's **PP**: a 1-PP item is forged alone; at 3 PP, the Soulforger can have one performer and one helper.
- The **attunee** is the one the finished item binds to. They must be **physically present** for the whole rite. They may lead it as the Soulforger (a forger is free to keep what they make), perform or help in the circle, or only watch.
- The **Soulsmith** — the forge's owner — may lead the rite, perform in it, or stay outside it entirely if the parties agree.

See **[Soulforge an Item](dark-rituals.md#soulforge-an-item)** for the ritual frame (Life cost, casting time).

**Roll modifiers.** Four bonuses stack on top of the Soulforger's own Soulforging Tools bonus:

- **Circle bonus** — **+2** per performer who succeeds.
- **Purity bonus** — all parts from one creature type (e.g. all Undead) → +2 ; all parts from one single creature (e.g. all from one ghoul) → +4 *(does not stack with the +2)*.
- **Static bonus** — Help, Leadership, an **edge** or anything else the GM rules: **disadvantage** / 0 / +2 / **advantage**.
- **Dice bonus** — up to two dice (Bardic Inspiration, Destiny, other).

**Life cost.** 1d10 necrotic per PP of the highest Soulgem. The circle absorbs it, split as the **Soulforger** decides, themselves included. The [Scepter of Bozetius](magic-items.md#scepter-of-bozetius) halves it.

**Success & failure**

- **Success** → the item gains the bound power, keeping all it had.
- **Fail by less than 5** → you may **reroll once**, at **+25% forge cost and time**. If the reroll fails too, roll on **Mishaps**.
- **Fail by 5 or more** → roll on **Mishaps**.
- **Beat the DC by 5+** *(or a natural 20)* → also roll on **Boons**.

---

## Soulforge mishaps & boons

> [!danger] Mishaps — *roll d10 on a failed Soulforge check*
> | d10 | The forge turns on you |
> |---|---|
> | 1 | The essence **detonates** — the forger takes **1d10 necrotic per PP** of the highest Soulgem, and the **essence** is lost. |
> | 2 | A **catalyst is destroyed** — the item finishes without that power. |
> | 3 | The **essence** is wasted (gem spent), but the body survives — re-infuse to try again. |
> | 4 | The item is cursed with a fitting drawback *(GM)* until remade. |
> | 5 | **Volatile bind** — the first use each day forces a **[Chaos](fates-hand-mechanic.md)** roll. |
> | 6 | A **shred of soul lingers** — the item attunes only to a bearer it deems worthy *(GM)*. |
> | 7 | **Overreach** — the forger suffers a **Chaos** effect ([D&D 5+ Fate’s Hand Mechanic](fates-hand-mechanic.md)). |
> | 8 | **Brittle work** — the item breaks on a natural 1, or sheds a charge unbidden. |
> | 9 | The forge **demands double** — pay the forge cost again now, or lose everything. |
> | 10 | **Catastrophe** — item and all components destroyed; the souls burst free: each creature within 10 ft makes a **CON save (DC 10 + PP)** and takes **3d10 necrotic per PP** — one d10 each for essence, catalyst and structure — or half on a success. *(PP = the highest catalyst's.)* |

> [!success] Boons — *roll d10 when you beat the DC by 5+ (or a natural 20)*
> | d10 | The souls sing true |
> |---|---|
> | 1 | **Efficient bind** — one catalyst consumes 1 less PP on this item. |
> | 2 | **Overcharged** — the item's **Power Supply** gains +1 PP. |
> | 3 | A **catalyst is preserved** — keep one component, unspent. |
> | 4 | **Free attunement** — the item doesn't count against the attunement limit. |
> | 5 | **Arcana's blessing** — a minor flavour power tied to the soul's Major Arcana. |
> | 6 | **Thrifty forge** — half the forge cost is refunded. |
> | 7 | **Self-mending** — the item repairs minor damage over a long rest. |
> | 8 | A **second minor property** emerges for free (within the item's theme). |
> | 9 | **Willing soul** — once/day the item grants a small **[Destiny](fates-hand-mechanic.md)** boon (e.g. reroll a 1). |
> | 10 | **Masterwork** — the item's save DC / attack bonus is +1 above normal. |

---

## Growing an item — *evolve, never replace*

A finished item is never scrapped — it is re-forged to grow. Three facts frame every change:

- **One change = one Soulforging roll** (mishaps apply, as always).
- **The [three laws](#the-three-laws-of-equilibrium) still bind** — frame ≥ every part · max 3 gems · Supply ≥ Consumption.
- **The frame is the ceiling.** An item grows only up to its Structural Power — to push past it, re-frame it first (table below).

**What a change costs — three currencies, every time:**

1. **PP** — the amount in the table below, paid from spare Supply (Supply − current Consumption). Not enough spare? First add a gem (max 3) or upgrade one.
2. **Gold** — the Soulforge cost of the item's new total Consumption, minus that of its old one: growing step by step costs what forging it at once would. At least half the item's Soulforge cost, since a swap, a removal or a rider moves no PP but is still a ritual.
3. **Parts** — any new gem or catalyst is bought or harvested at its own price.

| Change | Rule | PP cost |
|---|---|---|
| **Upgrade a catalyst** | the only thing a catalyst can raise is its number of uses: 1 → 2 → 3 per rest, never at-will — the power itself was fixed by the creature it came from | +1 PP per extra use |
| **Add / remove parts** | mount or pull a Soulgem or a catalyst (new/old gem, new/old catalyst) — all inside the one roll | the new part's PP *(a removal frees its PP)* |
| **Upgrade a Soulgem** | one gem grows +1 PP — possible once per gem, ever | the gem-value step (next line of the gem table) |
| **Re-frame** *(upgrade the Structure)* | replace the one Structure ingredient with a stronger harvested part — the body is re-crafted around the same gems and catalysts, and the ceiling rises with it | none — pay the new part and the body's re-craft *(DMG 2024)* |

- On an add/remove or re-frame, a failure by 5 or more destroys every part being moved in that change — on a re-frame that means the old and new frame parts; the mounted gems and catalysts survive.
- *The forge cannot relearn the same soul, only feed it more* — that is why a catalyst's power never rises, only its uses.

> [!example] Growing, in practice
> - *The flame sword above (Frame 4 · Supply 8 · Consumption 4) has 4 PP to spare. Its owner pays +1 PP and 2,000 gp (3,000 gp for a 5-PP item, minus the 1,000 gp of a 4-PP one): the fire strike now works twice per rest. Consumption: 5/8.*
> - *Next season, one roll mounts a second **catalyst** — a 3-PP fire ward. Consumption: 8/8, the Supply is full. The frame (4 PP) still caps any single part at 4 PP.*
> - *A hunter's cloak (Frame 6 · one 4-PP gem · Consumption 4) needs one more point: instead of hunting a second gem, the forger upgrades the gem to 5 PP — allowed once per gem — and buys the use with the new spare point.*
> - *An old ring's Feather Fall catalyst is pulled and a Fly catalyst set in its place, all on one roll. Had the roll failed by 5+, both catalysts — the parts being moved — would have burnt.*
> - *The flame sword dreams bigger: a 5-PP storm catalyst — impossible on its 4-PP frame. Its owner harvests a CR 10 wyrm's fang (a 5-PP Structure) and re-frames the blade around it — same gems, same fire catalyst, and the ceiling lifts to 5 PP.*

---

## Attunement & reanimation

- A Soulforge item leaves the forge already attuned to its maker.
- Unattuned, it goes dormant and loses its powers. Reanimating it needs a fresh **Essence** and half the production cost, and always triggers a mishap (roll above).

---

## Body Forging — *fuse a gem into your flesh*

**Body Forging** sets a Soulgem into your own body, so you carry its power as if you wore the soulforged item — at a price in flesh. Anyone can bear one body-forged gem — no feat required.

- **No Structure ingredient.** Your flesh is the frame — the piece is only the Essence gem and its catalyst.
- **Demon-Forest gem only.** It works solely with an essence gem from a **Demon Forest** creature (whose essence is already gem-bound).
- **It costs an attunement slot.** Your first body-forged gem occupies one of your normal attunement slots (1–3). The **[Body Forge Adept](feats.md#body-forge-adept)** feat adds a 4th slot reserved for body forging — a second gem in your flesh.
- **The price is HP.** Fusing the gem lowers your hit-point maximum by 1d4 per item tier (tier 2 = 2d4 … tier 6 = 6d4; a Common gem costs a flat 1). The loss stands while the gem is borne.
- **Extraction** destroys the soulforged item; you recover the full HP after a long rest.
- **Araags** pay nothing — Karagall's kin bear the forge without cost *(they still need the Demon-Forest gem)*.

---

## Appendix — components by creature type

Each creature type gives one signature **Essence** organ (the soul-carrier you infuse), the rest splitting into **Structure** (frame) and **Catalyst** (organs & magical bits). A few typical parts each — not exhaustive:

| Type | **Essence** | Structure *(frame)* | Catalyst *(power)* |
|---|---|---|---|
| **Aberration** | main eye | bone, chitin | brain, tentacle, blood |
| **Beast** | heart | bone, pelt, horn | claws, teeth, poison gland |
| **Celestial** | divine spark | bone, skin | heart, blood, feathers |
| **Construct** | lifespark | plating, gears | heart, oil, runes |
| **Dragon** | heart | bone, scales | breath sac, claws, blood |
| **Elemental** | elemental core | bone | primordial dust, volatile mote |
| **Fey** | psyche | bone, pelt | tongue, poison gland, hair |
| **Fiend** | infernal spark | horn, skin | heart, claws, dust |
| **Giant** | marrow | bone, skin | heart, blood, tooth |
| **Humanoid** | eye | bone, skin | brain, heart, blood |
| **Monstrosity** | heart | bone, chitin, scales | claws, stinger, tentacle |
| **Ooze** | vesicle | membrane | acid, mucus |
| **Plant** | sap | bark, roots | spores, seeds, poison gland |
| **Undead** | undying heart | bone, undying flesh | marrow, ethereal ichor, teeth |

- The **signature organ** is the part you infuse (phase 3). Fail to recover it and that kill yields no essence.
- A **Celestial or Fiend** slain off its home plane (and outside a *magic circle*) collapses to a pouch of dust — no soul, no essence.
- **Ingredient inventory** (210 entries — 14 types × {Essence · Structure · Catalyst} × 5 tiers; Soulgems are catalog gems by value, not homebrew): [Soulforge Crafting](soulforge-crafting.md).

---

<nav class="fh-layer fh-layer--own">
<p><strong>Entirely Fate’s Hand.</strong> The base game says nothing about this subject — every rule on this page is Eric's.</p>
</nav>