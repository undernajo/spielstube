// Browserprüfung ohne Netzwerk: Spielstand ändern, während der Cursor mitten im Text steht.
const assert = require("node:assert/strict");
const path = require("node:path");

module.exports = async function checkMuenzFocus(page) {
  await page.setContent('<div id="app"></div>');
  await page.addScriptTag({ path: path.join(__dirname, "../js/ansicht/muenz.js") });
  await page.evaluate(() => {
    const app = document.querySelector("#app"), empty = () => "";
    const st = { step: "answer", move: 1, idx: 0, total: 6, seats: ["a", "b"], need: ["a", "b"],
      pickDone: [], coins: { a: 50, b: 50 }, q: { t: "Frage?" }, cat: { name: "Test" } };
    window.sent = [];
    const ctx = { app, myId: "a", PLAYER_COLORS: ["red"], esc: String, send: msg => window.sent.push(msg),
      headBrandHtml: empty, topActionsHtml: empty, statusBarHtml: empty, pultWrap: html => html, pultUpdate: empty,
      view: { code: "TEST", muenz: st, players: st.seats.map(id => ({ id, name: id, connected: true })) } };
    const { renderMuenz } = window.S10Views[0](ctx);
    renderMuenz();
    window.original = app.querySelector("#mz-a");
    window.updateGame = (changes, priv) => {
      Object.assign(st, changes);
      st.move++;
      if (priv) ctx.wattenPriv = priv;
      renderMuenz();
    };
  });
  const focused = () => page.evaluate(() => document.activeElement.id === "mz-a");
  assert.ok(await focused(), "Beim Start fehlt der Fokus");
  await page.keyboard.type("Bzen");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.evaluate(() => {
    window.updateGame({}, { mz: true, idx: 0, step: "answer", bet: 15 });
    window.updateGame({ pickDone: ["b"] });
  });
  assert.ok(await focused(), "Fokus beim Aktualisieren verloren");
  assert.ok(await page.evaluate(() => window.original === document.activeElement), "Feld wurde ersetzt");
  assert.ok(await page.evaluate(() => document.querySelector("#mz-stake").textContent.includes("15")
    && document.querySelector(".tk-board").textContent.includes("fertig")));
  await page.keyboard.type("o");
  await page.keyboard.press("Enter");
  assert.deepEqual(await page.evaluate(() => window.sent), [{ type: "mzAnswer", k: 0, text: "Bozen" }]);
  await page.evaluate(() => window.updateGame({ idx: 1, pickDone: [], q: { t: "Neue Frage?" } }));
  assert.ok(await focused());
  assert.equal(await page.evaluate(() => document.activeElement.value), "");
};
