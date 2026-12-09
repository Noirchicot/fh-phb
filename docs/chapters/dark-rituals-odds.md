# Dark Rituals: the odds
*An annex to [Dark Rituals](dark-rituals.md): how each roll is built, where the DCs come from, and how often a circle succeeds.*

A circle of four characters of the rite's own level usually finishes in one step. At twice their level, it needs two or three steps and pays for each. A rite of level 30 needs a large circle and a leader to drive it.

## How a check is built

Every roll of a rite is an ordinary d20 check:

> **d20 + ability modifier + your tier in the skill**

| Tier | Bonus |
| --- | --- |
| Novice | half your proficiency bonus, rounded down |
| Adept | your proficiency bonus |
| Expert | double your proficiency bonus |

The tiers and how you buy them: [Skills & Tools](skills-and-tools.md#1-the-quick-version). An [edge](skills-synergies.md#what-an-edge-is) (Help, Leadership) adds +2; two edges are Advantage.

| Roll | Skill | Ability |
| --- | --- | --- |
| The dance | Performance | Charisma |
| The lead's check | Arcana or Religion, as the rite says | Intelligence or Wisdom |
| The backlash | Constitution saving throw | Constitution |

**Two examples at level 10** (proficiency bonus +4). A wizard with Intelligence +5 and **Expert** in Arcana leads at **+13**. A performer with Charisma +3 and **Novice** in Performance dances at **+5**.

## How the DCs are built

> **Lead DC** = 12 + the rite's level
>
> **Dance DC** = 8 + half the rite's level (rounded down), also the DC of the Constitution save

The rite's level measures the rite, not the circle. The lead's DC climbs one point per level, while a character's bonus climbs far slower. The performers close that gap: each held dance takes 2 off, and each failed step another 2. A greedy circle pays for the difference in necrotic damage.

| Rite level | Lead DC | Dance DC | Necrotic per failed step (average) |
| --- | --- | --- | --- |
| 5 | 17 | 10 | 5d10 (27) |
| 10 | 22 | 13 | 10d10 (55) |
| 15 | 27 | 15 | 15d10 (82) |
| 20 | 32 | 18 | 20d10 (110) |
| 30 | 42 | 23 | 30d10 (165) |

## Odds of success

A lead and three performers, all of the same level. Each cell is the chance the rite is complete by the end of that step. *Unaided*: no Leadership, no Help. *Aided*: one performer leads the dance and the lead receives Help.

### A rite of the characters' own level

| Characters | Rite | Unaided: step 1 / 2 / 3 | Aided: step 1 / 2 / 3 |
| --- | --- | --- | --- |
| level 3 | 3 | 87 / 100 / 100 % | 98 / 100 / 100 % |
| level 5 | 5 | 91 / 100 / 100 % | 99 / 100 / 100 % |
| level 7 | 7 | 80 / 99 / 100 % | 94 / 100 / 100 % |
| level 10 | 10 | 80 / 99 / 100 % | 95 / 100 / 100 % |
| level 12 | 12 | 68 / 95 / 100 % | 84 / 100 / 100 % |
| level 15 | 15 | 62 / 91 / 99 % | 78 / 98 / 100 % |

### A rite of twice the characters' level

| Characters | Rite | Unaided: step 1 / 2 / 3 | Aided: step 1 / 2 / 3 |
| --- | --- | --- | --- |
| level 3 | 6 | 69 / 96 / 100 % | 83 / 100 / 100 % |
| level 5 | 10 | 62 / 92 / 99 % | 77 / 98 / 100 % |
| level 7 | 14 | 38 / 72 / 91 % | 53 / 86 / 97 % |
| level 10 | 20 | 22 / 52 / 77 % | 38 / 71 / 90 % |
| level 12 | 24 | 2 / 17 / 41 % | 15 / 41 / 67 % |
| level 15 | 30 | 0 / 0 / 4 % | 0 / 8 / 26 % |

### A rite of level 30: more performers

| Characters | Performers | Unaided: step 1 / 2 / 3 | Aided: step 1 / 2 / 3 |
| --- | --- | --- | --- |
| level 10 | 3 | 0 / 0 / 1 % | 0 / 1 / 11 % |
| level 10 | 6 | 0 / 1 / 7 % | 1 / 10 / 32 % |
| level 10 | 9 | 0 / 3 / 18 % | 2 / 20 / 50 % |
| level 15 | 3 | 0 / 0 / 4 % | 0 / 8 / 27 % |
| level 15 | 6 | 0 / 3 / 16 % | 3 / 21 / 49 % |
| level 15 | 9 | 0 / 8 / 30 % | 7 / 33 / 66 % |

## Assumptions

- The lead is **Expert** in Arcana; the performers are **Novice** in Performance. Ability modifiers +3, +4 from level 4, +5 from level 8 (performers +2, then +3).
- *Aided*: the dance leader is Expert in Performance and Adept in Leadership, and reaches as many performers as the roll allows; the lead gains +2 from Help.
- A performer who fails dances again on the next step.
- 100,000 to 200,000 simulated rites per cell. Damage is not counted in these tables.

---

<nav class="fh-layer fh-layer--own">
<p><strong>Entirely Fate’s Hand.</strong> The base game says nothing about this subject — every rule on this page is Eric's.</p>
</nav>
