"use strict";

const assert = require("node:assert/strict");
const core = require("../docs/javascripts/fh-soulforge-core.js");

assert.equal(core.isSoulforging("Tool - Soulforging"),true);
assert.equal(core.isSoulforging("Soulforge Tools"),true);
assert.equal(core.isSoulforging("Smith's Tools"),false);
assert.equal(core.tierName(4),"expert");
assert.equal(core.tierName("half proficiency"),"half");

const record={build:{
  character:{abilityScores:{CHA:10}},
  meta:{level:5},
  nativeSkillTiers:{Soulforging:"proficient"},
  skills:[]
}};
const profile={
  snapshot:{
    level:6,
    abilityScores:{CHA:12},
    tools:[{name:"Soulforging Tools",tier:"proficient"}],
    skillBonuses:[{name:"Soulforge",label:"Arcana boon",value:1}]
  },
  manualOverrides:{
    level:9,
    pb:4,
    abilities:{CHA:16},
    tools:[{name:"Soulforging",tier:"expert"}],
    specialBonuses:{Soulforging:[{label:"Arcana boon",value:2,active:true},{label:"Forge focus",value:1,active:true}]}
  }
};
const score=core.soulforgingScore(record,profile);
assert.deepEqual({level:score.level,cha:score.cha,pb:score.pb,tier:score.tierKey,base:score.baseBonus,special:score.special,bonus:score.bonus},
  {level:9,cha:16,pb:4,tier:"expert",base:11,special:3,bonus:14},
  "the workshop applies sheet corrections and named bonuses after build and DDB data");
assert.equal(score.specialBonuses.filter(x=>x.label==="Arcana boon").length,1,"a manual bonus replaces the synced bonus with the same label");

const deleted=core.soulforgingScore(record,{manualOverrides:{deletedTools:["Soulforge Tools"]}});
assert.equal(deleted.tierKey,"none","deleting Soulforging on the sheet removes its proficiency in the workshop");

const raw={id:"raw-1",name:"Dragon hide",kind:"raw",partType:"structure",stage:"raw",creature:"Dragon",creatureType:"Dragon",cr:"5",pp:3};
const body={id:"body-1",name:"Sword body",kind:"part",partType:"structure",stage:"body",baseItem:"Longsword",creature:"Dragon",creatureType:"Dragon",cr:"5",pp:3};
const soulgem={id:"gem-1",name:"Soulgem — Ruby",kind:"part",partType:"essence",stage:"soulgem",gemName:"Ruby",creature:"Fiend",creatureType:"Fiend",cr:"5",pp:3,valueGp:500};
const catalyst={id:"cat-1",name:"Flame gland",kind:"part",partType:"catalyst",stage:"identified",creature:"Dragon",creatureType:"Dragon",cr:"5",pp:2,power:{name:"Flame tongue",pp:2,uses:1}};
const equipment={id:"eq-1",name:"Rope",kind:"other",subtype:"equipment"};
const legacy={id:"legacy-1",name:"Potion"};
const groups=core.groupInventory([raw,body,equipment,legacy]);
assert.equal(groups.raw.length,1);
assert.equal(groups.part.length,1);
assert.equal(groups.other.length,2,"legacy inventory records remain visible as other equipment");

const workshop=core.serverInventory([raw,body,soulgem,catalyst,equipment]);
assert.equal(workshop.parts.length,3);
assert.equal(workshop.parts.find(x=>x.id==="body-1").crafted,true);
assert.equal(workshop.parts.find(x=>x.id==="cat-1").identified,true);
assert.equal(workshop.soulgems[0].gemName,"Ruby");
assert.equal(workshop.gems.length,0);


