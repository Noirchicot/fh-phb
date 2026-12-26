/* ══ COMPANION ═══════════════════════════════════════════════════════════════
   Added to the Destiny tracker by tools/companion/build.py. Rules sources:
   skills and tiers: docs/chapters/skills-and-tools.md · edges: skills-synergies.md
   Exhaustion: fates-hand-mechanic.md · conditions: rules-glossary.md (SRD 5.2)
   Soulcore: soulforge-workshop.html, which sends the forged item over its companion bridge. */
var SKILLS=[["Academics","INT"],["Acrobatics","DEX"],["Animal Handling","WIS"],["Appraise","INT"],["Arcana","INT"],["Athletics","STR"],
  ["Deception","CHA"],["Delve","WIS"],["History","INT"],["Hunting","WIS"],["Insight","WIS"],["Intimidation","CHA"],["Investigation","INT"],
  ["Leadership","CHA"],["Medicine","WIS"],["Might","STR"],["Nature","INT"],["Performance","CHA"],["Persuasion","CHA"],["Religion","INT"],
  ["Sleight of Hand","DEX"],["Stealth","DEX"],["Streetwise","CHA"],["Survival","WIS"],["Tactics","INT"],["Vigilance","WIS"]];
var TOOLS=[["Alchemist's","INT"],["Brewer's","INT"],["Calligrapher's","DEX"],["Carpenter's","STR"],["Card Set","WIS"],["Cartographer's","WIS"],
  ["Cobbler's","DEX"],["Cook's","WIS"],["Dice Set","WIS"],["Disguise Kit","CHA"],["Dragonchess Set","WIS"],["Forgery Kit","DEX"],["Garrot","DEX"],
  ["Glassblower's","INT"],["Herbalism Kit","INT"],["Instrument (Other)","CHA"],["Instrument (Strings)","CHA"],["Instrument (Wind)","CHA"],
  ["Jeweler's","INT"],["Leatherworker's","INT"],["Mason's","INT"],["Mount (Air)","WIS"],["Mount (Land)","WIS"],["Mount (Water)","WIS"],
  ["Navigator's","WIS"],["Painter's","WIS"],["Poisoner's","INT"],["Potter's","WIS"],["Smith's","STR"],["Soulforging","CHA"],["Thieves'","DEX"],
  ["Three-Dragon Ante","WIS"],["Tinker's","INT"],["Vehicles (Air)","INT"],["Vehicles (Land)","DEX"],["Vehicles (Water)","DEX"],["Weaver's","DEX"],["Woodcarver's","DEX"]];
var ABOF={};SKILLS.concat(TOOLS).forEach(function(x){ABOF[x[0]]=x[1];});
var TIER_N=["Untrained","Novice","Adept","Expert"],TIER_COST=[0,1,2,4];
/* dis: Disadvantage on ability checks · warn: shown on the roll, the player decides */
var CONDS=[["Blinded","You can't see: a check that needs sight fails.",{warn:"If this check needs sight, it fails."}],
  ["Charmed","You can't attack the charmer, who has Advantage on social checks with you."],
  ["Deafened","You can't hear: a check that needs hearing fails.",{warn:"If this check needs hearing, it fails."}],
  ["Frightened","Disadvantage on ability checks and attacks while you can see the source of your fear.",{dis:1,warn:"Frightened: Disadvantage only while the source is in sight. Untick it if it is not."}],
  ["Grappled","Speed 0. Disadvantage on attacks against anyone but the grappler."],
  ["Incapacitated","No action, Bonus Action or Reaction. Concentration broken. You can't speak.",{warn:"Incapacitated: you can take no action."}],
  ["Invisible","Advantage on Initiative and on your attacks. Attacks against you have Disadvantage."],
  ["Paralyzed","Incapacitated, Speed 0. You fail Strength and Dexterity saves. Hits from within 5 ft are critical.",{warn:"Paralyzed: you can take no action."}],
  ["Petrified","Turned to stone: Incapacitated, Speed 0, Resistance to all damage. You fail Strength and Dexterity saves.",{warn:"Petrified: you can take no action."}],
  ["Poisoned","Disadvantage on ability checks and attacks.",{dis:1}],
  ["Prone","You crawl, or spend half your Speed to stand. Disadvantage on your attacks."],
  ["Restrained","Speed 0. Disadvantage on your attacks and on Dexterity saves."],
  ["Stunned","Incapacitated. You fail Strength and Dexterity saves.",{warn:"Stunned: you can take no action."}],
  ["Unconscious","Incapacitated and Prone. You fail Strength and Dexterity saves. Hits from within 5 ft are critical.",{warn:"Unconscious: you can take no action."}]];
