// node tests/hinweis.js – Pool, Hinweise, Antwortprüfung und echte Runden.
const assert = require("node:assert/strict");
global.window = global;
require("../data/fragen/standard-1.js"); // globale Alternativantworten wie im Browser
require("../data/quiz-data.js");
require("../js/logic.js");
require("../js/quiz.js");
const Q = S10Quiz, all = SCHLAU10_QUIZ.hinweis, active = all.filter(q => !q.overlap);
const keys = Q.pool("hinweis", { theme: "mix" });
const key = q => "hinweis:" + q.a;
const names = q => [q.a, ...(q.alt || []), ...(SCHLAU10_ALIASES[q.a] || [])];
const norm = t => String(t).toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
assert.equal(new Set(all.map(key)).size, all.length);
assert.equal(keys.length, active.length);
assert.ok(keys.length >= 180);
assert.ok(Q.pool("hinweis", { theme: "suedtirol" }).length >= 52);
assert.equal(Q.pool("hinweis", { theme: "suedtirol" }).length + Q.pool("hinweis", { theme: "allgemein" }).length, keys.length);
for (const q of all) {
  assert.equal(q.h.length, 5, q.a);
  assert.equal(new Set(q.h).size, 5, q.a);
  assert.ok(q.h.every(h => typeof h === "string" && h.trim()), q.a);
  assert.equal(Q.keyItem(key(q)).a, q.a, "Auch alte Schlüssel bleiben gültig.");
  assert.equal(keys.includes(key(q)), !q.overlap, q.a);
}
function state(q) {
  const s = { players: ["a","b"].map(id => ({ id, connected:true })), quizSeen: { hinweis: keys.filter(k => k !== key(q)) } };
  assert.ok(Q.start(s, { mode:"hinweis", rounds:1, free:true }, 0));
  assert.equal(s.quiz.key, key(q)); // genau dieses Rätsel
  return s;
}
for (const q of active) {
  for (const n of names(q)) {
    assert.ok(Q.isRight(Q.keyItem(key(q)), n), q.a + " -> " + n);
    for (const h of q.h) {
      // Wort-/Phrasentreffer: kein ausgeschriebener Lösungsname in den Hinweisen.
      assert.ok(!(" " + norm(h) + " ").includes(" " + norm(n) + " "), q.a + " verrät: " + n + " / " + h);
    }
  }
  for (const other of active) if (q !== other) for (const n of names(other)) {
    assert.ok(!Q.isRight(Q.keyItem(key(q)), n), q.a + " akzeptiert anderen Begriff: " + n);
  }
  const s = state(q);
  for (let i=0; i<5; i++) {
    Q.tick(s, i*Q.HINT_MS);
    const v = Q.publicState(s, i*Q.HINT_MS);
    assert.deepEqual(v.item.hints, q.h.slice(0,i+1));
    assert.equal(v.item.a, null, q.a);
    assert.equal(v.item.hints.length, i+1, q.a);
    if (i===0) assert.ok(Q.apply(s, "a", { type:"quizAnswer", round:1, text:q.a }, false, 0));
  }
  assert.ok(Q.apply(s, "b", { type:"quizAnswer", round:1, text:q.alt?.[0] || q.a }, false, 4*Q.HINT_MS));
  const result = Q.publicState(s,4*Q.HINT_MS);
  assert.equal(result.step, "reveal");
  assert.equal(result.item.a, q.a);
  assert.equal(result.result.a.points, 5);
  assert.equal(result.result.b.points, 1);
}
for (const [a, yes, no] of [
  ["Frankenstein", ["Victor Frankenstein"], ["Frankensteins Monster"]],
  ["Max und Moritz", ["Max & Moritz"], ["Max","Moritz"]],
  ["Hänsel und Gretel", ["Haensel und Gretel"], ["Hänsel","Gretel"]],
  ["Schiefer Turm von Pisa", ["Turm von Pisa"], ["Pisa"]],
  ["Kaffee", ["Kafee"], ["Espresso"]],
  ["Pragser Wildsee", ["Lago di Braies"], ["Prags"]],
  ["Sternsinger", ["Dreikönigssingen"], ["Heilige Drei Könige"]],
  ["Krampus", ["Tuifl"], ["Teufel"]],
  ["Bergkristall", ["klarer Quarz"], ["Quarz"]],
  ["Oktoberfest", ["Wiesn"], ["Wien"]],
  ["Gletscher", ["Ferner","Kees"], ["Gletschersee"]],
]) {
  const item = Q.keyItem("hinweis:" + a);
  for (const x of yes) assert.ok(Q.isRight(item,x),a+" -> "+x);
  for (const x of no) assert.ok(!Q.isRight(item,x),a+" -> "+x);
}
const st = { players: ["a","b"].map(id => ({ id, connected:true })) };
assert.ok(Q.start(st,{mode:"hinweis",rounds:5},0));
const played = [];
for(let i=0;i<5;i++){
  played.push(st.quiz.key);
  const a=Q.keyItem(st.quiz.key).a;
  assert.ok(Q.apply(st,"a",{type:"quizAnswer",round:i+1,text:a},false,0));
  assert.ok(Q.apply(st,"b",{type:"quizAnswer",round:i+1,text:a},false,0));
  assert.equal(st.quiz.result.a.points,i===4?10:5);
  assert.ok(Q.apply(st,"a",{type:"quizNext"},true,0));
}
assert.equal(new Set(played).size,5);
assert.equal(st.quiz.step,"final");
// Einspruch: nicht erkannte Antwort → die anderen entscheiden, Punkte nach dem Hinweis der Antwort
{
  const play = (rounds, wrongAt) => {
    const s = { players: ["a","b","c"].map(id => ({ id, connected:true })) };
    assert.ok(Q.start(s, { mode:"hinweis", rounds, free:true }, 0));
    Q.tick(s, wrongAt*Q.HINT_MS);
    const sol = Q.keyItem(s.quiz.key).a, act = (pid, a, host) => Q.apply(s, pid, { round:s.quiz.round, ...a }, !!host, wrongAt*Q.HINT_MS);
    assert.ok(!act("a", { type:"quizAppeal" }), "vor der Auflösung kein Einspruch");
    act("a", { type:"quizAnswer", text:"xyzxyz" }); act("b", { type:"quizAnswer", text:sol }); act("c", { type:"quizAnswer", text:"qqqqqq" });
    assert.equal(s.quiz.step, "reveal");
    return { s, act, st: s.quiz };
  };
  let { s, act, st } = play(2, 1);
  assert.ok(!act("b", { type:"quizAppeal" }), "richtige Antwort braucht keinen Einspruch");
  assert.ok(!act("a", { type:"quizAppeal", round:9 }), "falsche Runde");
  assert.ok(!act("b", { type:"quizJudge", by:"a", ok:true }), "ohne Einspruch kein Urteil");
  assert.ok(act("a", { type:"quizReady" }));
  assert.ok(act("a", { type:"quizAppeal" }));
  assert.equal(st.ready.a, false);
  assert.ok(!act("a", { type:"quizReady" }), "erst nach der Entscheidung weiter");
  assert.ok(!act("a", { type:"quizJudge", by:"a", ok:true }), "nicht selbst entscheiden");
  assert.ok(!act("b", { type:"quizNext" }, true), "Gastgeber muss erst entscheiden");
  assert.ok(act("a", { type:"quizAppeal", undo:true }));
  assert.equal(st.result.a.appeal, undefined);
  assert.ok(act("a", { type:"quizAppeal" }));
  assert.ok(act("c", { type:"quizAppeal" }), "zwei Einsprüche gleichzeitig");
  assert.ok(act("b", { type:"quizJudge", by:"a", ok:true }));
  assert.ok(!act("c", { type:"quizJudge", by:"a", ok:false }), "die erste Entscheidung gilt");
  assert.ok(act("a", { type:"quizJudge", by:"c", ok:false }));
  assert.deepEqual([st.result.a.ok, st.result.a.points, st.total.a, st.history[0].points.a], [true, 4, 4, 4]);
  assert.deepEqual([st.result.c.ok, st.result.c.points, st.total.c, st.result.c.appeal], [false, 0, 0, "no"]);
  assert.ok(!act("c", { type:"quizAppeal" }), "abgelehnt bleibt abgelehnt");
  for (const id of ["a","b","c"]) assert.ok(act(id, { type:"quizReady" }));
  assert.equal(st.round, 2);
  // Finalrunde zählt auch nach dem Einspruch doppelt
  ({ s, act, st } = play(2, 0)); act("b", { type:"quizNext" }, true);
  const sol = Q.keyItem(st.key).a;
  act("a", { type:"quizAnswer", text:"xyzxyz" }); act("b", { type:"quizAnswer", text:sol }); act("c", { type:"quizAnswer", text:sol });
  assert.ok(act("a", { type:"quizAppeal" })); assert.ok(act("c", { type:"quizJudge", by:"a", ok:true }));
  assert.equal(st.total.a, 10);
  // niemand sonst da: selbst entscheiden
  ({ s, act, st } = play(1, 0)); s.players[1].connected = s.players[2].connected = false;
  assert.ok(act("a", { type:"quizAppeal" })); assert.ok(act("a", { type:"quizJudge", by:"a", ok:true }));
  assert.equal(st.total.a, 5);
}
// Einspruch beim Umriss-Rätsel: der Bonus für den Schnellsten wird neu vergeben; bei Schätzen gibt es keinen Einspruch
{
  require("../data/laender-data.js");
  const play = (rounds, answers) => { // answers: [Spieler, richtig?] in Reihenfolge der Abgabe
    const s = { players: ["a","b","c"].map(id => ({ id, connected:true })) };
    assert.ok(Q.start(s, { mode:"umriss", region:"europa", rounds, free:true }, 0));
    const sol = Q.keyItem(s.quiz.key).a;
    answers.forEach(([id, ok], i) => assert.ok(Q.apply(s, id, { type:"quizAnswer", round:1, text: ok ? sol : "xyzxyz" }, false, 1000 * (i + 1))));
    const act = (pid, a) => Q.apply(s, pid, { round:1, ...a }, false, 9000);
    return { act, st: s.quiz, pts: () => ["a","b","c"].map(id => s.quiz.result[id].points), tot: () => ["a","b","c"].map(id => s.quiz.total[id]) };
  };
  let g = play(2, [["a", false], ["b", true], ["c", true]]);
  assert.deepEqual(g.pts(), [0, 3, 2]);
  assert.ok(g.act("a", { type:"quizAppeal" })); assert.ok(g.act("c", { type:"quizJudge", by:"a", ok:true }));
  assert.deepEqual([g.pts(), g.tot(), Object.values(g.st.history[0].points)], [[3, 2, 2], [3, 2, 2], [3, 2, 2]]);
  assert.deepEqual([g.st.result.a.fast, g.st.result.b.fast], [true, false]);
  // langsamer anerkannt: der bisher einzige Richtige bekommt jetzt den Bonus
  g = play(1, [["b", true], ["a", false], ["c", false]]);
  assert.deepEqual(g.tot(), [0, 2, 0]);
  assert.ok(g.act("a", { type:"quizAppeal" })); assert.ok(g.act("b", { type:"quizJudge", by:"a", ok:true }));
  assert.deepEqual([g.pts(), g.tot()], [[2, 3, 0], [2, 3, 0]]);
  const e = { players: ["a","b"].map(id => ({ id, connected:true })) };
  assert.ok(Q.start(e, { mode:"schaetzen", rounds:1, free:true }, 0));
  for (const id of ["a","b"]) Q.apply(e, id, { type:"quizAnswer", round:1, text:"1" }, false, 0);
  assert.ok(!Q.apply(e, "a", { type:"quizAppeal", round:1 }, false, 0));
}
console.log("✓ "+active.length+" aktive Begriffe, "+(all.length-active.length)+" archiviert; je fünf Hinweise, Antworten, Punkte, Einspruch und Finale geprüft.");
