// node tests/ki-layout.js – KI-Prüfung beim Listen-Duell gehört in die Wertungskarte.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const code = fs.readFileSync(__dirname + "/../js/ansicht/duell.js", "utf8");
const noop = () => {};
for (const step of ["roundEnd", "final", "turn"]) {
  const app = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] };
  const ai = '<span class="ai-check">KI prüfen lassen</span>';
  const w = { S10AI: { controls: () => ({ check: () => ai, bind: noop }) } };
  Function("window", code)(w);
  const st = { seats: ["a", "b"], step, turn: "b", round: 1, list: { q: "Test" }, score: { a: 1, b: 0 }, target: 3,
    items: [{ t: "X", by: "a" }, { t: step === "turn" ? null : "Y" }], moves: [{ by: "b", text: "Z", ok: false }],
    result: step === "turn" ? null : { winner: "a", loser: "b", why: "wrong" } };
  w.S10Views[0]({ app, PLAYER_COLORS: ["red", "blue"], esc: String, headBrandHtml: () => "", topActionsHtml: () => "",
    statusBarHtml: () => "", send: noop, myId: "a", isHost: true, podiumHtml: ({ extraActions }) => '<div class="pod-acts">' + extraActions + "</div>",
    view: { code: "ABCDE", players: [{ id: "a", name: "Anna" }, { id: "b", name: "Bert" }], duell: st } }).renderDuell();
  if (step === "roundEnd") {
    assert.match(app.innerHTML, /class="du-score-nb">[^]*?id="du-next"[^]*?<span class="ai-check">[^]*?<span class="du-stand"/);
    assert.equal(app.innerHTML.split(ai).length, 2);
  } else if (step === "final") {
    assert.ok(app.innerHTML.includes('<div class="pod-acts">' + ai + "</div>"));
  } else {
    assert.ok(!app.innerHTML.includes(ai));
  }
}