function abScores(c){return c.ab||(c.ab={STR:10,DEX:10,CON:10,INT:10,WIS:10,CHA:10});}
function mod(c,a){return Math.floor((Number(abScores(c)[a])||10)/2)-5;}
function sg(n){return (n<0?"−":"+")+Math.abs(n);}
function skillInfo(c,name){
  var t=(c.sk||{})[name]||0,p=pb(c.level),prof=t===1?Math.floor(p/2):t===2?p:t===3?2*p:0,m=mod(c,ABOF[name]),x=Number((c.skx||{})[name])||0;
  return {name:name,ability:ABOF[name],tier:t,mod:m,prof:prof,extra:x,bonus:m+prof+x};}
function worn(c){var l=c.core&&c.core.items||[];for(var i=0;i<l.length;i++)if(l[i].worn)return l[i];return l[0]||null;}
/* every edge the Soulcore gives on this skill or tool: awakening choices, then "You gain an edge on X checks." catalysts */
function coreEdges(c,name){var w=worn(c),o=[];if(!w)return o;(w.edges||[]).forEach(function(e){if(e===name)o.push(w.name);});
  w.powers.forEach(function(p){if(p.kind==="catalyst"&&String(p.text).indexOf("gain an edge on "+name+" checks")>=0)o.push(p.name);});return o;}
function coreEdge(c,name){return coreEdges(c,name).length;}
function condList(c){return CONDS.filter(function(x){return (c.cond||{})[x[0]];});}
function condDis(c){return condList(c).some(function(x){return x[2]&&x[2].dis;});}
/* the ladder of edges: +2 · Advantage · Advantage + 2; Disadvantage cancels everything */
function ladder(edges,adv,dis){var s=edges+(adv?2:0);if(dis)return s?{n:"Normal roll",why:"Disadvantage and what helps you cancel out",m:0,plus:0}:{n:"Disadvantage",why:"two d20, keep the lowest",m:-1,plus:0};
  return s>=3?{n:"Advantage + 2",why:"the ceiling",m:1,plus:2}:s===2?{n:"Advantage",why:"two d20, keep the highest",m:1,plus:0}:s===1?{n:"+2",why:"one edge",m:0,plus:2}:{n:"Normal roll",why:"nothing leans it",m:0,plus:0};}

