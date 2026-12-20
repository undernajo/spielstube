// node tests/hl-ki.js – die letzte Auflösung bleibt auch über Kategoriegrenzen hinweg verfügbar.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const w = {};
for (const path of ["data/hl-data.js", "js/hl.js"]) {
  Function("window", fs.readFileSync(__dirname + "/../" + path, "utf8"))(w);
}
const H = w.S10Hl, s = { players: [{ id: "a", connected: true }, { id: "b", connected: true }] };
let now = 1000, n = 0;
H.start(s, { cats: 2, level: "gemischt" }, now);
while (s.hl.step !== "final" && n < 60) {
  const v = H.publicState(s, now);
  assert.equal(v.step, "guess");
  assert.equal(v.cur.value, undefined);
  if (n) assert.equal(v.lastCheck.Werte.length, 2);
  H.apply(s, "a", { type: "hlPick", pos: v.pos, ci: v.ci, dir: "up" }, true, now);
  H.apply(s, "b", { type: "hlPick", pos: v.pos, ci: v.ci, dir: "down" }, false, now);
  const r = H.publicState(s, now);
  assert.equal(r.step, "reveal");
  assert.equal(r.lastCheck.Werte[0].value, r.prev.value);
  assert.equal(r.lastCheck.Werte[1].value, r.cur.value);
  now += H.REVEAL_MS + 1;
  H.tick(s, now);
  n++;
}
assert.equal(s.hl.step, "final");
assert.equal(H.publicState(s, now).lastCheck.Werte.length, 2);
