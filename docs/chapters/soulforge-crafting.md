
# Soulforge Crafting

The **Soulforge** presses power into matter. It binds the parts of a slain creature to the Essence it held, and what comes out is always a **soulforged item**: an item that grows with you across a campaign, keeping every power it has while gaining more.

> "Every soulforged blade remembers the creature it was made from. The best ones remember it fondly."

---

## 1. The Soulforge in four words

Everything in the Soulforge is measured in [Power Points](#power-points) (**PP**), from 1 to 11. A bigger creature gives bigger PP.

- **Catalyst** — the magic itself: a +1, a burst of fire, a gust of wind. Its PP say how strong it is.
- **Soulgem** — the seat of a power: a gem filled with a creature's Essence. It carries one catalyst.
- **Soul-bound object** — the item itself: a sword, a cloak, a ring, made under the core rules in any material. It has no PP: it holds the gems.
- **Soulforge** — the rite that binds a gem and its catalyst into the object, in one roll.

Three laws hold every item together:

1. **One power per gem.** Each Soulgem carries one catalyst, of at most its own PP.
2. **Three powers, 11 PP at most.** Three Soulgems per item, so three catalysts, and together they hold 11 PP at most. One [rider](#6-riders) can be added on top.
3. **One roll per power.** Each catalyst is bound by its own roll, and the more PP the item holds, the harder it gets.

> *Example — Lirien wants a flame sword +1. She needs two catalysts: a +1 weapon (2 PP) and 1d6 fire damage (2 PP), and a Soulgem of at least 2 PP for each. A smith makes the sword. At the forge, two rolls: DC 14 for the +1, then DC 16 for the fire, once the sword holds 4 PP. 1 day of maturation, 1,000 gp in all.*

Every catalyst you can find is in the [Power Index](https://noirchicot.github.io/fh-phb/soulforge-workshop.html#powers) of the Soulforge Workshop, searched by what it does.

That is all you need to understand a soulforged item. The rest of the chapter is for when you go hunting.

---

## 2. The PP ladder

One table holds the numbers of the Soulforge. A creature's CR gives the PP of its parts; the PP give everything else.

| PP | Tier | Creature CR | Soulgem (min. gem value) | Maturation | Forge cost |
| --- | --- | --- | --- | --- | --- |
| 1 | Common | 1–2 | 50 gp | a few hours | 25 gp |
| 2 | Uncommon | 3–4 | 100 gp | 1 day | 100 gp |
| 3 | Uncommon+ | 5–6 | 250 gp | 2 days | 300 gp |
| 4 | Rare | 7–8 | 500 gp | 3 days | 1,000 gp |
| 5 | Rare+ | 9–10 | 750 gp | 5 days | 3,000 gp |
| 6 | Very Rare | 11–12 | 1,000 gp | 1 week | 10,000 gp |
| 7 | Very Rare+ | 13–14 | 2,500 gp | 2 weeks | 22,500 gp |
| 8 | Legendary | 15–16 | 5,000 gp | 1 month | 50,000 gp |
| 9 | Legendary+ | 17–18 | 10,000 gp | 6 weeks | 110,000 gp |
| 10 | Epic | 19–20 | 25,000 gp | 2 months | 250,000 gp |
| 11 | Epic+ | 21–22 | 50,000 gp | 3 months | 560,000 gp |

How to read it:

- **A part's PP** comes from the creature it was taken from. A CR 9 dragon gives a 5-PP Essence, and its breath sac a catalyst of up to 5 PP.
- **Forge DC** is **12 + the item's total PP**, the power you bind included.
- **An item holds 11 PP at most**, the last row: its hardest roll is DC 23.
- **Maturation** follows **the catalyst you bind**.
- **Forge cost** follows the **total PP of the item's catalysts**: each roll pays the difference (section 3.4).
- **A Soulgem** is any ordinary gemstone worth at least the value on its row. Beyond Epic+, it takes a unique gem.

> *Example — The flame sword +1 has two 2-PP catalysts. The +1 is bound at DC 14 (12 + 2), the fire at DC 16 (12 + 4); each matures 1 day. Its total, 4 PP, reads the Rare row: 1,000 gp, so 100 gp for the first power and 900 gp for the second.*

Creatures of CR 0 to ½ hold too little Essence for a Soulgem or a catalyst. Their body still gives materials (a rat's bone, a wolf's hide), and they can leave a [rider](#rider) (section 6).

---

## 3. From the kill to the forge

A soulforged item is made in four steps: know the creature, harvest it, prepare the parts, forge.

### 3.1 Know — *what can it give?*

Take the **Study** action and roll the skill of the creature's type, DC 12 + its CR.

| Skill | Creature types |
| --- | --- |
| Arcana | Aberrations, Elementals |
| Religion | Celestials, Fiends, Undead |
| Investigation | Constructs, Monstrosities |
| Medicine | Giants, Humanoids, Undead |
| Nature | Oozes, Plants, Beasts |
| History | Humanoids, Dragons, Fey |

- **Success:** you know which parts to take.
- **Beat the DC by 5:** you need no more roll for that creature type until your next short rest.
- **You have met this creature before:** +2.

You can spot a catalyst part, but only an *Identify* spell tells you what power it holds.

> *Example — A CR 4 Undead: Religion, DC 16.*

### 3.2 Harvest — *take the parts*

You have **1d4 minutes** after the death. Then the magic fades.

Each attempt takes 1 minute: a **Hunting** check, DC 12 + CR. The skill of the creature's type gives you an [edge](skills-synergies.md#what-an-edge-is). A success recovers one part, plus one more for every 5 points above the DC. Your first failure ends the harvest: the body yields nothing more.

- **Gentle Repose** buys one more attempt after the window closes.
- **A deep kill spoils the body:** +1 to the DC for every hit point below 0.
- **Strike to not kill.** Declare a non-lethal blow when the creature drops to 0 HP: it makes no Constitution save ([Battlefield Rules](battlefield.md)). Unarmed always works; with a weapon, the blow is made at disadvantage. The creature stays unconscious for an hour, and the 1d4 minutes start only when you begin the harvest.
- Several kills at once mean hard choices: a minute each, and every window runs at the same time.

> *Example — An Aberration of CR 5 at −1 HP: DC 18. Karnos rolls 16, plus 5 in Hunting and 2 for his edge in Arcana: 23. He beats the DC by 5 and takes two parts: the Essence organ and a tentacle for a catalyst.*

### 3.3 Prepare — *build, infuse, identify*

- **The object.** An artisan makes the item under the core rules, at its production cost, in any material: a sword, a cloak, a ring. A harvested bone or hide can go into it, for the look. It has no PP.
- **The Soulgem.** Within one hour of the death, hold a gem against the creature's **signature organ** ([appendix](#appendix-parts-by-creature-type)) and cast [Transfer Essence](spells.md#transfer-essence) (1st level). No check. The gem must be worth at least its row of the PP ladder.
- **The catalyst.** Nothing to craft: cast *Identify* and it is ready.

**How long parts keep.** Essence must reach a gem within the hour, or 10 hours under *Gentle Repose*. Catalysts keep for a month; *Gentle Repose* cast every 10 days keeps them forever. A made object and a filled Soulgem keep forever.

### 3.4 Forge — *one roll per power*

You come to the Soulforge with everything ready: the object made, the Soulgems filled, the catalysts identified. Each power is bound by its own rite: one Soulgem, the catalyst it carries, one roll. Check the three laws, then the rite begins.

**The roll.** The **Soulforger** leads the rite and rolls **Soulforging Tools (Charisma)** against the forge DC: **12 + the item's total PP**, this power included. Anyone at least Novice with Soulforging Tools can lead: every Soulforge keeps its grimoire.

**The circle.** Others can join the rite:

- **Performers.** Anyone can perform. Each rolls Performance (Charisma) once, DC 8 + the PP of the catalyst. Each success gives **+2** to the Soulforger.
- **A helper.** One member who does not perform and is at least Novice with Soulforging Tools can Help: the Soulforger rolls with **Advantage**.
- **Size.** Soulforger, performers and helper together are at most the item's total PP, this power included. A 1-PP item is forged alone.
- **The attunee**, the one the item will bind to, must be present for the whole rite. They can lead, perform, help or watch.
- **The Soulsmith** who owns the forge can lead, perform, or stay out of it, as agreed.

**Bonuses.** On top of the circle:

- **Purity:** +2 if every gem and catalyst of the item, old and new, comes from one creature type, +4 if they all come from one single creature (not both).
- **Edge:** Leadership or anything else the GM rules is an edge. Edges and the helper's Advantage climb the same ladder: +2, Advantage, then Advantage + 2 at most; any of them cancels a Disadvantage.
- **Dice:** up to two dice, such as Bardic Inspiration or a Destiny Die.

**The price.** You pay the forge cost of the item's new total, minus what its earlier powers already paid. The rite also takes **1d10 necrotic per PP of the Soulgem being set**; the Soulforger splits it as they like among the circle, themselves included. The [Scepter of Bozetius](magic-items.md#scepter-of-bozetius) halves it.

**Time.** One day of work at the forge per rite, then the item matures for the time on the catalyst's row, watched over by whoever keeps the Soulforge. Several rites in one visit: the days of work add up, and the item matures once, for the longest time.

**The result.**

- **Success:** the item gains its new power and keeps all it had.
- **Beat the DC by 5, or a Natural 20:** also roll a **boon** (section 5).
- **Fail by less than 5:** you may roll again once, for +25% cost and time. If that fails too, roll a **mishap**.
- **Fail by 5 or more:** roll a **mishap**.

> *Example — Mara forges Lirien's flame sword. First rite, the +1: DC 14. Her Soulforging Tools bonus is +5. Lirien performs, beats DC 10 and adds +2. Mara rolls 9: 9 + 5 + 2 = 16. The +1 is bound. Its Soulgem has 2 PP, so the rite deals 2d10 necrotic, which Mara takes herself; Lirien pays 100 gp. The next day, a second rite binds the fire, at DC 16 now that the sword holds 4 PP, for 900 gp. One day of maturation later, the sword is ready.*

The ritual side of the forge is in [Dark Rituals](dark-rituals.md#soulforge-an-item).

---

## 4. Growing an item

A soulforged item is never replaced: it is forged again to grow. Each change is one rite, with its roll, its mishaps and its boons, and the three laws still hold.

| Change | What it does |
| --- | --- |
| **Add a power** | set one more Soulgem and its catalyst, up to three and 11 PP |
| **Replace a power** | pull a catalyst and bind another to the same gem, of at most its PP |
| **Remove a power** | pull a gem and its catalyst, to free a place |
| **Grow a Soulgem** | one gem gains +1 PP, once per gem ever; pay the next gem value |

A gem can grow and take its new catalyst in the same rite. **The DC** is 12 + the item's total PP once the change is made; **maturation** follows the catalyst bound, or one day for a rite that binds none.

**Gold.** Pay the forge cost of the new total minus that of the old one, so growing step by step costs the same as forging it all at once. Never less than half the item's forge cost: a swap or a removal moves little or no PP, but it is still a rite.

**Parts.** Every new gem or catalyst is bought or hunted at its own price.

**A failure by 5 or more** destroys the parts being moved in that rite.

> *Example — Karnos carries a flame blade: one 4-PP Soulgem with a 4-PP fire catalyst. One rite sets a second gem, of 3 PP, carrying a fire ward: the blade will hold 7 PP, so DC 19, and 2 days of maturation. Gold: 22,500 gp for a 7-PP item, minus the 1,000 already paid, so 21,500 gp.*

> *Example — Karnos dreams of a 5-PP storm catalyst, too strong for his 4-PP gem. One rite grows that gem to 5 PP and binds the storm in place of the fire: storm and ward make 8 PP, so DC 20, and 5 days of maturation. Gold: 50,000 gp for 8 PP, minus the 22,500 already paid, so 27,500 gp, plus the 750 gp gem value.*

---

## 5. Mishaps and boons

**Mishaps** — roll a d10 when the forge fails.

| d10 | The forge turns on you |
| --- | --- |
| 1 | The Essence **detonates**: the Soulforger takes 1d10 necrotic per PP of the Soulgem being set, and the Essence is lost. |
| 2 | The **catalyst is destroyed**: the gem stays set, empty, waiting for another. |
| 3 | The **Essence is wasted** (the gem is spent), but the catalyst survives: fill a new gem to try again. |
| 4 | The item is **cursed** with a fitting drawback (GM) until it is remade. |
| 5 | **Volatile bind:** the first use each day forces a [Chaos roll](fates-hand-mechanic.md#52-chaos-roll). |
| 6 | **A shred of soul lingers:** the item attunes only to a bearer it deems worthy (GM). |
| 7 | **Overreach:** the Soulforger suffers a [Chaos](fates-hand-mechanic.md#5-overreach-chaos) effect. |
| 8 | **Brittle work:** the item breaks on a Natural 1, or loses a charge unbidden. |
| 9 | **The forge demands double:** pay the forge cost again now, or lose everything. |
| 10 | **Catastrophe:** the item and every part are destroyed. Each creature within 10 ft makes a Constitution save, DC 10 + the PP of the catalyst being bound, and takes 3d10 necrotic per PP of that catalyst, or half on a success. |

**Boons** — roll a d10 when you beat the DC by 5 or roll a Natural 20.

| d10 | The souls sing true |
| --- | --- |
| 1 | **Quick bind:** the maturation is halved. |
| 2 | **Overcharged:** the Soulgem just set gains +1 PP; it can later carry a stronger catalyst. |
| 3 | **A catalyst is preserved:** keep one part, unspent. |
| 4 | **Free attunement:** the item does not count against your attunement limit. |
| 5 | **Arcana's blessing:** a minor flavour power tied to the soul's Major Arcana. |
| 6 | **Thrifty forge:** half the forge cost is refunded. |
| 7 | **Self-mending:** the item repairs minor damage over a long rest. |
| 8 | A **second minor property** emerges for free, in the item's theme. |
| 9 | **Willing soul:** once a day, the item grants a small [Destiny](fates-hand-mechanic.md) boon, such as rerolling a 1. |
| 10 | **Masterwork:** the item's save DC or attack bonus is 1 higher. |

---

## 6. Riders

A creature of CR 0 to ½ leaves only a **rider**: an edge on one skill or one tool, in a narrow context. The cat gives *Stealth in dim light*, the owl *Hunting at night*, the pony *Athletics to haul a load*. Nothing else: no sense, no movement, no resistance.

- **One rider per item, on top of its three powers.** It costs 0 PP and needs no gem, but the item needs at least one real power.
- **It makes the forge harder:** bound in the same rite as a power, +1 to that rite's DC and +1 day of maturation.
- **Adding or swapping one later** is a rite of its own: one roll at the item's DC + 1 (13 + its total PP), 1 day, half the item's forge cost.
- **The context is set by the creature** when it is harvested, written on the part, and approved by the GM. A narrow context is a place (underwater, in a city), a time (at night), a state (mounted, flying), a target (undead) or a precise gesture (slip a grapple). *"When I'm in danger"* is not narrow.
- **No stacking.** A rider counts as your own synergy: two riders or catalysts never add up on the same roll.
- It is harvested like a catalyst part. A body-forged gem can carry its rider too. A rider sells for 10 to 25 gp.

---

## 7. Special sources

**Essence is not the soul.** [Transfer Essence](spells.md#transfer-essence) takes the power the body held; the soul goes its own way. The creature can still be raised, and a [Harvest Chalice](magic-items.md#harvest-chalice) can still claim its soul in the first 1d4 rounds: one creature can give its soul to a chalice and its Essence to a Soulgem.

**A soul in a Soulgem.** A soul kept in a Harvest Chalice can fill a gem as its Essence would, with the PP of its CR. It is an evil act: the soul is imprisoned for as long as the item lasts.

**Spirit creatures.** Spiritual creatures native to a region, such as the Demon Forest or Tordenfjell. Spirit is added to the type, never replaces it: a spirit beast is still a Beast, written `Beast Spirit`. Their Essence lies in the gems on their body: just take a gem, no *Transfer Essence* needed. Only a spirit creature's gem can be body-forged.

**Aberrants.** An Aberrant's Essence equals its Destiny Score, and the [Arcana](fates-hand-mechanic.md#8-the-major-arcana) it awakened to becomes its own catalyst. A blade forged from a Devil-touched Eluzi bears the Devil's mark.

**Nothing to take.** A summoned or conjured creature leaves nothing. A shapechanger reverts at 0 HP. A Celestial or Fiend slain off its home plane, outside a *magic circle*, collapses into dust: no soul, no Essence.

**Beyond Epic.** Artifact Essence never comes from a CR: only from unique sources.

---

## 8. Owning a soulforged item

**Attunement.** The item is attuned when it is made: it leaves the forge already attuned to its attunee. Its description never says *requires attunement*. Unattuned, it goes dormant and loses its powers. Waking it takes a fresh Essence and half its production cost, and always brings a mishap.

**Resale.** A soulforged item binds to its bearer. Taking someone else's means forging it again.

### Body Forging

You can set a Soulgem in your own body and carry its power as if you wore the item. Anyone can bear one; no feat is needed.

- **No object.** Your flesh holds the gem: one gem and its catalyst.
- **A spirit gem only:** a gem taken from the body of a spirit creature, such as those of the Demon Forest or Tordenfjell. Its Essence is already bound.
- **An attunement slot.** Your first body-forged gem takes one of your normal slots. The [Body Forge Adept](feats.md#body-forge-adept) feat adds a 4th slot for a second gem.
- **The price is flesh.** Your hit point maximum drops by 1d4 per PP of the gem (2d4 at 2 PP, 6d4 at 6 PP; a 1-PP gem costs a flat 1), for as long as you bear it.
- **Taking it out** destroys the item. You recover the hit points after a long rest.
- **Araags** pay nothing: Karagall's kin bear the forge freely. They still need a spirit gem.

---

## Appendix — parts by creature type

Each type gives one **Essence organ** (the signature organ you infuse), some **materials** (plain crafting stock for the object, with no PP) and some **catalyst** parts. If you miss the signature organ, the kill gives no Essence.

| Type | Essence organ | Materials | Catalyst parts |
| --- | --- | --- | --- |
| Aberration | main eye | bone, chitin | brain, tentacle, blood |
| Beast | heart | bone, pelt, horn | claws, teeth, poison gland |
| Celestial | divine spark | bone, skin | heart, blood, feathers |
| Construct | lifespark | plating, gears | heart, oil, runes |
| Dragon | heart | bone, scales | breath sac, claws, blood |
| Elemental | elemental core | bone | primordial dust, volatile mote |
| Fey | psyche | bone, pelt | tongue, poison gland, hair |
| Fiend | infernal spark | horn, skin | heart, claws, dust |
| Giant | marrow | bone, skin | heart, blood, tooth |
| Humanoid | eye | bone, skin | brain, heart, blood |
| Monstrosity | heart | bone, chitin, scales | claws, stinger, tentacle |
| Ooze | vesicle | membrane | acid, mucus |
| Plant | sap | bark, roots | spores, seeds, poison gland |
| Undead | undying heart | bone, undying flesh | marrow, ethereal ichor, teeth |

## Appendix — writing an ingredient

On a sheet, a loot page, a chest or in the Workshop, an ingredient is always written the same way:

◆&nbsp; **Catalyst** - Blue Crystal Horn - 2 PP Uncommon  
**Origin** Ceratosaurus Alpha (Beast, CR 3)  
**Target** weapon · **Stability** 30d  
**Effect** +1 weapon  
*A curved horn of translucent blue crystal, as long as a forearm. Held against the light, a pale vein runs unbroken from root to tip.*

```
◆  **Catalyst** - Blue Crystal Horn - 2 PP Uncommon
**Origin** Ceratosaurus Alpha (Beast, CR 3)
**Target** weapon · **Stability** 30d
**Effect** +1 weapon
*A curved horn of translucent blue crystal, as long as a forearm. Held against the light, a pale vein runs unbroken from root to tip.*
```

1. **The symbol**, two spaces, the **type** in bold, then ` - ` the name ` - ` the PP and tier (and ` - ` the value, for a Soulgem). One name only, the part's, short, without the creature's: `Hook-Claw`, not `Ceratosaurus Hook-Claw`.
2. **Origin**, alone on its line: the creature, its type and its CR. A spirit creature reads `(Beast Spirit, CR 3)`. Every part has one, Essence included: it counts for the purity bonus.
3. **The other fields**, separated by ` · `: Target, Stability. Skip the line if there are none. Stability is a duration (`30d`), never a date, on catalysts only. No forge DC on a card: it depends on the item it goes into.
4. **Effect** (catalyst), written `unidentified` until *Identify* is cast, with its uses inside it (`3/long rest, when you hit…`). For an Essence: **To infuse**, the minimum gem value.
5. **The description**, in italics, three lines at most. It describes the object, not how it will be used, and never says *requires attunement*: a soulforged item is attuned when it is made.

**◆ ready to forge:** an identified catalyst, a Soulgem. **◇ raw:** an Essence, an unidentified catalyst. Materials are plain loot, not ingredients.

◇&nbsp; **Essence** - 3 PP Uncommon+  
**Origin** Mammoth (Beast, CR 6)  
**To infuse** minimum gem value 250gp

◆&nbsp; **Soulgem** - 3 PP Uncommon+ - 250gp  
**Origin** Mammoth (Beast, CR 6)

---

## Soulforge Lexicon

#### Attunee
The one the item binds to. Present for the whole rite.

#### Body Forging
Setting a spirit creature's gem in your own flesh. Costs an attunement slot and some hit point maximum.

#### Catalyst
The magic of an item, taken from a creature. A Soulgem carries one, of at most its PP. Its power and its uses never change.

#### Essence
The power a creature's body held, drawn from its signature organ into a gem by *Transfer Essence*. Not its soul.

#### Forge cost
The gold the forge asks, read on the PP ladder at the total PP of the item's catalysts, 11 at most. Each rite pays the difference.

#### Forge DC
The DC of the Soulforger's roll: 12 + the item's total PP, the power being bound included.

#### Maturation
The time the item rests after the forge, read at the catalyst being bound.

#### Power Points
**PP.** The single scale of the Soulforge, from 1 to 11. A creature's parts have PP set by its CR: 1 PP for CR 1–2, and one more for every two CR.

#### Purity
+2 to the forge roll if every part comes from one creature type, +4 from one single creature.

#### Rider
What a creature of CR 0 to ½ leaves: an edge on one skill or tool in a narrow context. One per item, on top of its three powers, 0 PP, no gem.

#### Soul-bound object
The item that holds the gems: a sword, a cloak, a ring, made under the core rules in any material. It has no PP.

#### Soulforger
The one who leads the rite and makes the forge roll, at least Novice with Soulforging Tools.

#### Soulgem
A gem filled with Essence. It carries one catalyst, of at most its PP. Three at most per item, 11 PP of catalysts in all.

#### Soulsmith
The owner of a Soulforge.

#### Spirit creature
A spiritual creature native to a region, such as the Demon Forest or Tordenfjell. Its Essence lies in the gems on its body: take one and it is ready. Only these gems can be body-forged.

---

---

<nav class="fh-layer fh-layer--own">
<p><strong>Entirely Fate’s Hand.</strong> The base game says nothing about this subject — every rule on this page is Eric's.</p>
</nav>