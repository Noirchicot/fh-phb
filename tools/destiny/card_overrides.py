"""Hand-written card data for the Destiny tracker (read by build_data.py).

VIBS: the invented Vibrations of the three cards played at Eric's table, written out
like spell cards (reviewed by Eric 2026-12-12). "guess" lists fields I inferred.
Entries with spell= are SRD spells, quoted as printed by build_data.py.

POWERS: every Arcana power as a card. kind/trigger/frequency are my reading of the
power text; "mode" says what the tracker's Use button does:
  auto  = the tracker already applies it (no button press needed)
  world = The World's group-size roll
  mark  = marks the power used until the next short or long rest (see "frequency")
  log   = writes it in the journal (and the game log when linked to a table)
"""

VIBS = {
    "the-moon": [
        dict(school="Transmutation", time="Action", range="Self", duration="1 hour", save=None, tag="Senses",
             text="For the duration, you have Darkvision with a range of 60 feet.", guess=["school", "time"]),
        dict(school="Illusion", time="Action", range="Self", duration="1 hour", save=None, tag="Invisible",
             text="For the duration, while you are in Dim Light or Darkness, you have the Invisible condition "
                  "against any creature more than 30 feet away from you.", guess=["school", "time"]),
        dict(spell="moonbeam", save="CON Save", tag="Radiant"),
        dict(spell="hypnotic-pattern", save="WIS Save", tag="Charmed"),
        dict(school="Divination", time="Action", range="Self (30-foot blindsight)", duration="10 minutes",
             save=None, tag="Detection",
             text="For the duration, you have Blindsight with a range of 30 feet, and you see illusions for what "
                  "they are: any illusion you can see is plainly an illusion to you and cannot deceive you.",
             guess=["school", "time"]),
        dict(spell="seeming", save="CHA Save", tag="Deception"),
    ],
    "the-hanged-man": [
        dict(school="Divination", time="Action", range="30 feet", duration="Until the encounter ends", save=None,
             tag="Initiative",
             text="Choose a willing creature you can see within range. You and that creature swap initiative "
                  "counts until the encounter ends.", guess=["school", "time", "range"]),
        dict(spell="feather-fall", save=None, tag="Movement"),
        dict(school="Abjuration", time="Action", range="Self (30 feet)", duration="1 minute", save=None,
             tag="Protection",
             text="For the duration, when an ally you can see within 30 feet of you takes damage, you can take a "
                  "Reaction to take that damage instead. The damage you take is reduced by [[1d6]].",
             guess=["school", "time"]),
        dict(school="Enchantment", time="Action", range="60 feet", duration="1 minute", save="WIS Save",
             tag="Restrained",
             text="An unseen rope seizes a creature you can see within range. It must succeed on a Wisdom saving "
                  "throw against your Vibration save DC or have the Restrained condition and hang 5 feet above the "
                  "ground for the duration. It takes no damage. At the end of each of its turns, it repeats the "
                  "save, ending the effect on itself on a success.", guess=["school", "time", "range"]),
        dict(spell="arcane-eye", save=None, tag="Scouting"),
        dict(spell="contact-other-plane", save="INT Save (DC 15)", tag="Psychic"),
    ],
    "the-world": [
        dict(school="Divination", time="Action", range="Self", duration="1 hour", save=None, tag="Advantage",
             text="The next ability check you make before the Vibration ends, using a skill you lack proficiency "
                  "in, has Advantage.", guess=["school", "time", "duration"]),
        dict(spell="comprehend-languages", save=None, tag="Language"),
        dict(school="Transmutation", time="Action", range="Self", duration="1 hour", save=None, tag="Movement",
             text="For the duration, you have a Swim Speed and a Climb Speed equal to your Speed, and you can "
                  "breathe water.", guess=["school", "time"]),
        dict(school="Transmutation", time="Action", range="Self", duration="1 hour", save=None, tag="Flight",
             text="For the duration, you have a Fly Speed of 30 feet.", guess=["school", "time"]),
        dict(spell="conjure-minor-elementals", save=None, tag="Acid, Cold, Fire or Lightning"),
        dict(spell="teleportation-circle", save=None, tag="Teleportation"),
    ],
}


