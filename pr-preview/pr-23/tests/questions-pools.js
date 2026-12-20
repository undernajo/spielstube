// Kontrolle: ausgeschlossene Fragen nicht ziehen, aber alte Schlüssel bleiben gültig.
const assert = require("node:assert/strict");
global.window = global;
require("../data/fragewand-data.js");
require("../data/quiz-data.js");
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
assert.equal(new Set(activeRows.map(q => q.t)).size, activeRows.length);
for (const q of activeRows) if (q.c) {
  assert.equal(q.c.length, 4, q.t);
  assert.equal(new Set(q.c).size, 4, q.t);
  assert.ok(q.c.includes(q.a), q.t);
}

for (const row of SCHLAU10_QUIZ.schaetzen.filter(q => q[4] === "overlap")) {
  const key = "schaetzen:" + row[0];
  assert.ok(!S10Quiz.pool("schaetzen", { theme:"mix" }).includes(key));
  assert.equal(S10Quiz.keyItem(key).v, row[1]);
}
assert.ok(S10Quiz.pool("schaetzen", { theme: "suedtirol" }).length >= 20);
console.log("✓ Spielübergreifende Dubletten bleiben aus der Auswahl, alte Schlüssel gültig");