async function rollSkill(name){
  var c=cur(),inf=skillInfo(c,name),ex=c.exhaustion;
  var st={i:false,co:false,s:false,help:false,dis:condDis(c)};
  var ce=coreEdges(c,name);ce.forEach(function(x,i){st["k"+i]=true;});
  function lad(){return ladder((st.i?1:0)+(st.co?1:0)+(st.s?1:0)+ce.filter(function(x,i){return st["k"+i];}).length,st.help,st.dis);}
  var r=await ask(function(s,done){
    s.appendChild(h("h3",{text:name+" "+sg(inf.bonus-ex)}));
    s.appendChild(h("p",{class:"sub",text:inf.ability+" "+sg(inf.mod)+(inf.tier?" · "+TIER_N[inf.tier]+" "+sg(inf.prof):" · Untrained")+(inf.extra?" · bonus "+sg(inf.extra):"")+(ex?" · Exhaustion −"+ex:"")}));
    condList(c).forEach(function(x){if(x[2]&&x[2].warn)s.appendChild(h("div",{class:"verdict bad",text:x[2].warn}));});
    var stage=h("div",{class:"stage"}),sum=h("p",{class:"sum",style:"text-align:center"});
    function chip(k,label,title,bad){return h("button",{class:"chipb"+(bad?" bad":""),title:title,"aria-pressed":String(st[k]),onclick:function(e){st[k]=!st[k];e.currentTarget.setAttribute("aria-pressed",String(st[k]));paint();}},label);}
    function paint(){var L=lad();sum.innerHTML="<b>"+L.n+"</b> · "+L.why;stage.innerHTML="";(L.m?[0,1]:[0]).forEach(function(i){stage.appendChild(die3d(20,{size:L.m?88:110,index:i,material:"ivory"}));});mountDice(stage);}
    s.appendChild(h("p",{class:"sub",style:"margin:8px 0 6px",text:"What leans this roll?"}));
    s.appendChild(h("div",{class:"conds"},
      ce.map(function(x,i){return chip("k"+i,"Edge of "+x,"Your Soulcore gives an edge on "+name);}),
      chip("i","Another skill of yours","Individual synergy: one edge"),chip("co","An ally's other skill","Cooperative synergy: one edge"),
      chip("s","The situation","Situational synergy: one edge"),chip("help","Help, same skill","The Help action: Advantage"),
      chip("dis","Disadvantage"+(condDis(c)?" ("+condList(c).filter(function(x){return x[2]&&x[2].dis;}).map(function(x){return x[0];}).join(", ")+")":""),"",true)));
    s.appendChild(sum);s.appendChild(stage);paint();
    var go=h("button",{class:"btn gold",onclick:function(){var L=lad(),a=rnd(20),b=L.m?rnd(20):null,nat=L.m>0?Math.max(a,b):L.m<0?Math.min(a,b):a;
      s.querySelectorAll("button").forEach(function(x){x.disabled=true;});stage.innerHTML="";
      (L.m?[a,b]:[a]).forEach(function(v,i){stage.appendChild(die3d(20,{size:L.m?88:110,result:v,animate:true,index:i,material:v===20?"crit":v===1?"fumble":"ivory"}));});mountDice(stage);
      later(function(){done({nat:nat,rolls:L.m?[a,b]:[a],L:L});},ROLL_MS+250);}},"Roll the d20");
    var own=h("input",{type:"number",min:"1",max:"20",placeholder:"1–20","aria-label":"The d20 you rolled yourself",style:"width:84px;font:inherit;font-size:16px;color:var(--parch);background:#121a33;border:1px solid var(--gold-lo);border-radius:8px;padding:7px"});
    s.appendChild(h("div",{class:"acts"},h("button",{class:"btn",style:"flex:0 0 auto",onclick:function(){done(null);}},"Cancel"),go));
    s.appendChild(h("div",{class:"row",style:"margin-top:12px;font-size:13.5px;color:var(--muted)"},"Rolled it yourself? The d20 you keep:",own,
      h("button",{class:"btn small",onclick:function(){var v=Math.round(+own.value);if(!(v>=1&&v<=20)){own.style.borderColor="var(--bad)";own.focus();return;}done({nat:v,rolls:[v],L:lad()});}},"Use it")));
  });
  if(!r)return;
  c=cur();
  var die=null,fail=false,win=r.nat===20,base=r.nat+inf.bonus+r.L.plus-ex;
  function total(){return base+(die?die.r:0);}
  function line(){return name+": "+(fail?"failure, whatever the total":win?"Natural 20":total())+" (d20 "+r.nat+(r.rolls.length>1?" of "+r.rolls.join(" and "):"")+", "+sg(inf.bonus)+(r.L.plus?", edge +2":"")+(ex?", Exhaustion −"+ex:"")+(die?", Destiny d"+die.sides+" +"+die.r:"")+")";}
  function face(s){
    s.appendChild(h("h3",{text:name}));
    s.appendChild(h("div",{class:"result"},h("div",{class:"num spin calcnum",text:String(total())}),h("div",{class:"lbl",text:fail?"The test fails.":win?"Counts as a Natural 20.":"Tell your GM"})));
    s.appendChild(h("div",{class:"calc"},h("span",null,"d20 ",h("b",{text:String(r.nat)}),r.rolls.length>1?" ("+r.rolls.join(", ")+")":""),h("span",null,name+" ",h("b",{text:sg(inf.bonus)})),
      r.L.plus?h("span",null,"edge ",h("b",{text:"+2"})):null,ex?h("span",null,"Exhaustion ",h("b",{text:"−"+ex})):null,die?h("span",null,"Destiny d"+die.sides+" ",h("b",{text:"+"+die.r})):null));}
  if(r.nat===20||r.nat===1){
    log(line(),r.nat===20?"awake":"loss");save();render();
    await ask(function(s,done){face(s);
      s.appendChild(h("div",{class:"verdict "+(r.nat===20?"gold":"bad"),html:r.nat===20?(c.points>0?"<b>Natural 20.</b> It costs 1 Destiny Point.":"<b>Natural 20.</b> Free at 0 Points."):"<b>Natural 1.</b> Fate makes you an offer: accept the failure, or invoke Chaos."}));
      s.appendChild(acts(done,[{label:r.nat===20?"Continue":"See the offer",cls:"gold",v:true}]));});
    return r.nat===20?nat20():nat1();
  }
  var pick=await ask(function(s,done){face(s);
    var have=SIDES.map(function(sd,i){return i;}).filter(function(i){return c.dice[i];});
    if(have.length){s.appendChild(h("p",{class:"sub",style:"text-align:center",text:"Add a Destiny Die before the GM gives the verdict? You have "+c.points+" Point"+(c.points===1?"":"s")+"."}));
      var row=h("div",{class:"d3row",style:"justify-content:center;gap:10px"});have.forEach(function(i){row.appendChild(h("button",{class:"d3",title:"Add your d"+SIDES[i],onclick:function(){done(i);}},die3d(SIDES[i],{size:46,index:i}),h("small",{text:"d"+SIDES[i]})));});s.appendChild(row);mountDice(row);}
    s.appendChild(acts(done,[{label:"Done",cls:"gold",v:-1}]));});
  if(pick==null||pick<0){log(line(),"");save();render();return;}
  LAST_DIE=null;await useDie(pick);
  if(!LAST_DIE){log(line(),"");save();render();return;}
  die={sides:SIDES[pick],r:LAST_DIE.r};win=LAST_DIE.crit||LAST_DIE.r===1&&!LAST_DIE.accepted;fail=LAST_DIE.r===1&&LAST_DIE.accepted;
  log(line(),win?"awake":fail?"loss":"");save();render();
  await ask(function(s,done){face(s);s.appendChild(acts(done,[{label:"Done",cls:"gold",v:true}]));});
}
var LAST_DIE=null;

