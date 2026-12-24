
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
2. **Three powers, 11 PP at most.** Three Soulgems per item, so three catalysts, and together they hold 11 PP at most.
3. **One roll per power.** Each catalyst is bound by its own roll, and the more PP the item holds, the harder it gets.

And as those PP add up, the item's [Soulcore](#6-the-soulcore) wakes and gives powers of its own. Every term is in the [lexicon](#soulforge-lexicon) at the end of the chapter.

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
- **Forge DC** is **12 + the item's Soulcore Power (SP)**, the total PP of its catalysts, the power you bind included. Each performer who succeeds lowers it by 2.
- **An item holds 11 PP at most**, the last row: its hardest roll is DC 23.
- **Maturation** follows **the catalyst you bind**.
- **Forge cost** follows the **total PP of the item's catalysts**: each roll pays the difference (section 3.4).
- **A Soulgem** is any ordinary gemstone worth at least the value on its row. Beyond Epic+, it takes a unique gem.

> *Example — The flame sword +1 has two 2-PP catalysts. The +1 is bound at DC 14 (12 + 2), the fire at DC 16 (12 + 4); each matures 1 day. Its total, 4 PP, reads the Rare row: 1,000 gp, so 100 gp for the first power and 900 gp for the second.*

Creatures of CR 0 to ½ hold too little Essence for a Soulgem or a catalyst. Their body still gives materials (a rat's bone, a wolf's hide), and nothing else.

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

You have **one attempt per creature**: a **Hunting** check, DC 12 + CR, which takes 1 minute. The skill of the creature's type gives you an [edge](skills-synergies.md#what-an-edge-is). If you fail, the body yields nothing, and nobody can try it again. There is no time limit to harvest a body, only to save its Essence (section 3.3).

A success recovers **one part**. Every 2 points above the DC give you a **step**, and each step buys one of these:

- **One more part** of this creature, three in all at most.
- **The next creature:** you go on to another body, with a new check. If you keep no step for it, your harvest ends here.

Around the check:

