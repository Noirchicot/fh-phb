(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FHSoulforgeCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TIER_VALUE = {none:0,half:.5,proficient:1,expert:2};

  function numberOr(value, fallback) {
    var number = Number(value);
    return isFinite(number) ? number : fallback;
  }

  function proficiencyBonus(level) {
    return 2 + Math.floor((Math.max(1, numberOr(level, 1)) - 1) / 4);
  }

  function normalizedLabel(value) {
    return String(value || "")
      .normalize("NFKD")
      .replace(/[’‘`]/g, "'")
      .replace(/^\s*tool\s*[-:–—]\s*/i, "")
      .replace(/\s+tools?\s*$/i, "")
      .replace(/[^a-z0-9]+/gi, "")
      .toLowerCase();
  }

  function isSoulforging(value) {
    var label = normalizedLabel(value);
    return label === "soulforging" || label === "soulforge";
  }

  function tierName(value) {
    if (value == null || value === "") return "none";
    if (typeof value === "number" || /^\d+$/.test(String(value))) {
      return ({1:"none",2:"half",3:"proficient",4:"expert"})[Number(value)] || "none";
    }
    var text = String(value).trim().toLowerCase();
    if (text === "½" || text === "half" || text === "half-proficient" || text === "half proficiency") return "half";
    if (text === "prof" || text === "proficiency" || text === "proficient") return "proficient";
    if (text === "expertise" || text === "expert") return "expert";
    return "none";
  }

  function entries(value) {
    if (Array.isArray(value)) return value;
    if (!value || typeof value !== "object") return [];
    return Object.keys(value).map(function (key) {
      var item = value[key];
      return item && typeof item === "object" ? Object.assign({name:key}, item) : {name:key,tier:item};
    });
  }

  function snapshotAbility(snapshot, key) {
    var abilities = snapshot && (snapshot.abilityScores || snapshot.abilities || snapshot.stats);
    if (abilities && !Array.isArray(abilities)) {
      var value = abilities[key];
      if (value == null) value = abilities[key.toLowerCase()];
      if (value && typeof value === "object") value = value.value != null ? value.value : value.score;
      if (isFinite(Number(value))) return Number(value);
    }
    if (Array.isArray(abilities)) {
      var order = ["STR","DEX","CON","INT","WIS","CHA"], index = order.indexOf(key), item = abilities[index];
      if (item && typeof item === "object") item = item.value != null ? item.value : item.score;
      if (isFinite(Number(item))) return Number(item);
    }
    return null;
  }

  function tierFromRecord(record) {
    var build = record && record.build || record || {}, tier = "none";
    Object.keys(build.nativeSkillTiers || {}).forEach(function (name) {
      if (isSoulforging(name)) tier = tierName(build.nativeSkillTiers[name]);
    });
    entries(build.skills).forEach(function (skill) {
      if (isSoulforging(skill && skill.name)) tier = tierName(skill.tier != null ? skill.tier : skill.proficiencyLevel);
    });
    return tier;
  }

  function tierFromSnapshot(snapshot, fallback) {
    var tier = fallback || "none";
    [snapshot && snapshot.skills,snapshot && snapshot.tools,snapshot && snapshot.toolProficiencies,
      snapshot && snapshot.proficiencies && snapshot.proficiencies.tools,snapshot && snapshot.customSkills]
      .forEach(function (source) {
        entries(source).forEach(function (item) {
          if (isSoulforging(item && item.name)) tier = tierName(item.tier != null ? item.tier : item.proficiencyLevel);
        });
      });
    return tier;
  }

  function tierFromOverrides(overrides, fallback) {
    var tier = fallback || "none", deleted = false;
    entries(overrides && overrides.tools).forEach(function (tool) {
      if (isSoulforging(tool && tool.name)) tier = tierName(tool.tier != null ? tool.tier : tool.proficiencyLevel);
    });
    Object.keys(overrides && overrides.toolTiers || {}).forEach(function (name) {
      if (isSoulforging(name)) tier = tierName(overrides.toolTiers[name]);
    });
    (overrides && overrides.deletedTools || []).forEach(function (name) {
      if (isSoulforging(name)) deleted = true;
    });
    return deleted ? "none" : tier;
  }

  function activeSpecialBonuses(snapshot, overrides) {
    var synced = entries(snapshot && snapshot.skillBonuses).filter(function (item) {
      return isSoulforging(item && item.name) && item.active !== false && isFinite(Number(item.value));
    }).map(function (item) {
      return {label:item.label || "DDB bonus",value:Number(item.value),synced:true};
    });
    var manual = [];
    Object.keys(overrides && overrides.specialBonuses || {}).forEach(function (name) {
      if (!isSoulforging(name)) return;
      entries(overrides.specialBonuses[name]).forEach(function (item) {
        if (item && item.active !== false && isFinite(Number(item.value))) manual.push({label:item.label || "Special bonus",value:Number(item.value)});
      });
    });
    synced = synced.filter(function (item) {
      return !manual.some(function (entry) { return entry.label === item.label; });
    });
    return synced.concat(manual);
  }

  function soulforgingScore(record, profile) {
    var build = record && record.build || record || {};
    profile = profile && profile.profile || profile || {};
    var storedSnapshot = profile.snapshot || null;
    var snapshot = storedSnapshot && storedSnapshot.data && typeof storedSnapshot.data === "object" ? storedSnapshot.data : storedSnapshot;
    var overrides = profile.manualOverrides || {};
    var level = Math.max(1, numberOr(overrides.level, numberOr(snapshot && snapshot.level, numberOr(build.meta && build.meta.level, 1))));
    var baseAbilities = build.character && build.character.abilityScores || {};
    var importedCha = snapshotAbility(snapshot, "CHA");
    var cha = numberOr(overrides.abilities && overrides.abilities.CHA, importedCha == null ? numberOr(baseAbilities.CHA, 10) : importedCha);
    var pb = Math.max(0, numberOr(overrides.pb, proficiencyBonus(level)));
    var tier = tierFromOverrides(overrides, tierFromSnapshot(snapshot, tierFromRecord(record)));
    var proficiency = tier === "half" ? Math.floor(pb / 2) : pb * (TIER_VALUE[tier] || 0);
    var specials = activeSpecialBonuses(snapshot, overrides);
    var special = specials.reduce(function (sum, item) { return sum + item.value; }, 0);
    var abilityModifier = Math.floor((cha - 10) / 2);
    return {
      bonus:abilityModifier + proficiency + special,
      baseBonus:abilityModifier + proficiency,
      special:special,
      specialBonuses:specials,
      cha:cha,
      mod:abilityModifier,
      pb:pb,
      tier:tier === "half" ? "½ proficiency" : tier === "proficient" ? "proficient" : tier === "expert" ? "expertise" : "untrained",
      tierKey:tier,
      level:level
    };
  }

  function emptyWorkshopInventory() {
    return {parts:[],gems:[],soulgems:[],items:[]};
  }

  function serverInventory(items) {
    var inventory = emptyWorkshopInventory();
    (Array.isArray(items) ? items : []).forEach(function (item) {
      if (!item || !item.id) return;
      if (item.kind === "raw" || item.kind === "part") {
        if (item.stage === "soulgem") {
          inventory.soulgems.push({id:item.id,server:item,gemName:item.gemName || item.name,value:item.valueGp || 0,creature:item.creature,ctype:item.creatureType,cr:item.cr,pp:item.pp,upgraded:!!item.upgraded,owner:item.owner});
        } else {
          var role = ({structure:"Structure",essence:"Essence",catalyst:"Catalyst"})[item.partType] || item.partType;
          inventory.parts.push({id:item.id,server:item,name:item.name,creature:item.creature,ctype:item.creatureType,cr:item.cr,role:role,pp:item.pp,ppCap:item.ppCap,crafted:item.stage === "body",baseItem:item.baseItem,identified:item.stage === "identified",power:item.power || null,owner:item.owner});
        }
        return;
      }
      if (item.kind === "other" && item.subtype === "gem") {
        inventory.gems.push({id:item.id,server:item,name:item.name,value:item.valueGp || 0,qty:item.qty || 1,owner:item.owner});
        return;
      }
      if (item.kind === "other" && item.subtype === "soulforged" && item.soulforge) {
        inventory.items.push(Object.assign({id:item.id,name:item.name,owner:item.owner,server:item}, JSON.parse(JSON.stringify(item.soulforge))));
      }
    });
    return inventory;
  }


  /* ---- Ingredient notation (Eric, 2026-12-14) -------------------------------
     One way to write a Soulforge ingredient everywhere (site, loot pages,
     AboveVTT, D&D Beyond). Rule: chapter "Soulforge Crafting", § Ingredient
     notation. ◆ = ready for Soulforging (identified catalyst, Soulgem),
     ◇ = raw (Essence, unidentified catalyst). Since 2026-12-16 there is no
     Frame: a "structure" part is a plain material with no PP, and an old
     crafted body is shown as the object it is. No Soulforging DC on a card:
     the DC is 12 + the item's total PP, so it depends on the item.
       ◆  **Catalyst** - Blue Crystal Horn - 2 PP Uncommon
       **Origin** Ceratosaurus Alpha (Beast, CR 3)
       **Target** weapon · **Stability** 30d
       **Effect** +1 weapon
       *description*
     Lighter card (Eric, 2026-12-16): one name only, the part's, shortened
     (two or three words, no creature name: "Pinning Hook-Claw"); the power's
     own name and the "(1/rest)" tag are gone (the effect text already says
     "3/long rest"); the creature's CR sits in Origin, which gets a line of its own. */
  var READY = "◆", RAW = "◇";
  var PP_TIER = [null,"Common","Uncommon","Uncommon+","Rare","Rare+","Very Rare","Very Rare+","Legendary","Legendary+","Epic","Epic+"];
  var GEM_MIN = [null,50,100,250,500,750,1000,2500,5000,10000,25000,50000];

  function ppTier(pp) { return PP_TIER[Math.max(1, Math.min(11, Math.round(numberOr(pp, 1))))]; }
  function gemMinimum(pp) { return GEM_MIN[Math.max(1, Math.min(11, Math.round(numberOr(pp, 1))))]; }
  /* Forge DC = 12 + the item's total PP (Eric, 2026-12-16): pass the total. */
  function forgeDc(totalPP) { return 12 + Math.max(1, Math.round(numberOr(totalPP, 1))); }

  /* power.desc / power.effect win; otherwise the first sentence of the text
     describes the object and the rest is the effect (same split as the vault's
     soulforge_harvest.py). */
  function splitPowerText(power) {
    power = power || {};
    var text = String(power.text || "").trim();
    var m = /^([\s\S]+?[.!?])\s+(?=[A-Z0-9])([\s\S]*)$/.exec(text);
    var desc = m ? m[1] : text, effect = m ? m[2] : "";
    return {desc: power.desc != null ? power.desc : desc, effect: power.effect != null ? power.effect : (effect || power.name || "")};
  }

  /* The part's name without the creature's: leading words that belong to the
     creature's name ("Ceratosaurus Hook-Claw", "Roc's Crushing Talon") and a
     trailing "of the <creature>" ("Pelt of the Black Bear") go. Display only:
     the data keeps the full name, which is the catalogue key. */
  function shortPartName(name, creature) {
    name = String(name || "");
    var norm = function (t) { return t.toLowerCase().replace(/['\u2019]s$/, "").replace(/[,()]/g, ""); };
    var cw = {};
    String(creature || "").split(/[\s()]+/).forEach(function (t) { if (t) cw[norm(t)] = 1; });
    var w = name.split(" ");
    while (w.length > 1 && cw[norm(w[0])]) w = w.slice(1);
    var m = /^(.+?) of (?:the )?(.+)$/.exec(w.join(" "));
    if (m && m[2].split(" ").every(function (t) { return cw[norm(t)]; })) w = m[1].split(" ");
    return w.join(" ") || name;
  }

  /* Riders (CR 0–½) are no longer catalysts (Eric, 2026-12-18): SF_DATA.riders
     holds them apart, as {creature, type, cr, part, name, skill, context, desc,
     effect}. The party inventory server still stores a harvested rider as a
     0-PP catalyst part, so the inventory and the forge tool read riders through
     this adapter, in the shape the server already knows. */
  function riderAsCatalyst(r) {
    var effect = String(r.effect || "");
    return {creature: r.creature, type: r.type, cr: r.cr, tier: "Rider", pp_cap: 0, catalyst_name: r.part,
      bonus_role: null, bestiary: r.bestiary, rider: true,
      power: {name: r.name, pp: 0, family: "Flat", flat_key: "rider", skill: r.skill, context: r.context,
        desc: r.desc || "", effect: effect,
        text: ((r.desc ? r.desc + " " : "") + "Rider — " + effect.charAt(0).toLowerCase() + effect.slice(1)).trim()}};
  }
  function withRiders(catalysts, riders) {
    return (Array.isArray(catalysts) ? catalysts : []).concat((Array.isArray(riders) ? riders : []).map(riderAsCatalyst));
  }

  /* Short names (Eric, 2026-12-25): catalyst_name is the short name, full_name
     the former long one. A part saved under the long name still finds its card. */
  function catalogueEntry(catalogue, creature, partName) {
    var list = Array.isArray(catalogue) ? catalogue : [];
    var keys = ["catalyst_name", "full_name"];
    for (var k = 0; partName && k < keys.length; k++) for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c[keys[k]] === partName && (!creature || c.creature === creature)) return c;
    }
    return null;
  }
  function creatureEntry(catalogue, creature) {
    var list = Array.isArray(catalogue) ? catalogue : [];
    for (var i = 0; i < list.length; i++) if (creature && list[i].creature === creature) return list[i];
    return null;
  }
  function isSpirit(catalogue, creature, item) {
    if (item && item.spirit) return true;
    var list = Array.isArray(catalogue) ? catalogue : [];
    for (var i = 0; i < list.length; i++) if (list[i].creature === creature && list[i].spirit) return true;
    return false;
  }

  /* item: a server inventory record (kind/partType/stage/creatureType) or a
     workshop part (role/ctype/crafted/identified) or a workshop soulgem
     (gemName/ctype). Returns the notation pieces, or null for a non-ingredient. */
  function ingredientNotation(item, catalogue) {
    if (!item) return null;
    var part = String(item.partType || item.role || "").toLowerCase();
    var stage = item.stage || "";
    if (stage === "soulgem" || item.gemName) part = "soulgem";
    else if (part === "structure" && (stage === "body" || item.crafted)) part = "frame";
    if (["structure","frame","essence","soulgem","catalyst","rider"].indexOf(part) < 0) return null;
    var creature = item.creature || "Unknown creature";
    var ctype = item.creatureType || item.ctype || "";
    var entryCr = catalogueEntry(catalogue, item.creature, item.name) || creatureEntry(catalogue, item.creature);
    var cr = item.cr != null && item.cr !== "" ? item.cr : entryCr && entryCr.cr != null ? entryCr.cr : "";
    var inParen = [ctype ? ctype + (isSpirit(catalogue, creature, item) ? " Spirit" : "") : "", cr !== "" ? "CR " + cr : ""].filter(Boolean).join(", ");
    var origin = creature + (inParen ? " (" + inParen + ")" : "");
    var defaultName = function (n) { return !n || n === creature + " " + part || /^Soulgem/.test(n) ? "" : n; };
    var pp = numberOr(item.pp, 1);
    var n = {sym: RAW, kind: "", name: "", pp: pp, tier: ppTier(pp), value: "", fields: [["Origin", origin]], extra: [], effect: null, desc: ""};
    if (part === "structure") { n.kind = "Material"; n.name = defaultName(item.name) || "Bone, pelt or horn"; n.noPP = true; }
    if (part === "frame") { n.sym = READY; n.kind = "Object"; n.name = item.baseItem || defaultName(item.name) || "Body"; n.noPP = true; }
    if (part === "essence") { n.kind = "Essence"; n.extra.push(["To infuse", "minimum gem value " + gemMinimum(pp) + "gp"]); }
    if (part === "soulgem") { n.sym = READY; n.kind = "Soulgem"; n.value = (numberOr(item.valueGp != null ? item.valueGp : item.value, 0) || gemMinimum(pp)) + "gp"; }
    if (part === "rider") {
      /* a rider from SF_DATA.riders: no PP, no gem, an edge in a narrow context */
      var rid = stage === "identified" || !!item.identified;
      n.kind = "Rider"; n.name = shortPartName(defaultName(item.name), creature); n.noPP = true;
      n.fields.push(["Stability", "30d"]);
      if (rid) { n.sym = READY; var rs = splitPowerText(item.power || {}); n.effect = rs.effect; n.desc = rs.desc; }
      else n.effect = "unidentified";
    }
    if (part === "catalyst") {
      var identified = stage === "identified" || !!item.identified;
      var power = item.power || null;
      var cpp = identified && power && power.pp != null ? numberOr(power.pp, pp) : pp;
      var entry = catalogueEntry(catalogue, item.creature, item.name);
      var rider = identified && power && (power.flat_key === "rider" || cpp === 0);
      n.kind = rider ? "Rider" : "Catalyst"; n.name = entry && entry.full_name ? entry.catalyst_name : shortPartName(defaultName(item.name), creature); n.pp = cpp; n.tier = ppTier(cpp); n.rider = rider; n.noPP = rider;
      /* no "Target" (weapon/armor/wondrous): the item's type decides what it carries (Eric, 2026-12-18) */
      n.fields.push(["Stability", "30d"]);
      if (identified) {
        n.sym = READY;
        var split = splitPowerText(power || (entry && entry.power));
        n.effect = split.effect;
        n.desc = split.desc;
      } else {
        n.effect = "unidentified";
      }
    }
    return n;
  }

  function notationLines(n, esc) {
    esc = esc || function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
    var l1 = '<span class="sf-sym">' + n.sym + '</span>&nbsp; <b>' + n.kind + '</b>' + (n.name ? " - " + esc(n.name) : "") +
      (n.noPP ? "" : " - " + (n.rider ? "Rider" : n.pp + " PP " + esc(n.tier))) + (n.value ? " - " + esc(n.value) : "");
    var fh = function (f) { return "<b>" + esc(f[0]) + "</b> " + esc(f[1]); };
    var lines = [l1, '<span class="sf-origin">' + fh(n.fields[0]) + "</span>"];
    if (n.fields.length > 1) lines.push('<span class="sf-fields">' + n.fields.slice(1).map(fh).join(" · ") + "</span>");
    n.extra.forEach(function (f) { lines.push("<b>" + esc(f[0]) + "</b> " + esc(f[1])); });
    if (n.effect != null) lines.push("<b>Effect</b> " + esc(n.effect));
    if (n.desc) lines.push("<i>" + esc(n.desc) + "</i>");
    return lines;
  }
  function notationHtml(item, catalogue, esc) {
    var n = ingredientNotation(item, catalogue);
    if (!n) return "";
    return '<div class="sf-note">' + notationLines(n, esc).map(function (l, i) { return '<div class="sf-l' + (i + 1) + (/^<b>Effect<\/b>/.test(l) ? " sf-effect" : "") + '">' + l + "</div>"; }).join("") + "</div>";
  }
  function notationText(item, catalogue) {
    var n = ingredientNotation(item, catalogue);
    if (!n) return "";
    var ft = function (f) { return "**" + f[0] + "** " + f[1]; };
    var L = [n.sym + "  **" + n.kind + "**" + (n.name ? " - " + n.name : "") + (n.noPP ? "" : " - " + (n.rider ? "Rider" : n.pp + " PP " + n.tier)) + (n.value ? " - " + n.value : ""),
      ft(n.fields[0])];
    if (n.fields.length > 1) L.push(n.fields.slice(1).map(ft).join(" · "));
    n.extra.forEach(function (f) { L.push("**" + f[0] + "** " + f[1]); });
    if (n.effect != null) L.push("**Effect** " + n.effect);
    if (n.desc) L.push("*" + n.desc + "*");
    return L.join("\n");
  }


  /* Nymedes bestiary switch (Eric, 2026-12-14): the campaign's own creatures
     sit in a folder apart from the SRD; one tick, shared by every Soulforge
     page, brings them in or leaves them out. Included unless unticked. */
  var NYM_KEY = "fh-sf-nymedes";
  function nymedesEnabled() {
    try { return typeof window === "undefined" || window.localStorage.getItem(NYM_KEY) !== "0"; } catch (e) { return true; }
  }
  function setNymedesEnabled(on) {
    try { if (typeof window !== "undefined") window.localStorage.setItem(NYM_KEY, on ? "1" : "0"); } catch (e) {}
  }
  function catalogue(list) {
    var on = nymedesEnabled();
    return (Array.isArray(list) ? list : []).filter(function (c) { return on || (c && c.bestiary) !== "Nymedes"; });
  }

  function groupInventory(items) {
    var groups = {raw:[],part:[],other:[]};
    (Array.isArray(items) ? items : []).forEach(function (item) {
      if (!item) return;
      var kind = item.kind === "raw" || item.kind === "part" ? item.kind : "other";
      groups[kind].push(item);
    });
    return groups;
  }

  return {
    catalogue:catalogue,
    forgeDc:forgeDc,
    gemMinimum:gemMinimum,
    groupInventory:groupInventory,
    ingredientNotation:ingredientNotation,
    notationHtml:notationHtml,
    notationText:notationText,
    nymedesEnabled:nymedesEnabled,
    ppTier:ppTier,
    setNymedesEnabled:setNymedesEnabled,
    shortPartName:shortPartName,
    riderAsCatalyst:riderAsCatalyst,
    withRiders:withRiders,
    splitPowerText:splitPowerText,
    isSoulforging:isSoulforging,
    normalizedLabel:normalizedLabel,
    proficiencyBonus:proficiencyBonus,
    serverInventory:serverInventory,
    soulforgingScore:soulforgingScore,
    tierName:tierName
  };
});