async function editSkills(){
  var c=JSON.parse(JSON.stringify(cur()));c.sk=c.sk||{};c.skx=c.skx||{};abScores(c);
  var ok=await ask(function(s,done){
    s.appendChild(h("h3",{text:"Skills of "+c.name}));
    s.appendChild(h("p",{class:"sub",text:"Your six scores, then a tier for each skill. The last column is for any other bonus."}));
    var note=h("p",{class:"hint"});
    function count(){var a=0,b=0;SKILLS.forEach(function(x){a+=TIER_COST[c.sk[x[0]]||0];});TOOLS.forEach(function(x){b+=TIER_COST[c.sk[x[0]]||0];});note.textContent=a+" points placed in skills, "+b+" in tools. Proficiency bonus "+sg(pb(c.level))+" at level "+c.level+".";}
    s.appendChild(h("div",{class:"form eds"},ABIL.map(function(a){return h("label",null,a[0],h("input",{type:"number",min:"1",max:"30",value:c.ab[a[0]],oninput:function(e){c.ab[a[0]]=Math.max(1,Math.min(30,parseInt(e.target.value,10)||10));}}));})));
    function line(x){var n=x[0],b=h("button",{class:"tier t"+(c.sk[n]||0),onclick:function(){c.sk[n]=((c.sk[n]||0)+1)%4;b.className="tier t"+c.sk[n];b.textContent=TIER_N[c.sk[n]];count();}},TIER_N[c.sk[n]||0]);
      return h("div",{class:"edl"},h("span",null,n+" ",h("small",{style:"color:var(--muted)",text:x[1]})),b,h("input",{type:"number","aria-label":"Other bonus to "+n,value:c.skx[n]||"",placeholder:"0",oninput:function(e){c.skx[n]=parseInt(e.target.value,10)||0;}}));}
    SKILLS.forEach(function(x){s.appendChild(line(x));});
    s.appendChild(h("h3",{class:"vh",text:"Tools"}));TOOLS.forEach(function(x){s.appendChild(line(x));});
    s.appendChild(note);count();
    s.appendChild(h("div",{class:"acts",style:"position:sticky;bottom:-18px;background:#0e1328;padding:10px 0 14px"},h("button",{class:"btn",onclick:function(){done(false);}},"Cancel"),h("button",{class:"btn gold",onclick:function(){done(true);}},"Save")));
  });
  if(!ok)return;snap();var o=cur();o.ab=c.ab;o.sk=c.sk;o.skx=c.skx;save();render();}

function skRow(c,name){var i=skillInfo(c,name),b=i.bonus-c.exhaustion;
  return h("button",{class:"sk"+(c.exhaustion?" low":""),title:"Roll "+name+" · "+TIER_N[i.tier],onclick:function(){rollSkill(name);}},
    h("span",{class:"pip t"+i.tier,text:["","N","A","E"][i.tier]}),h("span",{class:"nm",text:name}),
    coreEdge(c,name)?h("span",{class:"tagx edge",text:coreEdge(c,name)>1?coreEdge(c,name)+" edges":"edge"}):null,h("span",{class:"ab",text:i.ability}),h("span",{class:"bo",text:sg(b)}));}