/* Ingredient notation (Eric, 2026-12-14): spaces, order and bold are the rule. */
const CAT=[{creature:"Ceratosaurus Alpha",type:"Beast",cr:"3",catalyst_name:"Blue Crystal Horn",slot_hint:"weapon",power:{name:"Vein of the Alpha",pp:2,desc:"A curved horn of translucent blue crystal.",effect:"+1 weapon"}},
  {creature:"Kailabi",type:"Fey",spirit:true,catalyst_name:"Kailabi Horn",power:{name:"x",pp:2,text:"x"}}];
const horn={kind:"part",partType:"catalyst",stage:"identified",name:"Blue Crystal Horn",creature:"Ceratosaurus Alpha",creatureType:"Beast",pp:2,power:{name:"Vein of the Alpha",pp:2,family:"Flat",desc:"A curved horn of translucent blue crystal.",effect:"+1 weapon"}};
assert.equal(core.notationText(horn,CAT),
  "◆  **Catalyst** - Blue Crystal Horn - 2 PP Uncommon\n**Origin** Ceratosaurus Alpha (Beast, CR 3)\n**Stability** 30d\n**Effect** +1 weapon\n*A curved horn of translucent blue crystal.*");
/* Lighter card (Eric, 2026-12-16): one short part name, no power name, no "(1/rest)", CR in Origin. */
assert.equal(core.shortPartName("Ceratosaurus Hook-Claw","Ceratosaurus Hunter"),"Hook-Claw");
assert.equal(core.shortPartName("Roc's Crushing Talon","Roc"),"Crushing Talon");
assert.equal(core.shortPartName("Pelt of the Black Bear","Black Bear"),"Pelt");
assert.equal(core.shortPartName("Sliver of Living Shadow","Shadow"),"Sliver of Living Shadow");
assert.equal(core.shortPartName("Blue Crystal Horn","Ceratosaurus Alpha"),"Blue Crystal Horn");
const HOOK={creature:"Ceratosaurus Hunter",type:"Beast",cr:"3",catalyst_name:"Ceratosaurus Hook-Claw",slot_hint:"weapon",power:{name:"Dead Weight",pp:2,family:"Signature",dice:"1d6",dc:12,uses:1,text:"A forelimb claw curved like a meat hook. 1/short rest, when you hit a creature with a melee attack, it takes an extra 1d6 slashing damage."}};
assert.equal(core.notationText({kind:"part",partType:"catalyst",stage:"identified",name:HOOK.catalyst_name,creature:HOOK.creature,creatureType:"Beast",pp:2,power:HOOK.power},[HOOK]),
  "◆  **Catalyst** - Hook-Claw - 2 PP Uncommon\n**Origin** Ceratosaurus Hunter (Beast, CR 3)\n**Stability** 30d\n**Effect** 1/short rest, when you hit a creature with a melee attack, it takes an extra 1d6 slashing damage.\n*A forelimb claw curved like a meat hook.*");
assert.match(core.notationHtml({kind:"part",partType:"catalyst",stage:"identified",name:HOOK.catalyst_name,creature:HOOK.creature,creatureType:"Beast",pp:2,power:HOOK.power},[HOOK]),/<span class="sf-origin"><b>Origin<\/b> Ceratosaurus Hunter \(Beast, CR 3\)<\/span>/);
/* Short names (Eric, 2026-12-25): a part saved under the former long name finds its card and shows the short name. */
const RENAMED={...HOOK,catalyst_name:"Pinning Hook-Claw",full_name:"Ceratosaurus Hook-Claw"};
for(const name of ["Pinning Hook-Claw","Ceratosaurus Hook-Claw"])
  assert.equal(core.notationText({kind:"part",partType:"catalyst",stage:"identified",name,creature:"Ceratosaurus Hunter",creatureType:"Beast",pp:2,power:HOOK.power},[RENAMED]).split("\n")[0],"◆  **Catalyst** - Pinning Hook-Claw - 2 PP Uncommon");
