
# Soulforge Crafting

The **Soulforge** binds the power of a slain creature into an object. The result, a **soulforged item**, is never replaced: it grows with its bearer.

> "Every soulforged blade remembers the creature it was made from. The best ones remember it fondly."

---

## 1. The Soulforge in four words

- **Catalyst.** The magic: a +1, a burst of fire, a healing spell. You take it from a creature.
- **Soulgem.** A gem filled with a creature's Essence. It carries one catalyst.
- **Soulcore.** The object that holds the gems. It awakens as it grows.
- **Soulforge.** The rite that binds the gems and their catalysts into the object.

Everything is measured in [Power Points](#power-points) (**PP**), from 1 to 11. The PP of one catalyst are its **Catalyst Power (CP)**. The CP of all the catalysts of an item, added together, are its **Soulcore Power (SP)**.

Three laws hold every item together:

1. **One power per gem.** A Soulgem carries one catalyst, of at most its own PP.
2. **Three powers, 11 SP.** An item holds at most three Soulgems and three catalysts, for 11 SP in all.
3. **One rite, one roll.** Every gem and catalyst you have set is bound at once, against the SP the item will have.

> *Example — Lirien wants a flame sword +1: a +1 catalyst (2 PP), a catalyst of 1d6 fire damage (2 PP), and a Soulgem of 2 PP for each. One rite binds both: the sword will have 4 SP, so DC 16. It costs 1,000 gp to forge.*

Every catalyst you can find is in the [Catalyst Index](https://noirchicot.github.io/fh-phb/soulforge-workshop.html#catalysts) of the Soulforge Workshop.

---

## 2. The PP ladder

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

- **Creature CR** sets the PP of its Essence, and the most PP its catalysts can have. A creature of CR 0 to ½ gives only materials.
- **Soulgem:** any gemstone worth at least this value. Beyond Epic+, it takes a unique gem.
- **Maturation:** read the row of the strongest catalyst you bind.
- **Tier and forge cost:** read the row of the item's SP.

---

## 3. From the kill to the forge

### 3.1 Know — *what can it give?*

As a **Study** action, make a check with the skill of the creature's type, DC 12 + its CR. You have +2 if you have met this creature before.

| Skill | Creature types |
| --- | --- |
| Arcana | Aberrations, Elementals |
| Religion | Celestials, Fiends, Undead |
| Investigation | Constructs, Monstrosities |
| Medicine | Giants, Humanoids, Undead |
| Nature | Oozes, Plants, Beasts |
| History | Humanoids, Dragons, Fey |

- **Success:** you know which parts to take. Only *Identify* tells what power a catalyst holds.
- **Success by 5 or more:** you need no other check for this creature type until your next Short Rest.

### 3.2 Harvest — *take the parts*

Make a **Hunting** check, **DC 12 + the creature's CR**. It takes 1 minute. Each creature allows **one attempt**, whoever makes it.

- **Failure:** the body yields nothing.
- **Success:** you recover one part. The Essence organ counts as a part. Every 2 points above the DC give you one **step**.
- **Spend a step** to recover one more part, three in all at most, or to go on to the next creature with a new check. With no step left for it, your harvest ends.

These change the check:

- **Edge.** The skill of the creature's type gives you an [edge](skills-synergies.md#what-an-edge-is).
- **Helper.** Someone at least Novice in Hunting gives you [Advantage](skills-synergies.md#the-help-action-advantage). You count as one team: one check, one set of steps. Other teams can work on other bodies.
- **Spoiled body.** The DC rises by 1 for every hit point below 0.
- **Strike to not kill.** Declare a non-lethal blow when the creature drops to 0 HP: it makes no Constitution save ([Battlefield Rules](battlefield.md)) and is Unconscious for 1 hour. With a weapon, that attack has Disadvantage.

> *Example — A CR 5 Aberration at −1 HP: DC 18. Karnos gets 23, so two steps. He takes three parts and stops, or takes two and goes on to the next body.*

### 3.3 Prepare — *build, infuse, identify*

- **The object.** An artisan makes it under the core rules, at its production cost, in any material. For its first rite, it must be of excellent make and set with a small gem worth 10 gp.
- **The Soulgem.** Within 1 hour of harvesting the creature's **signature organ** ([appendix](#appendix-parts-by-creature-type)), hold a gem against it and cast [Transfer Essence](spells.md#transfer-essence) (1st level). No check.
- **The catalyst.** Cast *Identify* on it.

| Part | Keeps for |
| --- | --- |
| Essence, once harvested, before its gem | 1 hour, or 10 hours under *Gentle Repose* |
| Catalyst | 30 days, or as long as *Gentle Repose* is cast on it every 10 days |
| Soulgem, object | forever |

### 3.4 Forge — *one rite, one roll*

One rite binds every Soulgem and catalyst you have set in the item. You do not choose between them. Below, **SP is always what the item will have at the end of the rite**.

| Roll | DC |
| --- | --- |
| Performance (Charisma), each Ritualist | 8 + SP |
| Soulforging Tools (Charisma), the Soulforger | 12 + SP, −2 per successful Ritualist |
| Charisma save against the drain | 12 + SP |

**The circle.** Everyone in it holds one of three posts. Together they number **at most the item's SP**. An item of 1 SP is the exception: the attunee joins the Soulforger as a Ritualist, but their Performance does not lower the DC. An attunee who is the Soulforger forges it alone.

- **Soulforger.** Leads the rite and rolls Soulforging Tools. Must be at least Novice with Soulforging Tools; every Soulforge keeps its grimoire.
- **Assistant.** Takes the Help action for the Soulforger. One at most, at least Novice with Soulforging Tools.
- **Ritualist.** Rolls Performance. Anyone can, and there can be several.

The **attunee**, the one the item binds to, must hold one of the three posts.

**The circle is closed.** Once the rite begins:

- **Nothing comes in.** Any outside interference interrupts the rite.
- **Hold your post.** Everyone uses their action each turn to stay in the rite.
- **Leave your post,** and you exit the circle: you cannot come back during this rite. The rite goes on without you and without your bonus, and the Soulforger shares the drain again among those who remain. If the Soulforger or the attunee leaves, the rite is interrupted.
- **Healing comes from inside,** as a Bonus Action: a potion, a spell or a power.
- **Interrupted,** the rite ends. Nothing is bound, but you keep your Soulgems and catalysts. A try cut short brings no drain; a try that has ended has already brought its own. The gold is lost: the forge cost, plus 25% for each further try begun.

**The rite.** It takes one day of work, in this order:

1. **Perform.** Each Ritualist rolls once. Each success lowers the forge DC by 2.
2. **Share the drain.** The rite will deal **1d10 necrotic damage and 1 level of [Exhaustion](fates-hand-mechanic.md#exhaustion){ .fh-lien title="In Fate's Hand, each level is −1 to every d20 test, and level 6 is death. A long rest removes a level, and a short rest removes one more once per long rest." } per SP**. The Soulforger shares the dice and the levels among the circle. The attunee takes at least one of each.
3. **Bind.** The Soulforger rolls against the forge DC.
4. **Drain.** On a success, or a failure by less than 5, everyone takes their share and makes the Charisma save: a success halves it (round down, minimum 1).
5. **Mature.** The item rests at the Soulforge for its maturation. After several rites in one visit, it matures once, for the longest time.

**Bonuses to the forge roll:**

- **Purity:** +2 if every gem and catalyst of the item comes from one creature type, or +4 if they all come from one single creature.
- **Edges:** Leadership, or anything else the GM rules. Edges and the Assistant climb one ladder: +2, then Advantage, then Advantage + 2 at most. The Assistant alone gives Advantage. Any of them cancels Disadvantage.
- **Dice:** up to two, such as Bardic Inspiration or a Destiny Die.

**The result:**

| Forge roll | Result |
| --- | --- |
| Beat the DC by 5, or Natural 20 | everything is bound, and you roll a **boon** |
| Success | everything is bound |
| Fail by less than 5 | nothing is bound or destroyed, but everyone takes the **drain**; stop there, or go on at once |
| Fail by 5 or more | roll a **mishap** |

**Going on.** Roll against the forge DC again, with no pause. The Ritualists' successes still count. Each new try costs 25% more of the rite's forge cost, and brings its own drain, shared in the same way. If you stop, all that gold is still paid, and you keep your Soulgems and catalysts.

**Cost.** Pay the forge cost of the item's new SP, minus that of its old SP. The [Scepter of Bozetius](magic-items.md#scepter-of-bozetius) halves the necrotic damage of the drain.

> *Example — Mara forges the +1 and the fire into Lirien's sword: 4 SP, DC 16. Lirien is the Ritualist and beats DC 12, so the forge DC falls to 14. Mara rolls 9, +5 with her tools: 14, and both are bound. The drain is 4d10 and 4 levels of Exhaustion: two of each for Lirien, two of each for Mara, before their saves. Cost: 1,000 gp. After 1 day of maturation, the sword is ready.*

The rite is also described in [Dark Rituals](dark-rituals.md#soulforge-an-item).

---

## 4. Growing an item

Make all your changes in one rite: one roll for everything, and one boon or mishap at most.

| Change | What it does |
| --- | --- |
| **Add a power** | set one more Soulgem and its catalyst |
| **Replace a power** | bind another catalyst to a gem, of at most its PP; you get the old catalyst back |
| **Remove a power** | pull a catalyst; you get it back, but its Soulgem is destroyed |
| **Grow a Soulgem** | one gem gains +1 PP, once per gem ever; pay the next gem value |

- **SP.** Every DC uses the SP the item will have after the rite. To pull a catalyst, count what remains: a 7-SP item that loses 3 PP is at DC 16.
- **Together.** A gem can grow and take its new catalyst in the same rite.
- **Cost.** The difference in forge cost, but never less than half the forge cost of the new SP.
- **Maturation.** That of the strongest catalyst bound, or 1 day if the rite binds none.
- **Failure.** A mishap decides what is destroyed (section 5).

**Removing a power** uses the same roll, but not the tables:

| Forge roll | Result |
| --- | --- |
| Beat the DC by 5, or Natural 20 | you get the catalyst **and** its Soulgem back, instead of a boon |
| Success | you get the catalyst back; the Soulgem is destroyed |
| Fail by less than 5 | nothing changes, but everyone takes the drain; stop, or go on |
| Fail by 5 or more | the catalyst is destroyed, and the circle takes the damage of a mishap with one thing destroyed |

If the same rite also binds something, a great success gives you the choice between the Soulgem and a boon, and a failure by 5 or more is a normal mishap.

> *Example — Karnos has a 4-SP flame blade and adds a 3-PP fire ward. The blade goes to 7 SP: DC 19, 2 days of maturation, 21,500 gp (22,500 minus 1,000).*

---

## 5. Mishaps and boons

On both tables, 1 is the worst and 10 the best. A boon never adds a power, and a mishap never leaves a lasting flaw.

**Mishaps.** Roll a d10 when the forge fails by 5 or more. Whatever the result, **nothing is bound and there is no drain**. A mishap can destroy three things: the **catalyst**, the **Soulgem** and the **Soulcore**. What the table does not name survives, and the item always keeps the powers it already had.

| d10 | The forge turns on you |
| --- | --- |
| 1 | **Mystery crit.** The worst the forge can do. What it destroys, whom it hurts and how it happens are the GM's to tell. |
| 2 | **Catastrophe.** The catalyst, the Soulgem and the Soulcore are destroyed. The circle takes 3d10 necrotic per SP. |
| 3 | **Dead Soulcore.** The Soulcore is destroyed. The circle takes 1d10 necrotic per SP. |
| 4 | **Total loss.** The catalyst and the Soulgem are destroyed. The circle takes 2d10 necrotic per SP. |
| 5–6 | **Detonation.** The Soulgem is destroyed. The circle takes 1d10 necrotic per SP. |
| 7 | **Burnt catalyst.** The catalyst is destroyed. The circle takes 1d10 necrotic per SP. |
| 8 | **Shockwave.** The circle takes 1d10 necrotic per SP. Nothing is destroyed. |
| 9 | **Backlash.** The Soulforger takes 1d10 necrotic per SP. Nothing is destroyed. |
| 10 | **The soul slips away.** Nothing is destroyed, and no one is hurt. |

- **One pair only.** The catalyst and the Soulgem are one pair this rite was binding or pulling. If the rite had several, you choose which one. The others survive.
- **The Soulcore,** once destroyed, never comes back: see [section 6.6](#66-a-destroyed-soulcore).
- **Damage.** 1d10 per SP for each thing destroyed. SP is what the item would have had after the rite. Everyone in the circle takes the full damage: it is not shared.
- **Save.** Each of them makes the save of the drain, Charisma DC 12 + SP, for half.

**Boons.** Roll a d10 when you beat the forge DC by 5 or roll a Natural 20. Everything is bound, and the boon applies to this rite.

| d10 | The souls sing true |
| --- | --- |
| 1 | **Quick bind.** The maturation is halved. |
| 2 | **Thrifty forge.** Half the forge cost of this rite is refunded. |
| 3 | **Gentle drain.** The drain deals half its necrotic damage. |
| 4 | **Light toll.** Each share of the drain has 1 level of Exhaustion less. |
| 5 | **Bound at once.** The item needs no maturation. |
| 6 | **Spared flesh.** The drain deals no necrotic damage. |
| 7 | **Spared breath.** The drain gives no Exhaustion. |
| 8 | **Fuller gem.** One Soulgem of this rite, your choice, gains +1 PP, so it can later carry a stronger catalyst. |
| 9 | **Free forge.** The whole forge cost of this rite is refunded. |
| 10 | **Mystery crit.** The best the souls can give. What it is and how it happens are the GM's to tell. |

---

## 6. The Soulcore

A soulforged item is a **Soulcore**: an awakened object that learns to know its bearer. It is born at its first rite, from a painless fraction of the attunee's life, and each drain feeds it. **A character has only one Soulcore**, Body Forging included.

### 6.1 Family and path

The **family** is the kind of item. It decides which catalysts the item can bind: the card of each catalyst names its families. **Versatile** means all four.

The **path** is chosen among the three of the family. It opens its own boosts and Edges, and some catalysts fit only some paths.

| Family | Path | Its way | Edge: one skill | or two tools |
| --- | --- | --- | --- | --- |
| **Weapon** | **Warden** | Hold a passage, protect through threat | Vigilance, Tactics, Leadership, Medicine, Intimidation | Smith's, Carpenter's, Mount (Land), Vehicles (Land), Instrument (Wind) |
| **Weapon** | **Wayfarer** | Open the road and bring the others back | Survival, Hunting, Delve, Athletics, Nature | Cartographer's, Navigator's, Mount (Land), Vehicles (Water), Cobbler's |
| **Weapon** | **Reaver** | Exploit an opening | Might, Athletics, Intimidation, Hunting, Tactics | Smith's, Leatherworker's, Mount (Land), Poisoner's, Woodcarver's |
| **Armor** | **Shade** | Escape danger, move unseen | Stealth, Acrobatics, Sleight of Hand, Streetwise, Deception | Thieves', Disguise Kit, Forgery Kit, Weaver's, Cobbler's |
| **Armor** | **Aegis** | Resist magic | Arcana, Religion, Medicine, Nature, Vigilance | Alchemist's, Herbalism Kit, Jeweler's, Glassblower's, Calligrapher's |
| **Armor** | **Bastion** | Hold your ground, take the blow | Athletics, Might, Vigilance, Tactics, Leadership | Mason's, Carpenter's, Smith's, Vehicles (Land), Tinker's |
| **Body Forging** | **Wildblood** | Borrow an animal's traits | Animal Handling, Hunting, Nature, Survival, Stealth | Herbalism Kit, Leatherworker's, Mount (Land), Mount (Air), Mount (Water) |
| **Body Forging** | **Stillwater** | Master your movement | Acrobatics, Athletics, Stealth, Sleight of Hand, Insight | Calligrapher's, Weaver's, Instrument (Strings), Glassblower's, Woodcarver's |
| **Body Forging** | **Bloodfire** | Push past your limits | Might, Athletics, Intimidation, Survival, Hunting | Smith's, Mason's, Brewer's, Mount (Land), Instrument (Other) |
| **Wondrous** | **Oracle** | Reveal and understand | Academics, Investigation, Arcana, Appraise, History | Calligrapher's, Forgery Kit, Cartographer's, Jeweler's, Glassblower's |
| **Wondrous** | **Tempest** | Shape offensive magic | Arcana, Nature, Tactics, Vigilance, Investigation | Alchemist's, Glassblower's, Tinker's, Navigator's, Vehicles (Air) |
| **Wondrous** | **Hearth** | Heal and share | Medicine, Survival, Persuasion, Performance, Insight | Cook's, Brewer's, Herbalism Kit, Instrument (Strings), Weaver's |

Shade fits only light or medium armor. Bastion fits medium or heavy armor, or a shield.

### 6.2 Awakenings

| Soulcore Power | Awakening | You choose |
| --- | --- | --- |
| 3 SP | I | a minor boost |
| 5 SP | II | a major boost |
| 7 SP | III | a major boost and a minor boost |
| 9 SP | IV | a major boost, a minor boost and an Edge |
| 11 SP | V | an Artifact awakening, composed by the GM |

- **Boosts** come from the list of your family or of your path, in the [Soulforge Workshop](https://noirchicot.github.io/fh-phb/soulforge-workshop.html). A boost has one use per Long Rest, unless it says otherwise. Taking a limited boost again adds one use; a permanent boost does not stack with itself.
- **The Edge** is +2 to one skill, or to two different tools, of your path.
- **One boost at a time.** You can trigger only one boost per roll, attack or activation. Edges and permanent boosts always apply.
- **Save DC of a boost:** 10 + SP, unless it says otherwise.

Every family has these three major boosts, but **an item can take only one of them**:

- **Potent Core.** The save DC of your catalysts becomes 11 + SP.
- **True Focus.** +1 to every attack roll tied to a catalyst, Catalyst Strike and On-Hit included.
- **Extra Charge.** One catalyst of your choice gains 1 use.

### 6.3 Using your catalysts

All the catalysts of an item share the same numbers, whoever bears it:

- **Save DC:** 10 + SP.
- **Attack bonus** of a Touch, a ranged spell attack or a spell: SP + 2.
- **Healing modifier** of a spell: the CP of its catalyst.

A catalyst is always on, or has the number of uses written on its card. Uses return on a Long Rest. The family of the item decides how an offensive catalyst strikes:

| Mode | Family | How it works | Uses |
| --- | --- | --- | --- |
| **Catalyst Strike** | Weapon, Body Forging | Magic action: one normal attack with the weapon or your Unarmed Strike, with your own bonus. On a hit, add the effect. | 2, spent even on a miss |
| **On-Hit** | Weapon, Body Forging | No action, when you hit: for 1 minute, each hit deals the extra damage, the first included. On a Wondrous item, it is a Touch. | 2 |
| **Touch** | Wondrous | Magic action: a melee spell attack, or a ranged one if the card says so. | 2, kept on a miss |
| **Save or area** | see the card | Magic action: the target or the area makes a save. | 2 |

Other catalysts work the same way on every item that can bind them:

- **Spell.** Cast it as written, at the level on its card, with no material component except the diamond of *Raise Dead* and *Resurrection*. It has 3 uses if cast at level 0 to 2, 2 uses at level 3 or 4, 1 use from level 5. *Fly* always has 1.
- **Healing.** Only Armor and Wondrous items bind healing spells. Body Forging can also bind *False Life*.
- **Utility.** Movement, senses, light, disguise: the card gives the action, the duration and the uses.
- **Reaction.** You use it when its trigger happens, and it takes your one Reaction of the round. A parry that does not stop the blow keeps its use.
- **Resistance.** Always on. As a Bonus Action, turn it outward: your next attack or spell this turn deals that damage type instead, and you lose the Resistance until the start of your next turn.

These rules always apply:

- **Conditions** last until the end of your next turn. If the card says 1 minute, the target repeats the save at the end of each of its turns.
- **Paralyzed, Stunned and Incapacitated** always allow a save, last until the end of the target's next turn, and leave the catalyst 1 use.
- **Critical Hits** do not double the dice of a catalyst, except those of an On-Hit.
- **Stacking.** A weapon holds one +X and one catalyst of extra damage, or two catalysts of extra damage of different types. Never three of these.

> *Example — Lirien's sword has 4 SP and its fire is an On-Hit. She hits: for 1 minute, each hit deals +1d6 fire damage. If she later binds a catalyst that asks for a save and brings the sword to 7 SP, its DC is 17.*

### 6.4 A Soulcore with a life of its own

Three major boosts of some paths wake the item itself.

**Waking Mind** *(Warden, Aegis, Stillwater, Oracle).* The item has a mind and speaks to you by telepathy.

- It gives you an Edge on one skill or two tools of its path.
- Once per Long Rest, it can concentrate in your place on one effect of the item, a catalyst or a boost, never on your own spells. Your own Concentration stays free.
- When you or the item takes damage, make one Constitution save for both Concentrations: DC 10 or half the damage, whichever is higher, up to 30. A failure ends both.
- The item's effect also ends if you are Incapacitated, die, or no longer hold or wear the item.

**Soul Familiar** *(Wayfarer, Shade, Wildblood, Oracle, Hearth).* The soul of the item projects a familiar, as with *Find Familiar*, with no components. The item does not change.

- As a Magic action, you make it appear within 30 ft of you, or fade.
- While it is within 100 ft of you, it can take a Reaction to deliver a Touch of the item.
- Its damage never reaches the item. At 0 HP, it is gone until you finish a Long Rest.

**Greater Familiar** *(same paths, requires Soul Familiar).* The projection can also be an Imp, Pseudodragon, Quasit, Skeleton, Sphinx of Wonder, Sprite or Venomous Snake.

- When you take the Attack action, you can forgo one attack to let it make one with its Reaction. If it forces a save, the DC is 10 + SP.
- While it is within 100 ft of you, it can take a Reaction when you activate a ranged or area effect of the item: the effect starts from its space.

### 6.5 Rejection

A Soulcore does not accept just any bearer, least of all the one who killed its last. Once a day, if it judges itself in bad hands, it can deal **1d10 necrotic damage per SP** to its bearer, or half on a save, DC 10 + SP.

### 6.6 A destroyed Soulcore

The item keeps every power it already had, with the same numbers, but it is now a classic magic item. **It can never grow again:** no new rite, no new awakening. If the Soulcore dies at the item's first rite, the object stays ordinary and can never be soulforged.

It no longer counts as your Soulcore: you can begin another.

---

## 7. Special sources

- **Essence is not the soul.** *Transfer Essence* takes the power of the body. The creature can still be raised, and a [Harvest Chalice](magic-items.md#harvest-chalice) can still claim its soul in the first 1d4 rounds.
- **A soul in a Soulgem.** A soul kept in a Harvest Chalice can fill a gem as an Essence would, with the PP of its CR. It is an evil act: the soul is imprisoned as long as the item lasts.
- **Spirit creatures.** Spiritual creatures native to a region, such as the Demon Forest or Tordenfjell. They keep their type: `Beast Spirit`. Their Essence lies in the gems on their body: take one, and it is ready without *Transfer Essence*. Only these gems can be body-forged.
- **Aberrants.** The PP of an Aberrant's Essence equal its Destiny Score, and the [Arcana](fates-hand-mechanic.md#8-the-major-arcana) it awakened to is a catalyst of its own.
- **Nothing to take.** A summoned or conjured creature leaves nothing. A shapechanger reverts at 0 HP. A Celestial or a Fiend slain off its home plane, outside a *magic circle*, turns to dust.
- **Beyond Epic.** Artifact Essence comes only from unique sources, never from a CR.

---

## 8. Owning a soulforged item

- **Attunement.** The item leaves the forge attuned to its attunee: its description never says *requires attunement*.
- **Dormant.** Without attunement, it loses its powers. Waking it takes a fresh Essence and half its production cost, and deals **1d10 necrotic damage per SP** to its bearer.
- **Resale.** The item is bound to its bearer. Taking someone else's means forging it again.

### Body Forging

You can set Soulgems in your own body and carry their powers as if you wore the item. It needs no feat, and it is your one Soulcore.

- **Gems.** Up to three Soulgems and their catalysts, under the same three laws. Only spirit gems work.
- **Price.** Your hit point maximum drops by 1 per PP of the gems, as long as you bear them. **Araags** pay nothing.
- **Attunement.** It takes one slot in all, or none of your normal slots with the [Body Forge Adept](feats.md#body-forge-adept) feat.
- **Attacks.** They go through your Unarmed Strike, and areas start from you. You make no ranged attack with it. Some spells affect only you: the card says so.
- **Removal.** Taking a gem out destroys its power. You recover the hit points after a Long Rest.

---

## Appendix — parts by creature type

The **Essence organ** is the signature organ that fills a Soulgem. **Materials** are plain stock for the object, with no PP.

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

An ingredient is always written the same way:

◆&nbsp; **Catalyst** - Blue Crystal Horn - 2 PP Uncommon  
**Origin** Ceratosaurus Alpha (Beast, CR 3)  
**Stability** 30d  
**Effect** +1 weapon  
*A curved horn of translucent blue crystal, as long as a forearm. Held against the light, a pale vein runs unbroken from root to tip.*

1. **The symbol**, the **type** in bold, the name of the part, its PP and tier, and the value of a Soulgem. The name has two or three words and leaves out the creature: `Pinning Hook-Claw`, not `Ceratosaurus Hook-Claw`. **◆** is ready to forge: an identified catalyst, a Soulgem. **◇** is raw: an Essence, an unidentified catalyst.
2. **Origin:** the creature, its type and its CR, such as `(Beast Spirit, CR 3)`.
3. **Stability,** for a catalyst: a duration, never a date. Several fields on one line are separated by ` · `.
4. **Effect,** with its uses, or `unidentified`. For an Essence: **To infuse**, the minimum gem value.
5. **The description,** in italics, three lines at most.

◇&nbsp; **Essence** - 3 PP Uncommon+  
**Origin** Mammoth (Beast, CR 6)  
**To infuse** minimum gem value 250gp

◆&nbsp; **Soulgem** - 3 PP Uncommon+ - 250gp  
**Origin** Mammoth (Beast, CR 6)

---

## Soulforge Lexicon

#### Always on
A catalyst with no uses to count, such as a +1 or a Resistance. It works as long as you are attuned.

#### Assistant
One member of the circle, at least Novice with Soulforging Tools, who takes the Help action. Gives the Soulforger Advantage.

#### At will
No limit of uses. Rare, and 1 PP only.

#### Attunee
The one the item binds to. Holds one of the three posts of the circle, and always takes a share of the drain.

#### Attunement
Made at the forge: the item leaves it attuned to its attunee. Body Forging takes one slot in all.

#### Awakening
A step of the Soulcore, at 3, 5, 7, 9 and 11 SP. It gives boosts, an Edge, or both.

#### Body Forging
Setting spirit gems in your own flesh instead of an object. −1 to your hit point maximum per PP of the gems.

#### Boon
A gift of the forge, when you beat the DC by 5 or roll a Natural 20: time, gold, a lighter drain or a fuller gem, never a new power. When you remove a power, you save its Soulgem instead.

#### Boost
A power of the Soulcore itself, minor or major, chosen at an awakening. One use per Long Rest, unless it says otherwise.

#### Catalyst
The magic of an item, taken from a creature. A Soulgem carries one, of at most its PP.

#### Catalyst Power
**CP.** The PP of one catalyst. It sets the strength of its effect and its healing modifier.

#### Catalyst Strike
How a weapon or a Body Forging delivers an offensive catalyst: a Magic action, one normal attack with your own bonus, plus the effect on a hit. 2 uses, spent even on a miss.

#### Circle
The Soulforger, the Assistant and the Ritualists, the attunee among them. At most the item's SP. It is closed during the rite: each uses their action every turn to hold their post, and whoever leaves cannot come back.

#### Common majors
Potent Core, True Focus and Extra Charge, open to every family. An item can take only one.

#### Conditions
They last until the end of your next turn, or 1 minute with a new save each turn if the card says so. Paralyzed, Stunned and Incapacitated always allow a save first.

#### Critical Hit
It does not double the dice of a catalyst, except those of an On-Hit.

#### Drain
What a rite takes in life when it succeeds or fails by less than 5: 1d10 necrotic damage and 1 level of Exhaustion per SP, shared.

#### Edge
+2 to a roll; two [edges](skills-synergies.md#what-an-edge-is) make Advantage. The Soulcore gives one at 9 SP, and some catalysts give one.

#### Essence
The power a creature's body held, drawn into a gem by *Transfer Essence*. Not its soul.

#### Essence organ
The signature organ that holds the Essence, set by the creature's type.

#### Expended on a miss
The use is spent when you attack, hit or miss. The rule of the Catalyst Strike.

#### Family
Weapon, Armor, Wondrous (rings, cloaks, wands, staves, tomes and the like) or Body Forging. It decides which catalysts the item can bind, and how they strike.

#### Fatigue
Another name for [Exhaustion](fates-hand-mechanic.md#exhaustion){ .fh-lien title="In Fate's Hand, each level is −1 to every d20 test, and level 6 is death. A long rest removes a level, and a short rest removes one more once per long rest." }: −1 to every d20 test per level.

#### Forge cost
The gold of the forge, read on the PP ladder at the item's SP. Each rite pays the difference.

#### Forge DC
12 + the SP the item will have after the rite, −2 per successful Ritualist. One roll for everything the rite binds or removes.

#### Harvest
One Hunting check per creature, DC 12 + its CR. A success gives one part; every 2 points above the DC give one more, three at most, or the next creature.

#### Identify
The spell that tells what power a catalyst holds. An unidentified catalyst cannot be forged.

#### Kept on a miss
The use is spent only if you hit. The rule of the Touch and of the ranged spell attack, and of a Strike when its card says so.

#### Materials
Bone, hide, scales: stock for the object, with no PP.

#### Maturation
The time the item rests after the rite, read at the strongest catalyst bound.

#### Mishap
What goes wrong when the forge fails by 5 or more: damage, or one catalyst, its Soulgem or the Soulcore destroyed. Nothing is bound, and no flaw remains.

#### Mystery crit
The 1 of the mishaps and the 10 of the boons. The GM decides what happens, and tells it.

#### On-Hit
A catalyst that adds dice to each of your hits for 1 minute, from the hit that starts it. 2 uses. On a Wondrous item, it is a Touch.

#### Path
One of the three ways of a family. It opens its own boosts and Edges, and some catalysts fit only some paths.

#### Power Points
**PP.** The single scale of the Soulforge, from 1 to 11: 1 PP for CR 1–2, and one more for every two CR.

#### Purity
+2 to the forge roll if every part comes from one creature type, or +4 from one single creature.

#### Ranged spell attack
A Touch that strikes from afar: same bonus, action and uses. On a weapon, that catalyst is a Catalyst Strike.

#### Reaction catalyst
A catalyst you use with your Reaction, when the trigger on its card happens.

#### Rejection
The discharge of a Soulcore in bad hands, once a day: 1d10 necrotic damage per SP, half on a save.

#### Resistance
A catalyst that protects you from one damage type. As a Bonus Action, it lends that type to your next attack or spell, and is lost until your next turn.

#### Ritualist
A member of the circle who rolls Performance (Charisma), DC 8 + SP. A success lowers the forge DC by 2.

#### Save DC
10 + the item's SP, for its catalysts and its boosts. With Potent Core, 11 + SP for the catalysts.

#### Soul-bound object
The object that holds the gems, made under the core rules in any material. It has no PP.

#### Soulcore
A soulforged item, awakened by its first rite. Three Soulgems and three catalysts at most. One per character. If a mishap destroys it, the item keeps its powers but can never grow again.

#### Soulcore Power
**SP.** The CP of all the catalysts of an item, added together, 11 at most. It sets the awakenings, the DCs and the attack bonus.

#### Soulforge
The forge, and the rite that binds gems and their catalysts into an object, all in one roll.

#### Soulforged item
An object with at least one bound power.

#### Soulforger
The one who leads the rite and makes the forge roll.

#### Soulforging Tools
The tools of the Soulforger, rolled with Charisma.

#### Soulgem
A gem filled with Essence. It carries one catalyst, of at most its PP.

#### Soulsmith
The owner of a Soulforge. They can lead the rite, perform, or stay out of it, as agreed.

#### Spell catalyst
A catalyst that casts a spell as written, at the level on its card, never chosen by the bearer. 3 uses up to level 2, 2 at levels 3 and 4, 1 from level 5.

#### Spirit creature
A spiritual creature native to a region. The gems on its body already hold its Essence, and only they can be body-forged.

#### Stability
How long a catalyst keeps before the forge: 30 days, or as long as *Gentle Repose* is cast on it every 10 days.

#### Stacking
A weapon holds one +X and one catalyst of extra damage, or two of extra damage of different types.

#### Step
Every 2 points above the DC of a harvest. It buys one more part, or the next creature.

#### Tier
The rarity that goes with the PP, from Common to Epic+.

#### Touch
How a Wondrous item delivers an offensive catalyst: a Magic action, a melee spell attack at SP + 2. 2 uses, kept on a miss.

#### Transfer Essence
The 1st-level spell that draws a creature's Essence into a gem, within 1 hour of harvesting its signature organ.

#### Uses
How many times a catalyst works between two Long Rests. The card says it.

#### Utility catalyst
A catalyst that neither attacks nor heals: movement, senses, light, disguise.

#### Versatile
A catalyst that all four families can bind.

---

<nav class="fh-layer fh-layer--own">
<p><strong>Entirely Fate’s Hand.</strong> The base game says nothing about this subject — every rule on this page is Eric's.</p>
</nav>