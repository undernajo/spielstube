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
const index = new Map(pool.map(q => [game.keyOf(q), q]));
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
    assert.ok(!seen.has(game.keyOf(q)));
    seen.add(game.keyOf(q));
  }
}
const archived = globalThis.SCHLAU10_MUENZ_ARCHIV[0];
assert.ok(!index.has(archived.t));
state.muenz.qs = [archived.t];
assert.equal(game.publicState(state).q.t, archived.t);

// Eine komplette Partie mit richtigen Antworten und einer ausgespielten Masterfrage.
require("../js/logic.js");
// Eingabeprüfung: echte Einheiten/Schreibvarianten ja, abweichende Zahl oder falsche Einheit nein.
function checkAnswer(answer, questionPart, yes, no) {
  const q = pool.find(q => q.a === answer && q.t.includes(questionPart));
  assert.ok(q, questionPart);
  for (const value of yes) assert.ok(game.matches(q, value), q.t + " -> " + value);
  for (const value of no) assert.ok(!game.matches(q, value), q.t + " -> " + value);
}
checkAnswer("244", "lichte Höhe", ["244", "244 cm", "2,44 m", "2.44 Meter", "2440 mm"], ["2,44", "244 m", "244 oder 200", "244 kg", "-244", "2 4 4", "24,4"]);
checkAnswer("732", "lichte Breite", ["732", "7,32m", "732 Zentimeter"], ["732 m", "7,32", "73,2"]);
checkAnswer("135", "zweieinviertel", ["135 Minuten", "135min", "2,25 Stunden", "8100 Sekunden"], ["135 Sekunden", "135 Stunden", "13,5", "135 oder 0"]);
checkAnswer("1464", "April und der Mai", ["1464", "1.464", "1 464", "1'464 Stunden"], ["1464 Minuten", "1,464", "14 64", "1.4.64"]);
checkAnswer("7", "Anpfiff", ["7", "sieben", "7 Spieler", "sieben Spieler"], ["7 bis 8", "17", "7 cm", "7 oder 11"]);
checkAnswer("2", "Zweitplatzierten", ["2", "2.", "2. Platz", "zweiter", "zweiter Platz"], ["22", "2,2", "zweiter oder dritter"]);
checkAnswer("30", "vorher", ["30", "30 €", "€30", "dreißig Euro"], ["30 Cent", "30 $", "30 oder 35"]);
checkAnswer("96", "Startpreises", ["96%", "96 Prozent", "96"], ["9,6", "96 Euro"]);
checkAnswer("81", "Quadratzentimetern", ["81 cm²", "81 cm2", "0,0081 m²"], ["81 cm", "81 m²", "8,1"]);
checkAnswer("Atlanten", "Mehrzahl", ["Atlanten", "Atlasse"], ["Atlas"]);
checkAnswer("Weißkopfseeadler", "Wappentier", ["Bald Eagle", "Weisskopfseeadler"], ["Seeadler", "Steinadler"]);
checkAnswer("Ostermontag", "Haflinger-Galopprennen", ["Ostermontag", "am Ostermontag"], ["Ostersonntag", "Pfingstmontag"]);
checkAnswer("Heinrich Natter", "Walther-Denkmal", ["Natter", "Heinrich Natter"], ["Walther von der Vogelweide"]);
checkAnswer("Be (♭)", "Halbton erniedrigt", ["♭", "Be", "B"], ["Kreuz", "#"]);
for (const q of pool) {
  assert.ok(game.matches(q, q.a), q.t);
  if (!q.key) continue;
  assert.ok(game.pool()[q.k].includes(q.key));
  state.muenz.qs = [q.key];
  assert.equal(game.publicState(state).q.t, q.t);
}
// Alle 15 Rechen-Masterfragen unabhängig vom gespeicherten Lösungsschlüssel nachrechnen.
const calculated = [840*17, 36*18.5, 2860-1275+135, 42*225/0.75, 72/16*60+35,
  28*76*3/4, Math.round(Math.PI*19**2), 2.4*1.5*0.8*1000, 2.12*750, 40*41/2,
  Array.from({length:8},(_,i)=>(i+1)**2).reduce((a,b)=>a+b), Math.floor(1000000/1440),
  75*60/45*25, 365*(7+12/60), Math.floor(32000/6)];
for (const [i, expected] of calculated.entries()) assert.equal(masters[i][1], Math.round(expected), masters[i][0]);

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
