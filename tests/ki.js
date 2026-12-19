// node tests/ki.js
const { strict: assert } = require("node:assert");
const fs = require("node:fs");
const code = fs.readFileSync(__dirname + "/../js/ki.js", "utf8");
for (const provider of ["ChatGPT", "Gemini", "Claude", "Perplexity"]) {
  const w = {}, links = [], copies = [];
  const doc = { createElement: () => ({ click() { links.push(this.href); } }) };
  Function("window","document","navigator","localStorage",code)(w,doc,
    {clipboard:{writeText(t) { copies.push(t); return Promise.resolve(); }}}, {getItem:()=>provider});
  const ui = w.S10AI.controls();
  for (const [i,game] of ["slf","frage","wer"].entries()) {
    const input = { Frage: "<Test> " + game };
    const html = ui.button(game,input);
    assert(!html.includes("<Test>"));
    const b = { dataset:{ai:String(i)}, classList:{contains:()=>false} };
    ui.bind({querySelectorAll:()=>[b]});
    b.onclick();
    assert(copies[i].includes(input.Frage));
    assert(/^https:\/\/[^?#]+$/.test(links[i]));
    assert(!links[i].includes("Test"));
  }
  assert(copies[2].includes("Ja oder Nein"));
}
