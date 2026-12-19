// Ausführen mit node tests/muenz.js
const assert = require("node:assert/strict");
require("../js/muenz.js");
const game = globalThis.S10Muenz;

for (const [gap, max] of [[0, 20], [19, 20], [20, 30], [39, 30], [40, 40], [59, 40], [60, 50], [100, 50]]) {
  for (const balance of [1, 4, 5, 18, 27, 45, 80]) {
    const st = { seats: ["a", "b"], coins: { a: balance, b: balance + gap }, bets: {}, idx: 0, move: 0, step: "bet" };
    const s = { muenz: st, players: st.seats.map((id) => ({ id, connected: true })) };
    const lo = Math.min(5, balance), hi = Math.min(max, balance);
    assert.deepEqual(game.betRange(st, "a"), { lo, hi, gap });
    assert.equal(game.betRange(st, "b").hi, Math.min(20, balance + gap));
    const bet = (amt) => game.apply(s, "a", { type: "mzBet", amt, k: 0 });
    assert.equal(bet(lo - 1), false);
    assert.equal(bet(hi + 1), false);
    assert.equal(bet(hi), true);
    assert.equal(st.bets.a, hi);
  }
}

// Das Kategoriesymbol kann die Lösung verraten und gehört erst zur Auflösung.
const question = { k: "Wappentiere", i: "🦅", t: "Wappentier der USA?", a: "Weißkopfseeadler" };
globalThis.SCHLAU10_MUENZ = [question];
const state = { players: [], muenz: { seats: [], qs: [question.t], idx: 0, bets: {}, picks: {}, dist: {} } };
for (const step of ["bet", "answer", "reveal"]) {
  state.muenz.step = step;
  const view = game.publicState(state);
  assert.equal(view.cat.name, question.k);
  assert.equal(view.cat.ico, step === "reveal" ? question.i : "❓");
}