var condOpen=false;
function viewSkills(c,wide){
  var p=h("div",{class:"panel v"}),half=wide?13:26,dis=condDis(c);
  var head=h("h2",null,h("span",{text:"Skills"}),dis?h("span",{class:"tagx dis",text:"Disadvantage"}):null,h("span",{class:"sp"}),h("button",{class:"btn small",onclick:editSkills},"Edit"));
  var hint=h("p",{class:"hint",style:"margin:0 0 6px",text:"Tap a skill to roll it."+(c.exhaustion?" Exhaustion takes "+c.exhaustion+" off every number.":"")});
  var blank=!c.sk||!Object.keys(c.sk).length;
  var grid=h("div",{class:"skcols"},h("div",null,SKILLS.slice(0,half).map(function(x){return skRow(c,x[0]);})),half<26?h("div",null,SKILLS.slice(half).map(function(x){return skRow(c,x[0]);})):null);
  var skills=h("div",{class:"card",style:wide?"grid-column:span 2":""},head,blank?h("div",{class:"verdict gold"},"Your scores and tiers are not set yet. ",h("button",{class:"btn small",onclick:editSkills},"Set them")):null,hint,grid);
  var own=TOOLS.filter(function(x){return (c.sk||{})[x[0]];});
  var tools=h("div",{class:"card"},h("h2",null,h("span",{text:"Tools"})),own.length?own.map(function(x){return skRow(c,x[0]);}):h("div",{class:"empty",text:"No tool yet. Add yours with Edit."}));
  var on=condList(c);
  var conds=h("div",{class:"card"},h("h2",null,h("span",{text:"Conditions"}),h("span",{class:"sp"}),on.length?h("button",{class:"btn small",onclick:function(){snap();c.cond={};log("Conditions cleared","");save();render();}},"Clear"):null),
    h("div",{class:"conds"},CONDS.map(function(x){var o=!!(c.cond||{})[x[0]];return h("button",{"aria-pressed":String(o),title:x[1],onclick:function(){snap();c.cond=c.cond||{};if(o)delete c.cond[x[0]];else c.cond[x[0]]=1;log((o?"No longer ":"")+x[0],o?"":"loss");save();render();}},x[0]);})),
    on.length?h("ul",{class:"condtx"},on.map(function(x){return h("li",null,h("b",{text:x[0]+". "}),x[1]);})):null);
  var exh=h("div",{class:"card"},h("h2",null,h("span",{text:"Exhaustion"}),h("span",{class:"sp"}),h("small",{text:c.exhaustion?"−"+c.exhaustion+" to every d20 test":"none"})),
    h("div",{class:"exh"},[1,2,3,4,5,6].map(function(n){return h("button",{class:n<=c.exhaustion?"on":"",title:n===6?"Level 6 is death":"Exhaustion "+n+": −"+n+" to every d20 test",onclick:function(){snap();c.exhaustion=c.exhaustion===n?n-1:n;log("Exhaustion set to "+c.exhaustion,"");save();render();}},n===6?"☠":String(n));})),
    h("div",{class:"grid2",style:"margin-top:10px"},h("button",{class:"btn",onclick:shortRest},"Short rest"),h("button",{class:"btn",onclick:longRest},"Long rest")));
  if(wide){p.appendChild(skills);p.appendChild(h("div",{class:"vcol"},exh,conds,tools));}else{p.appendChild(exh);var dt=h("details",{class:"card condm",open:condOpen},h("summary",null,h("h2",null,h("span",{text:"Conditions"}),on.length?h("small",{text:on.map(function(x){return x[0];}).join(", ")}):null)));conds.className="";conds.firstChild.remove();dt.appendChild(conds);dt.addEventListener("toggle",function(){condOpen=dt.open;});p.appendChild(dt);p.appendChild(skills);p.appendChild(tools);}
  return p;}

/* ══ SOULCORE — what the forge has bound, and the uses left ══ */
function usedOf(c,id){return (c.coreUsed||{})[id]||0;}
function restCore(c,kind){if(!c.core||!c.coreUsed)return;(c.core.items||[]).forEach(function(it){it.powers.forEach(function(p){if(p.uses&&(kind==="long"||p.uses.per==="short"))delete c.coreUsed[p.id];});});}
function usePower2(c,it,p){snap();c.coreUsed=c.coreUsed||{};c.coreUsed[p.id]=usedOf(c,p.id)+1;var left=p.uses.n-c.coreUsed[p.id];
  log(it.name+": used "+p.name+", "+left+" left","power");
  if(p.name==="Renewed Vigor"&&c.exhaustion){c.exhaustion--;log("Renewed Vigor: Exhaustion "+c.exhaustion,"gain");}
  save();render();toast(p.name+" · "+left+" left");}
function diceText(t){return String(t).replace(/\b(\d+d\d+)\b/g,"[[$1]]");}
function powerView(c,it,p){var left=p.uses?Math.max(0,p.uses.n-usedOf(c,p.id)):null,dots=[];
  if(p.uses)for(var i=0;i<p.uses.n;i++)(function(i){dots.push(h("button",{class:"dot"+(i<left?" on":""),title:i<left?"Available":"Spent. Tap to give it back",disabled:i<left,onclick:function(){snap();c.coreUsed[p.id]--;log(it.name+": one use of "+p.name+" given back by hand","");save();render();}}));})(i);
  return h("div",{class:"pw"},h("div",{class:"h"},h("b",{text:p.name}),h("small",{text:p.kind==="boost"?p.rank+" boost":p.pp+" PP · "+p.cre})),p.how?h("div",{class:"how",text:p.how}):null,
    runsInto(h("p"),diceText(p.text),it.name),p.note?h("p",{class:"hint",text:p.note}):null,
    p.uses?h("div",{class:"u"},dots,h("span",{text:left+" of "+p.uses.n+" · back on a "+p.uses.per+" rest"}),h("button",{class:"btn small gold",disabled:!left,onclick:function(){usePower2(c,it,p);}},"Use")):null);}
