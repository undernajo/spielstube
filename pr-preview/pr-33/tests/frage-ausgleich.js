// node tests/frage-ausgleich.js – Weißt du’s?: Ende erst, wenn der andere nicht mehr gleichziehen kann
const assert = require("node:assert/strict");
globalThis.window = globalThis;
require("../data/frage-data.js");
require("../js/logic.js");
require("../js/frage.js");
const F = globalThis.S10Frage;
function game(target = 3) {
  const s = { players: ["a", "b"].map((id) => ({ id, connected: true })) };
  assert.ok(F.start(s, { target, free: true }, 0));
  const first = s.frage.asker, second = s.frage.seats.find((x) => x !== first);
  return { s, st: s.frage, first, second };
}
// eine Runde, die `winner` gewinnt; danach ggf. weiter
function round(g, winner, next = true) {
  const { s, st } = g, asker = st.asker, guesser = st.seats.find((x) => x !== asker), round = st.round;
  assert.ok(F.apply(s, asker, { type: "fqQuestion", round, text: "Frage?", answer: "Bozen" }));
  assert.ok(F.apply(s, guesser, { type: "fqGuess", round, text: winner === guesser ? "Bozen" : "Zugspitze" }));
  if (winner === asker) assert.ok(F.apply(s, guesser, { type: "fqCheck", round }));
  if (next && st.step === "reveal") assert.ok(F.apply(s, asker, { type: "fqNext" }));
}
const last = (g) => F.publicState(g.s, 0).lastChance;

{ // 3 : 2 nach fünf Fragen – der Zweite darf noch einmal fragen; der Führende gewinnt auch diese Runde
  const g = game(), { first: a, second: b, st } = g;
  for (const w of [a, b, a, b, a]) round(g, w);
  assert.equal(st.step, "write"); assert.equal(st.asker, b); assert.equal(last(g), b);
  round(g, a);
  assert.equal(st.step, "final"); assert.deepEqual(st.winners, [a]); assert.deepEqual(st.asked, { a: 3, b: 3 });
}
{ // Ausgleich 3 : 3 nach gleich vielen Fragen → geteilter Sieg
  const g = game(), { first: a, second: b, st } = g;
  for (const w of [a, b, a, b, a, b]) round(g, w);
  assert.equal(st.step, "final"); assert.equal(st.winners.length, 2); assert.equal(last(g), null);
}
{ // 3 : 0 nach drei Fragen: Ausgleich unmöglich → sofort vorbei; 3 : 1 nach vier Fragen: gleich viele Fragen → vorbei
  const g = game(); for (let i = 0; i < 3; i++) round(g, g.first);
  assert.equal(g.st.step, "final");
  const h = game(); for (const w of [h.first, h.second, h.first, h.first]) round(h, w);
  assert.equal(h.st.step, "final");
}
{ // Beschwerde angenommen: Runde zählt nicht, derselbe fragt noch einmal – auch beim vermeintlich letzten Punkt
  const g = game(), { first: a, second: b, st, s } = g;
  const voidRound = () => {
    const asker = st.asker, guesser = asker === a ? b : a, round = st.round;
    assert.ok(F.apply(s, asker, { type: "fqQuestion", round, text: "Frage?", answer: "Bozen" }));
    assert.ok(F.apply(s, guesser, { type: "fqGuess", round, text: "Zugspitze" }));
    assert.ok(F.apply(s, guesser, { type: "fqComplain", round }));
    assert.ok(F.apply(s, asker, { type: "fqComplaint", ok: true }));
    assert.equal(st.step, "reveal");
    assert.ok(F.apply(s, asker, { type: "fqNext" }));
    assert.equal(st.asker, asker);
  };
  round(g, a); voidRound(); voidRound(); round(g, a);
  assert.deepEqual([st.asked[a], st.asked[b]], [1, 1]);
  voidRound(); // wäre das 3 : 0 gewesen
  assert.deepEqual([st.score[a], st.score[b]], [2, 0]);
}
{ // Zufallspartien: höchstens 2 × Ziel Runden; Ende nur bei gleich vielen Fragen oder uneinholbarem Vorsprung
  for (let i = 0; i < 3000; i++) {
    const g = game([3, 5, 7][i % 3]), { st } = g;
    while (st.step !== "final") round(g, Math.random() < .5 ? "a" : "b");
    assert.ok(st.round <= 2 * st.opts.target);
    const [w] = st.winners, l = w === "a" ? "b" : "a", lead = st.score[w] - st.score[l];
    assert.ok(st.score[w] >= st.opts.target);
    assert.ok(st.winners.length === 2 ? !lead && st.asked.a === st.asked.b : lead > st.asked[w] - st.asked[l]);
  }
}
console.log("✓ Weißt du’s?: Ausgleich, geteilter Sieg, vorzeitiges Ende und nicht gewertete Runden");
