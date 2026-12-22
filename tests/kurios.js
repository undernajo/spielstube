// node tests/kurios.js – Fragenpool, Spielablauf und formale Antwortmuster
const assert = require("node:assert/strict");
require("../data/kurios-data.js");
require("../js/kurios.js");
const Q = S10Kurios, all = SCHLAU10_KURIOS, active = all.filter(q => !q.overlap);
const players = () => ["a","b"].map(id=>({id,connected:true}));
const state = () => ({players:players()});
assert.equal(new Set(all.map(q=>q.tag)).size,all.length);
assert.ok(active.length >= 320);
assert.ok(all.length-active.length >= 22);
for (const [i,q] of all.entries()){
  assert.ok(q.ico && q.tag && q.th && q.e);
  assert.equal(q.s.length,3,q.tag);
  assert.equal(new Set(q.s).size,3,q.tag);
  assert.ok(q.s.every(s=>typeof s==="string"&&s.trim()),q.tag);
  assert.equal(Q.key(i),q.tag); // keine alten Index- oder Stichwortschlüssel verschieben
}
const labels = new Map();
const keys = active.map(q=>q.tag);
function current(q,order){
  const s=state(); assert.ok(Q.start(s,{size:9,avoid:keys.filter(k=>k!==q.tag)}));
  const k=s.kurios.board.findIndex(c=>Q.key(c.i)===q.tag);assert.ok(k>=0,q.tag);
  assert.ok(s.kurios.board.every(c=>!all[c.i].overlap));
  assert.equal(new Set(s.kurios.board.map(c=>c.i)).size,s.kurios.board.length);
  assert.deepEqual(s.kurios.board[k].order.slice().sort(),[0,1,2]);
  s.kurios.board[k].order=order.slice();
  const chooser=Q.publicState(s).chooser,other=chooser==="a"?"b":"a";
  const v=Q.publicState(s);assert.ok(v.board.every(c=>!("s" in c)&&!("right" in c)&&!("e" in c)));
  assert.ok(Q.apply(s,chooser,{type:"kuPick",k,move:v.move},false));
  const question=Q.publicState(s);
  assert.deepEqual(question.board,v.board);
  assert.equal(question.cur.tag,v.board[k].tag);
  assert.equal(question.cur.ico,v.board[k].ico);
  assert.notEqual(question.cur.tag,"Wissen");
  const category=[question.cur.tag,question.cur.ico];
  if (!labels.has(q.th)) labels.set(q.th,category);
  assert.deepEqual(category,labels.get(q.th));
  if (q.tag==="Rote Laterne") assert.deepEqual(category,["Sport","🏅"]);
  assert.equal(question.cur.right,null);
  assert.equal(question.cur.e,null);
  assert.deepEqual(question.cur.s,order.map(i=>q.s[i]));
  assert.equal(Q.apply(s,other,{type:"kuAnswer",c:0,move:question.move},false),false);
  return {s,chooser,other};
}
const permutations=[[0,1,2],[0,2,1],[1,0,2],[2,0,1],[1,2,0],[2,1,0]];
for(const q of active) for(const order of permutations){
  const {s,chooser,other}=current(q,order), right=order.indexOf(0);
  assert.ok(Q.apply(s,chooser,{type:"kuAnswer",c:right,move:s.kurios.move},false),q.tag);
  const reveal=Q.publicState(s);
  for (const item of [reveal.cur, reveal.board[reveal.cur.k]]) {
    assert.equal(item.tag,q.tag);
    assert.equal(item.ico,q.ico);
  }
  assert.equal(reveal.cur.right,right);
  assert.equal(reveal.cur.e,q.e);
  assert.equal(reveal.score[chooser],1);
  assert.equal(Q.apply(s,other,{type:"kuNext",move:reveal.move},false),false);
  assert.ok(Q.apply(s,chooser,{type:"kuNext",move:reveal.move},false));
  // Eine falsche Antwort darf keinen Punkt geben, auch bei permutierter Reihenfolge.
  const wrong=current(q,order);
  assert.ok(Q.apply(wrong.s,wrong.chooser,{type:"kuAnswer",c:(right+1)%3,move:wrong.s.kurios.move},false));
  assert.equal(Q.publicState(wrong.s).score[wrong.chooser],0);
  assert.ok(Q.apply(wrong.s,wrong.other,{type:"kuNext",move:wrong.s.kurios.move},true)); // Host darf weiter
}
// Alter gespeicherter Spielstand: archivierte Indizes bleiben auflösbar.
const legacy=state(); assert.ok(Q.start(legacy,{size:9}));
const archived=all.findIndex(q=>q.overlap);
legacy.kurios.board[0]={i:archived,order:[2,1,0],done:null};
let pid=Q.publicState(legacy).chooser;
assert.ok(Q.apply(legacy,pid,{type:"kuPick",k:0,move:legacy.kurios.move},false));
assert.equal(Q.publicState(legacy).cur.tag,Q.publicState(legacy).board[0].tag);
assert.ok(Q.apply(legacy,pid,{type:"kuAnswer",c:2,move:legacy.kurios.move},false));
assert.equal(Q.publicState(legacy).score[pid],1);
// Positionszufall ist weiterhin unabhängig je Feld. Alle sechs Permutationen sind möglich.
const layouts=new Set(), positions=[0,0,0];
let seed=123456789, originalRandom=Math.random;
try{
  Math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<250;i++){
    const s=state();assert.ok(Q.start(s,{size:16,per:3}));
    assert.equal(s.kurios.turns,6);
    for(const c of s.kurios.board){
      layouts.add(c.order.join(""));
      positions[c.order.indexOf(0)]++;
    }
  }
} finally {Math.random=originalRandom}
assert.equal(layouts.size,6);
for(const c of positions) assert.ok(c>400&&c<600,JSON.stringify(positions));
// Heuristische Schutzprüfung gegen formale Lösungshinweise (keine Wahrheitsprüfung).
const marker=/\b(?:immer|nie|niemals|alle|ausschließlich|nur|kein(?:e[nrms]?)?|genau|vollständig|überhaupt)\b/i;
const marked=[0,1,2].map(i=>active.filter(q=>marker.test(q.s[i])).length);
const lengths=[0,1,2].map(i=>active.reduce((a,q)=>a+q.s[i].length,0)/active.length);
assert.ok(Math.max(...lengths)-Math.min(...lengths)<4,JSON.stringify(lengths));
assert.ok(Math.max(...marked)-Math.min(...marked)<=12,JSON.stringify(marked));
const distinctLongest=active.filter(q=>q.s[0].length>Math.max(q.s[1].length,q.s[2].length)).length;
const distinctShortest=active.filter(q=>q.s[0].length<Math.min(q.s[1].length,q.s[2].length)).length;
assert.ok(Math.abs(distinctLongest-distinctShortest)<=25);
const rank=[0,0,0];
for(const q of active){
  const vals=q.s.map(s=>{
    const m=s.match(/\d+(?:\.\d{3})*(?:,\d+)?/g);
    return m?.length===1?Number(m[0].replace(/\./g,"").replace(",",".")):null;
  });
  if(vals.every(v=>v!==null)&&new Set(vals).size===3){
    rank[vals.slice().sort((a,b)=>a-b).indexOf(vals[0])]++;
  }
}
const count=rank.reduce((a,b)=>a+b,0);
assert.ok(count>=15);
for(const r of rank) assert.ok(r/count>=0.2 && r/count<=0.45,JSON.stringify(rank));
console.log("✓ "+active.length+" aktive Karten × 6 Reihenfolgen, richtige/falsche Antworten, Gastgeber, alte Indizes");
console.log("Antwortpositionen in simulierten Tafeln:",positions,"; numerische Rang-Heuristik:",rank,"; mittlere Textlängen:",lengths.map(x=>x.toFixed(1)),"; Signalwörter:",marked);