function viewCore(c,wide){
  var p=h("div",{class:"panel v two"}),w=worn(c);
  if(!w){p.appendChild(h("div",{class:"card full",style:"text-align:center;padding:28px 16px"},h("h3",{class:"cz",style:"color:var(--gold);margin:0 0 6px",text:"No Soulcore yet"}),
    h("p",{style:"margin:0 0 14px",text:"The first item you bind at the Soulforge appears here, with its catalysts, its boosts and their uses."}),h("button",{class:"btn gold",onclick:function(){openForge();}},"Open the Soulforge")));return p;}
  var cats=w.powers.filter(function(x){return x.kind==="catalyst";}),boosts=w.powers.filter(function(x){return x.kind==="boost";});
  if(c.coreNew){p.appendChild(h("div",{class:"card full news"},h("div",{class:"row"},h("span",{style:"flex:1",text:c.coreNew}),h("button",{class:"btn small",onclick:function(){delete c.coreNew;save();render();}},"OK"))));}
  var head=h("div",{class:"card core"},h("h3",{text:w.name}),h("p",{class:"ty",text:w.type+(w.base?" ("+w.base+")":"")+(w.rar?", "+w.rar:"")+(w.path?" · "+w.path:"")}),
    h("div",{class:"nums"},h("div",null,h("b",{text:String(w.sp)}),"Soulcore Power"),h("div",null,h("b",{text:String(w.dc)}),"Save DC"),h("div",null,h("b",{text:sg(w.atk)}),"Catalyst attack")),
    w.edges.length?h("p",{class:"sum"},"Edge (+2) on ",h("b",{text:w.edges.join(", ")}),", added for you on the Skills tab."):null,
    w.missing.length?h("div",{class:"verdict",text:"Awakening "+w.missing.join(" and ")+": a boost is still to choose, at the Soulforge."}):null,
    w.dead?h("div",{class:"verdict bad",text:"Destroyed Soulcore: it keeps its powers but can never grow again."}):null,
    h("div",{class:"acts",style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"},h("button",{class:"btn small",onclick:function(){openForge();}},"Open the Soulforge"),
      h("button",{class:"btn small",title:"Magic item text, for a homebrew item or your notes",onclick:async function(){try{await host.navigator.clipboard.writeText(w.sheet);toast("Item text copied");}catch(e){toast("The browser refused the copy");}}},"Copy the item sheet")));
  var cc=h("div",{class:"card"},h("h2",null,h("span",{text:"Catalysts"})),cats.map(function(x){return powerView(c,w,x);}));
  var bc=h("div",{class:"card"},h("h2",null,h("span",{text:"Boosts"})),boosts.length?boosts.map(function(x){return powerView(c,w,x);}):h("div",{class:"empty",text:"The first boost comes at 3 Soulcore Power."}));
  p.appendChild(h("div",{class:"vcol"},head,bc));p.appendChild(cc);
  var others=c.core.items.filter(function(x){return x!==w;});
  if(others.length)p.appendChild(h("div",{class:"card full"},h("h2",null,h("span",{text:"Other forged items"})),h("ul",{class:"stock"},others.map(function(x){return h("li",null,h("span",{text:x.name}),h("small",{text:x.sp+" SP"+(x.dead?" · destroyed Soulcore":"")}));}))));
  return p;}

/* ══ FORGE — the real workshop page, opened on this character ══ */
function workshopSaves(){try{var s=JSON.parse(localStorage.getItem("fh-sf-proto-v2"));return s&&s.chars?s.chars:{};}catch(e){return {};}}
function viewForge(c,wide){
  var p=h("div",{class:"panel v two"}),k=c.core||{},ready=k.ready||[],stock=k.stock||[];
  p.appendChild(h("div",{class:"card"},h("h2",null,h("span",{text:"The Soulforge"})),
    ready.length?h("div",{class:"verdict gold",text:ready.map(function(x){return x.name+": "+x.n+" change"+(x.n>1?"s":"")+" ready to bind.";}).join(" ")}):null,
    h("p",{text:"The workshop opens on "+c.name+", with their gems, catalysts and Soulcore. What the rite binds goes straight to the Soulcore tab, and the Exhaustion of the drain is added here."}),
    h("div",{class:"acts",style:"display:flex;gap:8px;flex-wrap:wrap"},h("button",{class:"btn gold",onclick:function(){openForge("item");}},"Open the workshop"),h("button",{class:"btn",onclick:function(){openForge("catalysts");}},"Browse catalysts"),h("button",{class:"btn",onclick:function(){openForge("creatures");}},"Browse creatures"))));
  var saves=workshopSaves(),names=Object.keys(saves).filter(function(n){return n!=="Bob (example)";});
  p.appendChild(h("div",{class:"card"},h("h2",null,h("span",{text:"In the bag"}),h("span",{class:"sp"}),h("small",{text:"harvested, not set yet"})),
    stock.length?h("ul",{class:"stock"},stock.map(function(x){return h("li",null,h("span",{text:x.k==="g"?"Soulgem of "+x.cre:x.name}),h("small",{text:(x.k==="g"?"":x.cre+" · ")+x.pp+" PP"}));})):h("div",{class:"empty",text:"No loose gem or catalyst."}),
    names.length&&!c.forge?h("div",{style:"margin-top:10px"},h("p",{class:"hint",text:"You already have a character in the workshop on this device:"}),names.map(function(n){return h("button",{class:"btn small",onclick:function(){snap();c.forge=saves[n];save();openForge();}},"Bring in "+n);})):null));
  return p;}
var forgeUI=null;
function openForge(view){var c=cur();if(forgeUI)return;
  var f=h("iframe",{name:"fh-companion",title:"Soulforge Workshop",src:abs("../soulforge-workshop.html")});
  forgeUI={el:h("div",{class:"forgeveil",role:"dialog","aria-label":"Soulforge"},h("header",null,h("button",{class:"btn small",onclick:closeForge},"← Companion"),h("span",{class:"w",html:"Soulforge of <b>"+esc(c.name)+"</b>"})),f),frame:f,view:view,before:JSON.stringify((worn(c)||{}).powers||null),snapped:false};
  host.document.body.appendChild(forgeUI.el);
  if(host!==window)host.addEventListener("message",onForge);}
function closeForge(){if(!forgeUI)return;var c=cur(),w=worn(c),b=forgeUI.before;forgeUI.el.remove();forgeUI=null;
  if(w&&JSON.stringify(w.powers)!==b){var old=JSON.parse(b)||[],has={};old.forEach(function(p){has[p.id]=1;});var nw=w.powers.filter(function(p){return !has[p.id];}).map(function(p){return p.name;});
    c.coreNew=w.name+(nw.length?" gained "+nw.join(", ")+".":" has changed.")+" It now has "+w.sp+" Soulcore Power.";c.view="core";log(c.coreNew,"power");}
  save();render();}
function onForge(e){var m=e.data;if(!forgeUI||e.source!==forgeUI.frame.contentWindow||!m)return;var c=cur();
  if(m.fh==="ready"){forgeUI.frame.contentWindow.postMessage({fh:"open",id:c.id,name:c.name,raw:c.forge||null,view:forgeUI.view||"item",
      me:{perf:skillInfo(c,"Performance").bonus-c.exhaustion,tool:skillInfo(c,"Soulforging").bonus-c.exhaustion,save:mod(c,"CHA")-c.exhaustion}},"*");return;}
  if(m.id!==c.id)return;
  if(!forgeUI.snapped&&(m.fh==="forge"||m.fh==="drain")){snap();forgeUI.snapped=true;}
  if(m.fh==="forge"){c.forge=m.raw;c.core=m.view;save();}
  if(m.fh==="drain"){c.exhaustion=Math.min(6,c.exhaustion+(+m.exhaustion||0));log("Drain of the forge ("+m.item+"): "+(+m.necrotic||0)+" necrotic damage to take off on D&D Beyond, +"+(+m.exhaustion||0)+" Exhaustion ("+c.exhaustion+")","chaos");save();}}
window.addEventListener("message",onForge);

/* ══ CAMPAIGN — DEMO ONLY. The server is played by this browser: nothing leaves it.
   Shows the rules proposed for the real one: one companion per code + name, written only with its personal key. ══ */
var CLOUD="fh-companion-cloud-demo",cloudMem=null;
function cloudAll(){if(cloudMem)return cloudMem;try{cloudMem=JSON.parse(localStorage.getItem(CLOUD))||{};}catch(e){cloudMem={};}return cloudMem;}
function cloudPut(){try{localStorage.setItem(CLOUD,JSON.stringify(cloudMem));}catch(e){}}
function cloudId(l){return l.code+"|"+l.pseudo.toLowerCase();}
function cloudKey(){var w=["OAK","RAVEN","EMBER","TIDE","STONE","WOLF","COMET","THORN"];return w[rnd(8)-1]+"-"+String(rnd(9000)+999)+"-"+w[rnd(8)-1];}
function cloudCopy(c){var o=charOut(c);delete o.cloud;delete o.table;return o;}
var cloudT=null;
function cloudSoon(){var c=cur();if(!c||!c.cloud)return;clearTimeout(cloudT);cloudT=setTimeout(function(){var r=cloudAll()[cloudId(c.cloud)];if(!r||r.key!==c.cloud.key)return;r.char=cloudCopy(c);r.at=Date.now();cloudPut();},900);}
var DEMO_NOTE="Demo: this browser plays the server. Nothing is sent anywhere.";
async function cloudJoin(fresh){
  var link=await ask(function(s,done){s.appendChild(h("h3",{text:fresh?"Open my companion":"Save it online"}));
    s.appendChild(h("p",{class:"sub",text:"The code your GM gave you, and the name you play under. "+DEMO_NOTE}));
    var read=tableForm(s,null);s.appendChild(acts(done,[{label:"Cancel",v:null},{label:"Continue",cls:"gold",fn:function(){var l=read();if(l)done(l);}}]));});
  if(!link)return;
  var id=cloudId(link),rec=cloudAll()[id],c=cur();
  if(!rec){
    if(fresh){await info("Nothing there yet","No companion for <b>"+esc(link.pseudo)+"</b> in campaign <b>"+esc(link.code)+"</b>. Create your character first, then save it online.","");return;}
    link.key=cloudKey();cloudAll()[id]={key:link.key,char:cloudCopy(c),at:Date.now()};cloudPut();snap();c.cloud=link;log("Saved online in campaign "+link.code+" (demo)","");save();render();
    await ask(function(s,done){s.appendChild(h("h3",{text:"Your personal key"}));s.appendChild(h("div",{class:"key",text:link.key}));
      s.appendChild(h("p",{text:"This device remembers it. You need it only to open your companion on another device. Without it, the campaign code alone cannot change your companion."}));
      s.appendChild(acts(done,[{label:"I have noted it",cls:"gold",v:true}]));});return;}
  var ok=await ask(function(s,done){s.appendChild(h("h3",{text:link.pseudo+" already has a companion"}));
    s.appendChild(h("p",{class:"sub",text:"Enter its personal key to open it here. If it is lost, your GM can issue a new one."}));
    var k=h("input",{placeholder:"OAK-1234-RAVEN",autocomplete:"off","aria-label":"Personal key"}),bad=h("div");s.appendChild(h("div",{class:"form"},h("label",null,"Personal key",k)));s.appendChild(bad);
    s.appendChild(acts(done,[{label:"Cancel",v:false},{label:"Open",cls:"gold",fn:function(){if(k.value.trim().toUpperCase()===rec.key)return done(true);bad.innerHTML="";bad.appendChild(h("div",{class:"verdict bad",text:"Wrong key. Nothing was opened or changed."}));k.focus();}}]));});
  if(!ok)return;link.key=rec.key;
  if(c)snap();var nc=adopt(rec.char,store.chars[rec.char.id]?rec.char.id:null);nc.cloud=link;nc.open=true;save();render();toast("Opened "+nc.name+" from campaign "+link.code);}
async function cloudDialog(){
  var c=cur();if(!c)return cloudJoin(true);if(!c.cloud)return cloudJoin(false);
  var r=cloudAll()[cloudId(c.cloud)];
  var v=await ask(function(s,done){s.appendChild(h("h3",{text:"Campaign "+c.cloud.code}));
    s.appendChild(h("p",{class:"sub",text:"Saved online as "+c.cloud.pseudo+(r?", last at "+time(r.at):"")+". Every change is saved by itself. "+DEMO_NOTE}));
    s.appendChild(h("p",{class:"hint",text:"Your personal key"}));s.appendChild(h("div",{class:"key",text:c.cloud.key}));
    s.appendChild(acts(done,[{label:"Stop saving online",cls:"small ember",v:"leave"},{label:"Open another companion",cls:"small",v:"other"},{label:"Close",cls:"gold",v:null}]));});
  if(v==="leave"){snap();delete c.cloud;log("No longer saved online (demo)","");save();render();}
  if(v==="other")return cloudJoin(true);}

function viewTabs(c){var v=c.view||"destiny";
  return h("div",{class:"vtabs",role:"tablist"},[["destiny","Destiny"],["skills","Skills"],["core","Soulcore"],["forge","Forge"]].map(function(x){
    return h("button",{role:"tab","aria-selected":String(v===x[0]),onclick:function(){c.view=x[0];save();render();}},x[1]);}),
    h("button",{class:"cloud",title:c.cloud?"Saved online in campaign "+c.cloud.code+" (demo)":"Save it online with your campaign code (demo)",onclick:cloudDialog},h("span",{class:"net fixed "+(c.cloud?"live":"off")}),c.cloud?c.cloud.code:"Campaign"));}
var VIEWS={skills:viewSkills,core:viewCore,forge:viewForge};
