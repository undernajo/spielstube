// Kontrolle: ausgeschlossene Fragen nicht ziehen, aber alte Schlüssel bleiben gültig.
const assert = require("node:assert/strict");
global.window = global;
require("../data/fragewand-data.js");
require("../data/quiz-data.js");
require("../js/logic.js");
require("../js/fragewand.js");
require("../js/quiz.js");
const players = ["a","b"].map(id => ({ id, connected: true }));
let retired = 0;
for (const c of SCHLAU10_WAND) for (const pt of S10Wand.PTS) {
  const rows = c.q[pt], active = rows.map((q,i) => q.overlap ? null : i).filter(i => i !== null);
  retired += rows.length - active.length;
  assert.ok(active.length >= 4, c.key + "/" + pt);
  const avoid = active.map(i => S10Wand.keyOf(c.key, S10Wand.PTS.indexOf(pt), i));
  const s = { players };
  assert.ok(S10Wand.start(s, { cats: [c.key], n: 1, avoid }, 0));
  assert.ok(active.includes(s.wand.board[0][S10Wand.PTS.indexOf(pt)].i));
}
assert.ok(retired > 0);
const activeRows = SCHLAU10_WAND.flatMap(c => Object.values(c.q).flat().filter(q => !q.overlap));
assert.ok(activeRows.length >= 530, "Fragewand: mindestens 530 aktive Fragen");
const expectedCounts = {"suedtirol":[7,8,9,9],"essen":[7,8,9,9],"berge":[6,8,9,9],"laender":[6,7,9,9],"geschichte":[6,7,9,9],"natur":[7,7,9,9],"wissenschaft":[7,7,9,9],"sprache":[7,6,9,9],"sport":[7,8,9,9],"film":[7,7,8,9],"musik":[7,7,7,9],"wirtschaft":[7,6,7,9],"koerper":[6,7,7,9],"kunst":[6,7,9,9],"kindheit":[8,6,9,9],"marken":[7,6,7,9],"emoji":[6,8,8,9]};
for (const c of SCHLAU10_WAND) if (expectedCounts[c.key]) for (const [r,pt] of S10Wand.PTS.entries()) assert.ok(c.q[pt].filter(q => !q.overlap).length >= expectedCounts[c.key][r],c.key + "/" + pt);
assert.equal(new Set(activeRows.map(q => q.t)).size, activeRows.length);
// Alle aktiven Fragen sind offene Eingabefragen, auch für 10 Punkte.
assert.ok(activeRows.every(q => !q.c), "Keine aktive Frage darf Auswahlantworten enthalten");
for (const c of SCHLAU10_WAND) for (const [r,pt] of S10Wand.PTS.entries()) {
  const rows = c.q[pt];
  for (const [i,q] of rows.entries()) {
    if (q.overlap) continue;
    const avoid = rows.flatMap((other,j) => other.overlap || i === j ? [] : [S10Wand.keyOf(c.key,r,j)]);
    const s = { players: ["a","b"].map(id => ({ id, connected:true })) };
    assert.ok(S10Wand.start(s,{cats:[c.key],n:1,avoid},0));
    assert.equal(s.wand.board[0][r].i,i);
    const pid = S10Wand.publicState(s).chooser;
    assert.ok(S10Wand.apply(s,pid,{type:"fwPick",k:0,r},false,0));
    const view = S10Wand.publicState(s);
    assert.equal(view.cur.c,null,q.t);
    assert.equal(view.cur.a,null,q.t);
    assert.ok(S10Wand.apply(s,pid,{type:"fwAnswer",text:q.a},false,0),q.t);
    assert.equal(s.wand.score[pid],pt,q.t);
    assert.equal(s.wand.last.ok,true,q.t);
  }
}
// Ein alter Spielstand mit Multiple Choice bleibt spielbar; der Index wird nicht verschoben.
const oldCat = SCHLAU10_WAND.find(c => c.q[10].some(q => q.overlap && q.c));
const oldIndex = oldCat.q[10].findIndex(q => q.overlap && q.c);
const legacy = { players: ["a","b"].map(id => ({ id, connected:true })) };
assert.ok(S10Wand.start(legacy,{cats:[oldCat.key],n:1},0));
legacy.wand.board[0][0].i = oldIndex;
const chooser = S10Wand.publicState(legacy).chooser;
assert.ok(S10Wand.apply(legacy,chooser,{type:"fwPick",k:0,r:0},false,0));
assert.deepEqual(S10Wand.publicState(legacy).cur.c,oldCat.q[10][oldIndex].c);
assert.ok(S10Wand.apply(legacy,chooser,{type:"fwAnswer",text:oldCat.q[10][oldIndex].a},false,0));
assert.equal(legacy.wand.score[chooser],10);
function answers(questionPart, yes, no) {
  const q = activeRows.find(q => q.t.includes(questionPart));
  assert.ok(q,questionPart);
  for (const value of yes) assert.ok(S10Wand.matches(q,value),q.t + " -> " + value);
  for (const value of no) assert.ok(!S10Wand.matches(q,value),q.t + " -> " + value);
}
answers("AB0- und Rhesusblutgruppe",["0 negativ","O-","0 −","O RhD negativ"],["0+","O+","O positiv","0","0 RhD positiv"]);
answers("letzte Zar",["Nikolaus II.","Nikolaus 2","Nikolai der Zweite"],["Nikolaus I.","Nikolaus III.","Nikolaus"]);
answers("leeren Tasche",["Friedrich IV.","Friedrich der Vierte"],["Friedrich III.","Friedrich VI."]);
answers("70 kg Körpergewicht",["5","5 Liter","fünf Liter","5000 ml","5,0 l"],["5 ml","5 oder 6","5,5 Liter","-5","0,5"]);
answers("ersten Mal Gastgeber Olympischer Winterspiele",["1956","1.956","1 956","1956 n. Chr.","im Jahr 1956"],["195,6","1956 v. Chr.","1956 oder 1964","19 56"]);
answers("wurde Rom der Sage nach gegründet",["753","753 v. Chr.","-753","−753"],["753 n. Chr.","7,53","753 oder 754"]);
answers("Zeichen, das eine Note um einen Halbton erhöht",["Kreuz","#","♯"],["♭","b","Auflösungszeichen"]);
answers("beiden italienischen Regionen",["Lombardei und Emilia-Romagna","Emilia-Romagna, Lombardei"],["Lombardei","Emilia-Romagna"]);
answers("beiden Staaten des Río-de-la-Plata-Raums",["Argentinien und Uruguay","Uruguay, Argentinien"],["Argentinien","Uruguay"]);
answers("Mündungsgebiet des Tejo",["Lissabon","Lisboa"],["Porto","Madrid"]);
answers("Tierart ist Bluey",["Hund","Australian Cattle Dog"],["Katze","Fuchs"]);
answers("Mornaysauce",["Käse","Parmesan","Gruyère"],["Mehl","Butter"]);
answers("größte der vier Magenabschnitte",["Pansen","Rumen"],["Labmagen","Netzmagen"]);


for (const row of SCHLAU10_QUIZ.schaetzen.filter(q => q[4] === "overlap")) {
  const key = "schaetzen:" + row[0];
  assert.ok(!S10Quiz.pool("schaetzen", { theme:"mix" }).includes(key));
  assert.equal(S10Quiz.keyItem(key).v, row[1]);
}
assert.ok(S10Quiz.pool("schaetzen", { theme: "suedtirol" }).length >= 20);
console.log("✓ Spielübergreifende Dubletten bleiben aus der Auswahl, alte Schlüssel gültig");
