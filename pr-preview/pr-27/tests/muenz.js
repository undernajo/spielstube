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

// Lade den echten Katalog ohne die Daten der anderen Spiele.
globalThis.window = globalThis;
require("../data/muenz-data.js");
const pool = globalThis.SCHLAU10_MUENZ;
const index = new Map(pool.map(q => [q.t, q]));
assert.equal(index.size, pool.length);
assert.ok(pool.length >= 380);
assert.ok(pool.every(q => q.t && q.a && q.k && [1,2,3,4].includes(q.d)));
const masters = globalThis.SCHLAU10_MUENZ_MASTER;
for (const row of masters) {
  const [, value, , , alternatives] = row;
  const allowed = new Set([value, ...alternatives]);
  assert.equal(allowed.size, alternatives.length + 1);
  assert.ok([...allowed].every(v => Number.isInteger(v) && v > 0));
  const patterns = game.masterPatterns(row);
  assert.ok(patterns.length > 1, row[0]);
  for (const pattern of patterns) {
    assert.equal(pattern.length, 4);
    const gaps = opts => opts.slice(1).map((x, i) => x - opts[i]);
    for (const [right, opts] of pattern.entries()) {
      assert.equal(opts.length, 4);
      assert.equal(opts[right], value);
      assert.ok(opts.every(x => allowed.has(x)));
      assert.ok(gaps(opts).every(g => g > 0));
      assert.equal(new Set(gaps(opts)).size, 3);
      assert.deepEqual(gaps(opts), gaps(pattern[0]));
    }
  }
  const m = game.masterFrom(row);
  assert.equal(m.opts[m.right], row[1]);
  assert.equal(new Set(m.opts).size, 4);
  assert.ok(!index.has(m.t));
}
function draw(n, theme, avoid = []) {
  const s = { players: ["a", "b"].map(id => ({ id, connected: true })) };
  assert.ok(game.start(s, { ...(n === 4 ? { per: n } : { size: n }), theme, avoid }));
  const { qs, master } = s.muenz;
  assert.equal(new Set(qs).size, n);
  assert.ok(masters.some(row => row[0] === master.t && (!theme || !!row[3] === (theme === "suedtirol"))));
  assert.deepEqual(Object.keys(game.publicState(s).cat).sort(), ["ico", "name"]);
  return qs.map(t => index.get(t));
}
for (const n of [4, 6, 8, 10]) {
  for (const theme of [null, "welt", "suedtirol"]) {
    for (let i = 0; i < 50; i++) {
      const questions = draw(n, theme);
      assert.ok(questions.every(q => !theme || !!q.st === (theme === "suedtirol")));
      for (const [j, fraction] of [0.20, 0.50, 0.25, 0.05].entries()) {
        const count = questions.filter(q => q.d === j + 1).length;
        assert.ok(Math.abs(count - n * fraction) < 1);
      }
    }
  }
}
const seen = new Set();
while (seen.size < pool.length) {
  for (const q of draw(10, null, [...seen])) {
    assert.ok(!seen.has(q.t));
    seen.add(q.t);
  }
}
const archived = globalThis.SCHLAU10_MUENZ_ARCHIV[0];
assert.ok(!index.has(archived.t));
state.muenz.qs = [archived.t];
assert.equal(game.publicState(state).q.t, archived.t);

// Eine komplette Partie mit richtigen Antworten und einer ausgespielten Masterfrage.
require("../js/logic.js");
const round = { players: ["a", "b"].map(id => ({ id, connected: true })) };
assert.ok(game.start(round, { size: 10 }));
const st = round.muenz;
for (const [k, key] of st.qs.entries()) {
  for (const id of st.seats) assert.ok(game.apply(round, id, { type: "mzBet", amt: 10, k }));
  for (const id of st.seats) assert.ok(game.apply(round, id, { type: "mzAnswer", text: index.get(key).a, k }));
  assert.equal(st.coins.a, 60 + 10 * k);
  assert.ok(game.apply(round, "a", { type: "mzNext", k }));
}
for (const id of st.seats) {
  const dist = [0, 0, 0, 0];
  dist[(st.master.right + (id === "a" ? 0 : 1)) % 4] = st.coins[id];
  assert.ok(game.apply(round, id, { type: "mzMaster", dist }));
}
assert.ok(game.apply(round, "a", { type: "mzFinish" }));
assert.deepEqual(round.winners, ["a"]);