- **A helper** at least Novice in Hunting gives you [Advantage](skills-synergies.md#the-help-action-advantage). The two of you count as one harvester: one check, one set of steps. Others can work on other bodies.
- **A deep kill spoils the body:** +1 to the DC for every hit point below 0.
- **Strike to not kill.** Declare a non-lethal blow when the creature drops to 0 HP: it makes no Constitution save ([Battlefield Rules](battlefield.md)). Unarmed always works; with a weapon, the blow is made at disadvantage. The creature stays unconscious for an hour.

> *Example — An Aberration of CR 5 at −1 HP: DC 18. Karnos rolls 16, plus 5 in Hunting and 2 for his edge in Arcana: 23, which gives him two steps. He can take three parts and stop, or take two, the Essence organ and a tentacle for a catalyst, and go on to the next body.*

### 3.3 Prepare — *build, infuse, identify*

- **The object.** An artisan makes the item under the core rules, at its production cost, in any material: a sword, a cloak, a ring. A harvested bone or hide can go into it, for the look. It has no PP.
- **The Soulgem.** Within one hour of the death, hold a gem against the creature's **signature organ** ([appendix](#appendix-parts-by-creature-type)) and cast [Transfer Essence](spells.md#transfer-essence) (1st level). No check. The gem must be worth at least its row of the PP ladder.
- **The catalyst.** Nothing to craft: cast *Identify* and it is ready.

**How long parts keep.** Essence must reach a gem within the hour, or 10 hours under *Gentle Repose*. Catalysts keep for a month; *Gentle Repose* cast every 10 days keeps them forever. A made object and a filled Soulgem keep forever.

### 3.4 Forge — *one roll per power*

You come to the Soulforge with everything ready: the object made, the Soulgems filled, the catalysts identified. Each power is bound by its own rite: one Soulgem, the catalyst it carries, one roll. Check the three laws, then the rite begins.

**The roll.** The **Soulforger** leads the rite and rolls **Soulforging Tools (Charisma)** against the forge DC: **12 + the item's Soulcore Power (SP)**, this power included. Anyone at least Novice with Soulforging Tools can lead: every Soulforge keeps its grimoire.

**The circle.** Others can join the rite:

- **Performers.** Anyone can perform. Each rolls Performance (Charisma) once, DC 8 + SP. Each success lowers the forge DC by **2**: one success at most per performer.
- **A helper.** One member who does not perform and is at least Novice with Soulforging Tools can Help: the Soulforger rolls with **Advantage**.
- **Size.** Soulforger, performers and helper together are at most the item's SP, this power included. An item of 1 SP is forged alone.
- **The attunee**, the one the item will bind to, must be present for the whole rite. They can lead, perform, help or watch.
- **The Soulsmith** who owns the forge can lead, perform, or stay out of it, as agreed.

**Bonuses.** On top of the circle:

- **Purity:** +2 if every gem and catalyst of the item, old and new, comes from one creature type, +4 if they all come from one single creature (not both).
- **Edge:** Leadership or anything else the GM rules is an edge. Edges and the helper's Advantage climb the same ladder: +2, Advantage, then Advantage + 2 at most; any of them cancels a Disadvantage.
- **Dice:** up to two dice, such as Bardic Inspiration or a Destiny Die.

**The price.** You pay the forge cost of the item's new total, minus what its earlier powers already paid.

**The drain.** Once the power is bound, the rite takes its due in life: **1d10 necrotic damage and 1 level of [Exhaustion](fates-hand-mechanic.md#exhaustion) per point of the item's new SP**. The Soulforger shares both among the circle as they like, themselves included, but the attunee takes at least 1 of each. Everyone in the circle then makes a Charisma save, DC 12 + SP: a success halves their share (round down, minimum 1). For an item of 1 SP, forged alone, the attunee stands outside the circle and takes their share with no save. The [Scepter of Bozetius](magic-items.md#scepter-of-bozetius) halves the necrotic damage.

**Time.** One day of work at the forge per rite, then the item matures for the time on the catalyst's row, watched over by whoever keeps the Soulforge. Several rites in one visit: the days of work add up, and the item matures once, for the longest time.

**The result.**

- **Success:** the item gains its new power and keeps all it had.
- **Beat the DC by 5, or a Natural 20:** also roll a **boon** (section 5).
- **Fail by less than 5:** you may roll again once, for +25% cost and time. If that fails too, roll a **mishap**.
- **Fail by 5 or more:** roll a **mishap**.

> *Example — Mara forges Lirien's flame sword. First rite, the +1: DC 14. Her Soulforging Tools bonus is +5. Lirien performs, beats DC 10 and adds +2. Mara rolls 9: 9 + 5 + 2 = 16. The +1 is bound. The sword now holds 2 PP, so the rite drains 2d10 necrotic damage and 2 levels of Exhaustion: Lirien, the attunee, takes 1 of each, Mara the rest, and each saves for half. Lirien pays 100 gp. The next day, a second rite binds the fire, at DC 16 now that the sword holds 4 PP, for 900 gp. One day of maturation later, the sword is ready.*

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

A gem can grow and take its new catalyst in the same rite. **The DC** is 12 + the item's SP once the change is made; **maturation** follows the catalyst bound, or one day for a rite that binds none.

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

## 6. The Soulcore

Every soulforged item is a **Soulcore**: an awakened object that holds Soulgems and their catalysts, grows through its **Soulcore awakenings** and learns to know its bearer. The power of a catalyst is its **Catalyst Power (CP)**. The power of the Soulcore is its **Soulcore Power (SP)**: the CP of its catalysts added together, 11 at most.

- **Birth.** Bring to the first rite an object of excellent make, set with a small gem worth 10 gp. A fraction of the attunee's life passes into it. It does not hurt.
- **Growth.** The drain of each rite feeds it: life, and a little of the bearer's nature.
- **One Soulcore per character,** Body Forging included.
- **One path.** The item follows one of the three paths of its family, and draws its boosts and its Edges from it. Shade fits only light or medium armor, and Bastion medium or heavy armor or a shield.

| Soulcore Power | Awakening | What it gives |
| --- | --- | --- |
| 3 SP | I | a minor boost |
| 5 SP | II | a major boost |
| 7 SP | III | a major boost and a minor boost |
| 9 SP | IV | a major boost, a minor boost and an Edge |
| 11 SP | V | an Artifact awakening, composed by the GM |

- **Boosts** come from the sheet of your item's family or of its path. Potent Core, True Focus and Extra Charge are on the sheet of every family, but an item can take only one of the three. A boost has one use per long rest, unless it is permanent or says otherwise; taking a limited boost again adds one use.
- **An Edge** is +2 to one skill, or to two different tools, of your path.
- **One at a time.** You can trigger only one boost per roll, attack or activation. Edges and permanent boosts always apply.
- **Rejection.** A Soulcore does not accept just any bearer, least of all the one who killed its last. Once a day, if it judges itself in bad hands, it can discharge: 1d10 necrotic damage per SP, half on a save against DC 10 + SP.

Some paths can give the item a life of its own, with one of their majors:

- **Waking Mind** (Warden, Aegis, Stillwater, Oracle). The Soulcore wakes: it has a mind of its own and speaks to you by telepathy. Choose one skill or two tools of its path: it gives you an Edge on their checks. Once per long rest, it can concentrate in your place on one effect of the Soulcore (a catalyst or a boost of this item, never your own spells). The normal rules of Concentration apply, and your own Concentration stays free. Whenever you or the item takes damage, you make one Constitution save (DC 10 or half the damage, whichever is higher, up to 30) for your effect and the item's; a failure ends both. The item's effect also ends if you have the Incapacitated condition, die, or no longer hold or wear the item.
- **Soul Familiar** (Wayfarer, Shade, Wildblood, Oracle, Hearth). The soul of the item projects a form; the item itself doesn't change, and keeps all its powers. As a Magic action, you make the projection appear within 30 ft of you or fade. It is a familiar, as with *Find Familiar*, with no components, and it has the AC and Hit Points of the form you choose. While it is within 100 ft of you, it can take a Reaction to deliver a Touch of the Soulcore, as it does for a spell with a range of touch. It can be hurt, but its damage never reaches the item. At 0 HP, it fades and can't appear again until you finish a Long Rest.
- **Greater Familiar** (same paths, requires Soul Familiar). The projection can also take the form of an Imp, Pseudodragon, Quasit, Skeleton, Sphinx of Wonder, Sprite or Venomous Snake. When you take the Attack action, you can forgo one of your attacks to let it make one attack with its Reaction. If it forces a save, the DC is 10 + SP. While it is within 100 ft of you, it can take a Reaction when you activate a ranged or area effect of the Soulcore: the effect starts from its space.

All the boosts are in the [Soulforge Workshop](https://noirchicot.github.io/fh-phb/soulforge-workshop.html), on the page of your item.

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

You can set Soulgems in your own body and carry their powers as if you wore the item. Anyone can do it; no feat is needed.

- **No object.** Your flesh holds the gems: up to three Soulgems and their catalysts, under the same three laws.
- **It is your Soulcore.** You have only one: a body-forged character bears no other soulforged item.
- **Spirit gems only:** gems taken from the body of a spirit creature, such as those of the Demon Forest or Tordenfjell. Their Essence is already bound.
- **Melee and yourself.** Its attacks go through your Unarmed Strike, and its areas start from you. It takes no ranged attack.
- **One attunement slot** for the whole. With the [Body Forge Adept](feats.md#body-forge-adept) feat, it takes none of your normal slots.
- **The price is flesh.** Your hit point maximum drops by 1 per PP of the gems you bear, for as long as you bear them.
- **Taking a gem out** destroys its power. You recover the hit points after a long rest.
- **Araags** pay nothing: Karagall's kin bear the forge freely. They still need spirit gems.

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
**Stability** 30d  
**Effect** +1 weapon  
*A curved horn of translucent blue crystal, as long as a forearm. Held against the light, a pale vein runs unbroken from root to tip.*

```
◆  **Catalyst** - Blue Crystal Horn - 2 PP Uncommon
**Origin** Ceratosaurus Alpha (Beast, CR 3)
**Stability** 30d
**Effect** +1 weapon
*A curved horn of translucent blue crystal, as long as a forearm. Held against the light, a pale vein runs unbroken from root to tip.*
```

1. **The symbol**, two spaces, the **type** in bold, then ` - ` the name ` - ` the PP and tier (and ` - ` the value, for a Soulgem). One name only, the part's, short, without the creature's: `Hook-Claw`, not `Ceratosaurus Hook-Claw`.
2. **Origin**, alone on its line: the creature, its type and its CR. A spirit creature reads `(Beast Spirit, CR 3)`. Every part has one, Essence included: it counts for the purity bonus.
3. **The other fields**, separated by ` · `. Skip the line if there are none. Stability is a duration (`30d`), never a date, on catalysts only. No forge DC on a card: it depends on the item it goes into.
4. **Effect** (catalyst), written `unidentified` until *Identify* is cast, with its uses inside it (`2/long rest`). For an Essence: **To infuse**, the minimum gem value.
5. **The description**, in italics, three lines at most. It describes the object, not how it will be used, and never says *requires attunement*: a soulforged item is attuned when it is made.

**◆ ready to forge:** an identified catalyst, a Soulgem. **◇ raw:** an Essence, an unidentified catalyst. Materials are plain loot, not ingredients.

◇&nbsp; **Essence** - 3 PP Uncommon+  
**Origin** Mammoth (Beast, CR 6)  
**To infuse** minimum gem value 250gp

◆&nbsp; **Soulgem** - 3 PP Uncommon+ - 250gp  
**Origin** Mammoth (Beast, CR 6)

---

## Soulforge Lexicon

Every Soulforge term in a few words.

#### Always on
A catalyst with no uses to count, such as a +1 or a Resistance: it works as long as you are attuned.

#### At will
No limit of uses. It is rare, 1 PP only, and each attack still costs a Magic action.

#### Attunee
The one the item binds to. Present for the whole rite, and always takes a share of the drain.

#### Attunement
A soulforged item leaves the forge already attuned to its attunee. Body Forging takes one slot in all.

#### Awakening
A step of the Soulcore, or Soulcore awakening, reached when the Soulcore Power (SP) is 3, 5, 7, 9 and 11. Each one gives boosts, an Edge, or both.

#### Body Forging
Setting spirit gems in your own flesh instead of an object: three gems and three catalysts at most, one attunement slot in all, and −1 to your hit point maximum per PP of the gems.

#### Boon
A gift of the forge, rolled when the Soulforger beats the DC by 5 or rolls a Natural 20.

#### Boost
A power of the Soulcore itself, minor or major, chosen at an awakening. One use per long rest, unless it is permanent or says otherwise. Its save DC is 10 + the Soulcore Power (SP).

#### Catalyst
The magic of an item, taken from a creature. A Soulgem carries one, of at most its PP. Its card says how it is used, what it does and how many uses it has.

#### Catalyst Power
**CP.** The power of one catalyst, as its PP. It sets the strength of its effect and the modifier its healing spells add (CP). Its save DC, and the attack bonus of its Touch, ranged or spell attack, come from the Soulcore Power.

#### Catalyst Strike
How a weapon or a Body Forging delivers an offensive catalyst. It always costs a Magic action: make one normal attack with the weapon or your Unarmed Strike and, on a hit, add the catalyst's effect to its damage. 2 uses per long rest, expended on a miss.

#### Circle
Those who take part in the rite: the Soulforger, the performers and one helper. Together, at most the item's SP.

#### Common majors
The three major boosts on the sheet of every family. An item can take only one of them. **Potent Core:** the save DC of your catalysts becomes 11 + Soulcore Power (SP). **True Focus:** +1 to every attack roll tied to a catalyst's power, Catalyst Strike and On-Hit included. **Extra Charge:** +1 use for one catalyst you choose.

#### Conditions
As a rule, what a catalyst inflicts lasts until the end of your next turn, unless its card says 1 minute: the target then repeats the save at the end of each of its turns. Paralyzed, Stunned and Incapacitated always allow a save first, last until the end of the target's next turn, and leave the catalyst only 1 use.

#### Critical Hit
A catalyst's dice are not doubled on a Critical Hit, except those of an On-Hit.

#### Drain
What a rite takes from the circle once the power is bound: 1d10 necrotic damage and 1 level of Exhaustion per PP of the item's new total.

#### Edge
+2 to a roll; two [edges](skills-synergies.md#what-an-edge-is) make Advantage. The Soulcore gives one at 9 SP: one skill, or two tools, of its path. Some catalysts give one too.

#### Essence
The power a creature's body held, drawn from its signature organ into a gem by *Transfer Essence*. Not its soul.

#### Essence organ
The signature organ that holds the Essence, set by the creature's type: a dragon's heart, an aberration's main eye.

#### Expended on a miss
The use is spent when you attack, hit or miss. This is the rule of the Catalyst Strike, which uses your own weapon attack bonus, never SP + 2.

#### Family
The kind of item: Weapon, Armor, Wondrous (rings, cloaks, wands, staves, tomes and the like) or Body Forging. It decides which catalysts the item can bind, and how it delivers them.

#### Fatigue
Another name for [Exhaustion](fates-hand-mechanic.md#exhaustion): −1 to every d20 test per level.

#### Forge cost
The gold the forge asks, read on the PP ladder at the total PP of the item's catalysts, 11 at most. Each rite pays the difference.

#### Forge DC
The DC of the Soulforger's roll: 12 + the item's Soulcore Power (SP), the power being bound included. Each performer who succeeds lowers it by 2.

#### Harvest
Taking the parts of a slain creature: one Hunting check per creature, DC 12 + its CR, with no second try. A success gives one part. Every 2 points above the DC give one more, three in all at most, or let you go on to the next creature.

#### Helper
One member of the circle who does not perform and is at least Novice with Soulforging Tools. The Soulforger rolls with Advantage.

#### Identify
The spell that tells what power a catalyst holds. Until it is cast, the part is *unidentified* and cannot be forged.

#### Kept on a miss
The use is spent only if you hit. This is the rule of the Touch and of the ranged spell attack, and of a Strike only when its card says so.

#### Materials
Bone, hide, scales: what the object can be made of, for the look. No PP. This is all a creature of CR 0 to ½ gives.

#### Maturation
The time the item rests after the forge, read at the catalyst being bound.

#### Mishap
What goes wrong when the forge fails by 5 or more, or fails twice.

#### On-Hit
A catalyst that adds dice to your hits. It starts when you hit, with no action: for 1 minute, each hit with the weapon or your Unarmed Strike deals the extra damage, that first hit included. 2 uses per long rest. On a Wondrous item, the same catalyst is a Touch.

#### Path
The way an item follows, one of three per family. Weapon: Warden, Wayfarer, Reaver. Armor: Shade, Aegis, Bastion. Body Forging: Wildblood, Stillwater, Bloodfire. Wondrous: Oracle, Tempest, Hearth. It opens its own boosts and Edges, and some catalysts fit only some paths. Shade needs light or medium armor; Bastion, medium or heavy armor or a shield.

#### Performer
One who performs in the circle: Performance (Charisma), DC 8 + SP. Each success lowers the forge DC by 2, one success at most per performer.

#### Power Points
**PP.** The single scale of the Soulforge, from 1 to 11. A creature's parts have PP set by its CR: 1 PP for CR 1–2, and one more for every two CR. An item holds 11 PP at most.

#### Purity
+2 to the forge roll if every part comes from one creature type, +4 from one single creature.

#### Ranged spell attack
What a Touch becomes when the creature struck from afar: same bonus, same action, same uses, kept on a miss. On a weapon, that catalyst is a Catalyst Strike.

#### Reaction catalyst
A catalyst you use with your Reaction, when the trigger written on its card happens. You still have one Reaction per round, however many of these catalysts you bear. A parry that doesn't stop the blow doesn't expend its use.

#### Rejection
The discharge of a Soulcore that judges itself in bad hands, once a day: 1d10 necrotic damage per point of Soulcore Power (SP), half on a save.

#### Resistance
A catalyst that protects you from one damage type, always on. As a Bonus Action, you can turn it outward: the next attack you make or spell you cast this turn deals that type instead, and you lose the Resistance until the start of your next turn.

#### Save DC
10 + the Soulcore Power (SP), whoever bears the item: all the catalysts of an item share it. With Potent Core, it is 11 + SP. An offensive catalyst that asks for a save instead of an attack roll, as areas do, costs a Magic action and has 2 uses per long rest.

#### Soul-bound object
The item that holds the gems: a sword, a cloak, a ring, made under the core rules in any material. It has no PP.

#### Soulcore
An awakened object: a soul-bound object that can hold Soulgems and the catalysts they carry, three of each at most. It is born at its first rite from a fraction of the attunee's life, grows through its Soulcore awakenings and learns to know its bearer. One per character.

#### Soulcore Power
**SP.** The power of the Soulcore: the CP of its catalysts added together, 11 at most. It opens the Soulcore awakenings, sets the save DC of the catalysts and the boosts (10 + SP) and the attack bonus of Touch, ranged and spell attacks made by the item (SP + 2), and gives several boosts their strength.

#### Soulforge
The forge, and the rite that binds a gem and its catalyst into an object, in one roll.

#### Soulforged item
An object with at least one bound power. It is never replaced: it is forged again to grow.

#### Soulforger
The one who leads the rite and makes the forge roll, at least Novice with Soulforging Tools.

#### Soulforging Tools
The Soulforger's tools, rolled with Charisma to lead a rite.

#### Soulgem
A gem filled with Essence. It carries one catalyst, of at most its PP. Three at most per item, 11 PP of catalysts in all.

#### Soulsmith
The owner of a Soulforge.

#### Spell catalyst
A catalyst that casts a spell as written, at the level on its card, with the save DC (10 + SP) and attack bonus (SP + 2) of its Soulcore, and a healing modifier equal to its Catalyst Power (CP). It needs no material component, except the diamond of *Raise Dead* and *Resurrection*, still consumed. Its uses per long rest follow the level it is cast at: 3 up to level 2, 2 at levels 3 and 4, 1 from level 5. That level is set when the catalyst is found, never by the bearer, so a spell found upcast has fewer uses. *Fly* always has 1.

#### Spirit creature
A spiritual creature native to a region, such as the Demon Forest or Tordenfjell. Its Essence lies in the gems on its body: take one and it is ready. Only these gems can be body-forged.

#### Stability
How long a harvested catalyst keeps before the forge: 30 days, or as long as *Gentle Repose* is cast on it every 10 days.

#### Stacking
A weapon holds one +X bonus, and one catalyst of extra damage beside it. Without a +X, it can hold two catalysts of extra damage, of different types. Never three of these.

#### Tier
The rarity that goes with the PP, from Common at 1 PP to Epic+ at 11.

#### Touch
How a Wondrous item delivers an offensive catalyst. It always costs a Magic action: a melee spell attack with a bonus of the Soulcore Power (SP) + 2, fixed by the item and not by you. 2 uses per long rest, kept on a miss. Armor never makes one.

#### Transfer Essence
The 1st-level spell that draws a creature's Essence into a gem, within the hour of its death. No check.

#### Uses
How many times a limited power works between two long rests: 2 for an offensive catalyst, 1 if it Paralyzes, Stuns or Incapacitates, 3 to 1 for a spell depending on its level, 1 or 3 for the others. The card always says.

#### Versatile
A catalyst that all four families can bind.

---

---

<nav class="fh-layer fh-layer--own">
<p><strong>Entirely Fate’s Hand.</strong> The base game says nothing about this subject — every rule on this page is Eric's.</p>
</nav>