# ---- the three players' powers (texts rewritten, reviewed by Eric) ----
POWERS = {
    "the-moon": dict(
        kind="Passive", trigger="Every time you spend a Destiny Die", frequency="Always", cost="None",
        text="Except on an Arcane Critical Success or an Arcane Critical Failure (a max face or a 1), every "
             "Destiny Die you spend costs 1 Point less.",
        example="Yedrivel adds the d6 to a save and rolls a 4: the die costs 3 Points instead of 4.",
        use="Automatic in the tracker: the discount is applied when you spend a die.", mode="auto"),
    "the-hanged-man": dict(
        kind="Triggered", trigger="When you invoke Chaos on a Natural 1", frequency="Every time", cost="None",
        text="When you refuse a Natural 1 and invoke Chaos, your Points do not drop to 0. Instead you immediately "
             "regain 2 Destiny Points, and you roll only [[1d6]] on the Chaos table of the ability you were using.",
        example="Bruggar refuses a Natural 1 on a Dexterity save: the save succeeds, Bruggar gains 2 Points and "
                "rolls 1d6 on the Dexterity Chaos table.",
        use="Automatic in the tracker: when you refuse a Natural 1, you gain 2 Points and roll 1d6.", mode="auto"),
    "the-world": dict(
        kind="Once per long rest", trigger="After a long rest", frequency="Once per long rest", cost="The die you roll",
        text="After a long rest, you restore 1 Destiny Point to every member of your group except yourself. "
             "Roll one die for the size of the group, then lose as many Points as it shows:",
        table=[["1–4 people", "1d4"], ["5–6 people", "1d6"], ["7–8 people", "1d8"],
               ["9–10 people", "1d10"], ["11–12 people", "1d12"]],
        example="Awki's group has 4 members: each of the other 3 gains 1 Point, Awki rolls 1d4 and loses that many.",
        use="Use: choose the group size, roll the die, lose the Points; the log tells the others to add 1 Point.", mode="world"),
}


P = lambda kind, trigger, frequency, mode, cost="None": dict(kind=kind, trigger=trigger, frequency=frequency, cost=cost, mode=mode)
POWERS.update({
    "the-fool": P("Once per long rest", "When you roll a Destiny die", "Once per long rest", "mark", "The highest of the two dice"),
    "the-magician": P("Once per long rest", "When a willing creature holds a Destiny die", "Once per long rest", "mark"),
    "the-high-priestess": P("Stored roll", "Any time", "Until the end of your next long rest", "log", "The die's usual cost when you use it"),
    "the-empress": P("Passive", "After a long rest, at 2 Points or less", "Every long rest", "auto"),
    "the-emperor": P("Once per long rest", "When you spend a Destiny die", "Once per long rest", "mark", "The die is sacrificed"),
    "the-hierophant": P("Once per short rest", "Reaction, a creature within 30 feet", "Once per short rest", "mark", "No Destiny Points"),
    "the-lovers": P("Once per long rest", "Reaction, a party member within 30 feet", "Once per long rest", "mark", "Paid by another creature (you included)"),
    "the-chariot": P("Once per long rest", "When you roll a Destiny die", "Once per long rest", "mark"),
    "strength": P("Passive", "Every time you roll a Destiny die", "Always", "auto"),
    "the-hermit": P("Once per long rest", "When you roll your lowest available Destiny die", "Once per long rest", "mark"),
    "wheel-of-fortune": P("Once per day", "Your first Destiny roll of the day", "Once per day", "mark"),
    "justice": P("After a long rest", "After a long rest", "Every long rest", "log"),
    "death": P("Passive", "On a Chaos roll of 7 or more", "Always", "auto"),
    "temperance": P("Once per long rest", "Reaction, within 30 feet", "Once per long rest", "mark"),
    "the-devil": P("Once per short rest", "Any time, if you hold a Destiny die", "Once per short rest", "mark", "One Point, paid by the recipient"),
    "the-tower": P("Once per long rest", "Reaction, a successful roll within 30 feet", "Once per long rest", "mark", "All your Destiny Points"),
    "the-star": P("Once per long rest", "When you would roll a Destiny die", "Once per long rest", "mark"),
    "the-sun": P("Once per short rest", "When you roll a Destiny die", "Once per short rest", "mark"),
    "judgement": P("Once per short rest", "When a d20 is rolled", "Once per short rest", "mark", "A Destiny die, no Points"),
})
