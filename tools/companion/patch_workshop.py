"""Adds the companion bridge to docs/soulforge-workshop.html (idempotent).
The bridge is asleep unless the page is opened inside the companion (iframe named "fh-companion")."""
import pathlib
P = pathlib.Path(__file__).resolve().parents[2] / "docs/soulforge-workshop.html"
s = P.read_text()
if "FH-COMPANION BRIDGE" in s:
    raise SystemExit("already patched")
def rep(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:80])
    s = s.replace(old, new)

rep("let store=null;try{store=JSON.parse(localStorage.getItem(LS))}catch(e){}\n",
"""/* FH-COMPANION BRIDGE (1/4): opened from the companion, the workshop works on the companion's character.
   It gets that character from the parent page, sends every change back, and never touches this browser's own workshop save. */
const EMB=window.parent!==window&&window.name==='fh-companion';let BR=null;
let store=null;if(!EMB)try{store=JSON.parse(localStorage.getItem(LS))}catch(e){}
""")
rep("const save=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};",
    "const save=()=>{if(EMB){bridgeOut();return}try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};")
rep("function newRite(){return{v:2,members:[",
    "/* FH-COMPANION BRIDGE (2/4): the companion's character is the attunee, with their own Performance and Charisma save */\n"
    "function newRite(){if(EMB&&BR&&BR.me)return{v:2,members:[rtMem({role:'leader',name:'Participant 1',tool:5,save:3}),rtMem({role:'performer',name:BR.name,att:true,perf:BR.me.perf,tool:BR.me.tool,save:BR.me.save}),rtMem({role:'helper',name:'Participant 3',save:0})],st:{phase:0}};return{v:2,members:[")
rep("st.drain=D;st.ddl=own?0:(at+300)/1000;keys.push('dsum');if(!own)rtRoll(keys,at+300);return true}",
    "st.drain=D;st.ddl=own?0:(at+300)/1000;keys.push('dsum');if(!own)rtRoll(keys,at+300);if(EMB)bridgeDrain(D);return true}")
