const assert = require("node:assert/strict");
require("../js/querbeet.js");
const Q = globalThis.S10Querbeet;
const group = g => ["wissen","karte","wort"].includes(Q.STAGES[g].kind) ? Q.STAGES[g].kind : "spiel";
const totals = list => Object.fromEntries([...new Set(list)].map(g => [g,list.filter(x => x === g).length]));
const original = Math.random;
try {
  for (const seed of [1, 2, 31, 123, 1234]) {
    let n = seed; Math.random = () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2**32);
    const all = Q.eligible([], 2, []);
    let plan = [];
    for (let i=0; i<120; i++) plan.push(...Q.buildPlan(all, 4, "mix", "gemischt", plan, [], true));
    const games = plan.map(s => s.game);
    assert.ok(games.every(g => all.includes(g)));
    assert.ok(games.every((g,i) => !i || group(g) !== group(games[i-1])), "kein Block gleicher Gruppen");
    const counts = totals(games.map(group));
    const weight = { wissen:1.75, spiel:1.4, wort:1, karte:1 };
    for (const gr of Object.keys(weight)) {
      assert.ok(Math.abs(counts[gr] / games.length - weight[gr]/5.15) < 0.035, gr);
      const uses = all.filter(g => group(g) === gr).map(g => games.filter(x=>x===g).length);
      assert.ok(Math.max(...uses)-Math.min(...uses) <= 1, "jedes Spiel der Gruppe gleich häufig");
    }
    const custom = ["zehn","wand","schaetzen","geo","land","jagd","wer"];
    const list = Q.buildPlan(custom, 210, "mix", "gemischt", [], null, false).map(s => s.game);
    assert.ok(list.every((g,i) => !i || g !== list[i-1]));
    assert.deepEqual(Object.values(totals(list)), Array(custom.length).fill(30));
    const one = Q.buildPlan(["jagd"], 6, "mix", "gemischt", [], [], false);
    assert.equal(one.length, 6);
    assert.ok(one.every(s => s.game === "jagd"));
  }
  assert.ok(!Q.eligible([], 2, []).includes("stich"));
  assert.ok(!Q.eligible([], 3, []).includes("duell"));
  assert.ok(!Q.eligible([], 2, []).includes("bus"));
  const off = Q.ORDER.filter(g => !["stich","slf"].includes(g));
  const q = Q.create({ off }, 3);
  assert.ok(q);
  q.plan = [{ game:"stich", opts:{} }, { game:"stich",opts:{} }, { game:"slf",opts:{} }];
  q.idx = 0; q.ready = { a:true }; q.joker = { a:1 };
  assert.ok(Q.reconcilePlan(q, 2));
  assert.equal(q.plan[0].game,"stich"); // vergangene Etappe bleibt erhalten
  assert.ok(q.plan.slice(1).every(s => s.game==="slf"));
  assert.deepEqual(q.ready,{});
  assert.deepEqual(q.joker,{});
  assert.equal(Q.reconcilePlan({ opts:{off:Q.ORDER.filter(g=>g!=="stich"),on:[]},plan:[],idx:-1 },2),false);
  console.log("✓ Turnierplan: Gruppen, faire Verteilung, Teilnehmerzahl, Joker und Einschränkungen");
} finally { Math.random = original; }
