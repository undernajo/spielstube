// node tests/alm-turnier.js – Almsommer als Etappe im Stubenturnier: ganzer Sommer mit Gewittern
const assert = require("node:assert/strict");
require("../js/alm.js");
require("../js/querbeet.js");
const A = globalThis.S10Alm, Q = globalThis.S10Querbeet;
const opts = Q.stageOpts("alm", "mix", "gemischt"), original = Math.random;
function sommer() {
  const s = { players: ["a", "b"].map((id) => ({ id, connected: true })) };
  assert.ok(A.start(s, { ...opts, free: true }));
  while (s.alm.step === "play") for (const id of ["a", "b"]) A.apply(s, id, { type: "almRest", week: s.alm.week });
  return s.alm;
}
try {
  let n = 7; Math.random = () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const enden = { weeks: 0, storm: 0 };
  let wochen = 0;
  for (let i = 0; i < 2000; i++) {
    const st = sommer();
    enden[st.endReason]++; wochen += st.week - (st.endReason === "storm" ? 1 : 0);
    if (st.endReason === "storm") assert.equal(st.storms, 5);
    else assert.ok(st.week === 14 && st.storms < 5);
  }
  assert.ok(enden.weeks && enden.storm, "beide Enden kommen vor");
  console.log(`✓ Almsommer im Turnier: im Schnitt ${(wochen / 2000).toFixed(1)} gespielte Wochen, ${enden.storm / 20} % enden durch Gewitter`);
} finally { Math.random = original; }