rep("/* ---------- routing & render ---------- */\n",
"""/* ---------- FH-COMPANION BRIDGE (3/4): what the companion shows of each forged item ---------- */
const brN=t=>{const m=String(t||'').match(/(\\d+)\\s*(?:\\/|per )\\s*(long|short) rest/i);return m?{n:+m[1],per:m[2].toLowerCase()}:null};
function bridgeItem(i){
 const v=shForged(i),X=Math.min(itemPP(v),11),pot=potentOn(v),powers=[];
 v.slots.forEach((s,k)=>{const c=s.c&&inv(s.c),row=c&&catOf(c);if(!row)return;
  const rd=rdFor(row,v.type),p=row.x.power||{};let how='',text=String(row[6]||''),u=null;
  if(rd){how=rd.workshop_lines[0];text=rd.workshop_lines[1];const ut=rd.uses_text||'';if(ut&&text.endsWith(' · '+ut))text=text.slice(0,-ut.length-3);u=brN(ut)}
  if(!u&&p.uses)u={n:p.uses,per:p.track==='short rest'?'short':'long'};
  if(u)u.n+=xcExtra(v,k);
  powers.push({id:'c'+s.c,kind:'catalyst',name:partName(row),cre:row[1],pp:row[4],how:spText(how,X,pot),text:spText(text,X,pot),note:shStrip(catNotes(v,k)),uses:u})});
 const seen={};
 for(const [lv,rn,t] of TIERS){if(X<lv||t.artifact)continue;const a=(v.aw||{})[lv]||{};
  for(const rk of ['ma','mi']){const b=boostOf(v,rk,a[rk]);if(!b)continue;const u=brN(b.uses);
   if(seen[b.name]){if(u&&seen[b.name].uses)seen[b.name].uses.n+=u.n;continue}
   powers.push(seen[b.name]={id:'b'+b.name,kind:'boost',name:b.name,rank:RANK[rk],aw:rn,how:boostLine(b),text:spText(String(b.text||''),X,pot).replace(/\\bthe Soulcore Power \\(SP\\)/g,`the Soulcore Power (${X})`),uses:u})}}
 const missing=TIERS.filter(([lv,,t])=>X>=lv&&!t.artifact&&!tierDone(v,t)).map(([,rn])=>rn);
 return{id:i.id,name:i.name,type:SH_TYPE[i.type]||'',base:i.base||'',path:i.path||'',sp:X,dc:(pot?11:10)+X,atk:X+2,rar:X?TIER[X]:'',dead:isDead(i),worn:wornOf(ch())===i,
  edges:boostSummary(v,X).edges,powers,missing,pending:pendingOf(i).length,sheet:sheetTxt(sheetData(i,'forged'))}}
function bridgeState(){const c=ch(),free=c.inv.filter(e=>!usedIn(e.u)&&(e.k==='g'||e.k==='c'));
 return{items:c.items.filter(i=>i.slots.some(s=>s.bound&&s.bound.c)).map(bridgeItem),
  ready:c.items.map(i=>({name:i.name,n:pendingOf(i).length})).filter(x=>x.n),
  stock:free.map(e=>e.k==='g'?{k:'g',cre:e.cre,pp:e.pp}:{k:'c',name:partName(catOf(e)),cre:catOf(e)[1],pp:ppOf(e)})}}
function bridgeOut(){if(BR)parent.postMessage({fh:'forge',id:BR.id,raw:JSON.parse(JSON.stringify(ch())),view:bridgeState()},'*')}
function bridgeDrain(D){const m=BR&&R().members.find(x=>x.att),d=m&&D[m.id];if(d)parent.postMessage({fh:'drain',id:BR.id,necrotic:d.d,exhaustion:d.f,item:it().name},'*')}

/* ---------- routing & render ---------- */
""")
rep("go(location.hash.slice(1)||'item');\n}\n",
"""/* FH-COMPANION BRIDGE (4/4) */
if(EMB){document.body.classList.add('in-companion');document.querySelectorAll('a[href*="chapters/"]').forEach(a=>{a.target='_blank';a.rel='noopener'});
 addEventListener('message',e=>{const m=e.data;if(e.source!==parent||!m||m.fh!=='open')return;
  const raw=m.raw&&Array.isArray(m.raw.inv)&&Array.isArray(m.raw.items)&&m.raw.items.length?m.raw:null,x=raw?null:{...blankItem(),name:'My Soulcore'};
  BR={id:m.id,name:m.name,me:m.me};store={cur:m.name,chars:{[m.name]:raw||{inv:[],items:[x],curItem:x.id,worn:x.id,fast:'c'}}};
  const mb=ch().items.flatMap(i=>i.rite&&!(i.rite.st&&i.rite.st.phase)?i.rite.members||[]:[]).filter(q=>q.att);
  mb.forEach(q=>{q.name=m.name;q.perf=m.me.perf;q.save=m.me.save;q.tool=m.me.tool});
  save();go(m.view||'item')});
 parent.postMessage({fh:'ready'},'*')}
go(location.hash.slice(1)||'item');
}
""")
rep("</style>\n</head>\n<body class=\"fh-workshop\">",
    "/* FH-COMPANION BRIDGE: inside the companion, no site header and no character switch */\n"
    "body.in-companion .fh-masthead,body.in-companion #forge-context,body.in-companion .invh label,body.in-companion #charSel,body.in-companion #bNew,body.in-companion #bDel,body.in-companion #bExp,body.in-companion #bImp,body.in-companion .invh .note{display:none!important}\n"
    "body.in-companion.fh-workshop{padding-top:0}body.in-companion{--fhsn-top:0px}\n"
    "</style>\n</head>\n<body class=\"fh-workshop\">")
P.write_text(s)
print("patched")