assert.equal(core.notationText({...horn,stage:"raw",kind:"raw",power:null},CAT).split("\n")[0],"◇  **Catalyst** - Blue Crystal Horn - 2 PP Uncommon");
assert.match(core.notationText({...horn,stage:"raw",kind:"raw",power:null},CAT),/\*\*Effect\*\* unidentified$/);
assert.equal(core.notationText({kind:"raw",partType:"essence",stage:"raw",name:"Mammoth essence",creature:"Mammoth",creatureType:"Beast",pp:3}),
  "◇  **Essence** - 3 PP Uncommon+\n**Origin** Mammoth (Beast)\n**To infuse** minimum gem value 250gp");
assert.equal(core.notationText(soulgem),"◆  **Soulgem** - 3 PP Uncommon+ - 500gp\n**Origin** Fiend (Fiend, CR 5)");
assert.equal(core.notationText({kind:"part",stage:"soulgem",partType:"essence",creature:"Kailabi",creatureType:"Fey",pp:2},CAT),"◆  **Soulgem** - 2 PP Uncommon - 100gp\n**Origin** Kailabi (Fey Spirit)");
/* No Frame since 2026-12-16: a structure part is a plain material, an old crafted body is the object itself, neither has PP. */
assert.equal(core.notationText(raw).split("\n")[0],"◇  **Material** - Dragon hide");
assert.equal(core.notationText(body).split("\n")[0],"◆  **Object** - Longsword");
assert.equal(core.notationText(equipment),"");
assert.equal(core.notationText(workshop.parts.find(x=>x.id==="cat-1")),core.notationText(catalyst),"server records and workshop parts write the same notation");
assert.equal(core.notationText(workshop.soulgems[0]),core.notationText(soulgem));
assert.match(core.notationHtml(horn,CAT),/^<div class="sf-note"><div class="sf-l1"><span class="sf-sym">◆<\/span>&nbsp; <b>Catalyst<\/b> - Blue Crystal Horn/);

/* Riders live apart from the catalysts (Eric, 2026-12-18): SF_DATA.riders, read through an adapter by the inventory. */
const RIDER={creature:"Cat",type:"Beast",cr:"0",part:"Cat's-Whisker Knot",name:"Velvet Paws",skill:"Stealth",context:"in dim light or darkness",
  desc:"A few whiskers knotted in black thread.",effect:"You gain an edge on Stealth checks in dim light or darkness."};
const asCat=core.riderAsCatalyst(RIDER);
assert.equal(asCat.catalyst_name,"Cat's-Whisker Knot");
assert.equal(asCat.power.pp,0);
assert.equal(asCat.power.flat_key,"rider");
assert.equal(asCat.power.text,"A few whiskers knotted in black thread. Rider — you gain an edge on Stealth checks in dim light or darkness.","same text the server stored before the split");
assert.equal(core.withRiders(CAT,[RIDER]).length,3);
assert.equal(core.notationText({kind:"part",partType:"rider",stage:"identified",name:RIDER.part,creature:"Cat",creatureType:"Beast",cr:"0",power:{desc:RIDER.desc,effect:RIDER.effect}}),
  "◆  **Rider** - Cat's-Whisker Knot\n**Origin** Cat (Beast, CR 0)\n**Stability** 30d\n**Effect** You gain an edge on Stealth checks in dim light or darkness.\n*A few whiskers knotted in black thread.*");
assert.equal(core.notationText({kind:"part",partType:"catalyst",stage:"identified",name:RIDER.part,creature:"Cat",creatureType:"Beast",cr:"0",pp:1,power:asCat.power},[asCat]).split("\n")[0],
  "◆  **Rider** - Cat's-Whisker Knot","a rider stored by the server as a 0-PP catalyst reads as a rider");

/* Nymedes bestiary: a folder apart from the SRD, included unless unticked. */
const book=[{creature:"Troll",bestiary:"SRD"},{creature:"Kailabi",bestiary:"Nymedes"},{creature:"Wolf"}];
assert.equal(core.nymedesEnabled(),true,"included by default");
assert.equal(core.catalogue(book).length,3);

console.log("Soulforge core tests passed.");
