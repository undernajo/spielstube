// node tests/ki.js
const { strict: assert } = require("node:assert");
const fs = require("node:fs");
const code = fs.readFileSync(__dirname + "/../js/ki.js", "utf8");
const params = { ChatGPT: "prompt", Gemini: null, "Gemini (AI Studio)": "prompt", Claude: "q", Perplexity: "q" };
for (const direct of [true,false]) for (const [provider,param] of Object.entries(params)) {
  const w = {}, links = [], copies = [];
  const doc = { createElement: () => ({ click() { links.push(this.href); } }) };
  Function("window","document","navigator","localStorage",code)(w,doc,
    {clipboard:{writeText(t) { copies.push(t); return Promise.resolve(); }}}, {getItem:()=>JSON.stringify({name:provider,direct})});
  const ui = w.S10AI.controls();
  for (const [i,game] of ["slf","frage","wer"].entries()) {
    const input = { Frage: "<Test> Südtirol & #?+% " + game };
    const html = ui.button(game,input);
    assert(!html.includes("<Test>"));
    const b = { dataset:{ai:String(i)}, classList:{contains:()=>false} };
    ui.bind({querySelectorAll:()=>[b]});
    b.onclick();
    assert(copies[i].includes(input.Frage));
    const [base,query] = links[i].split("?");
    assert(base.startsWith("https://"));
    if (direct && param) {
      assert(query.startsWith(param + "="));
      assert(decodeURIComponent(query.slice(param.length+1)) === copies[i]);
      assert(!query.includes("#") && !query.includes("&"));
    } else assert(query === undefined);
  }
  assert(copies[2].includes("Ja oder Nein"));

  // Jede neue Inhaltsprüfung verwendet denselben Anbieter, keine Änderung der Wertung,
  // kein HTML aus Spielerdaten und einen eigenen, zum Spiel passenden Auftrag.
  for (const [j,game] of ["zehn","muenz","wand","kurios","hl","schaetzen","hinweis","umriss","geo","oben","land","auktion","duell","wer"].entries()) {
    const input = { Lösung: "<Test> & #?+% " + game };
    const html = ui.check(game,input);
    assert(html.includes("KI prüfen lassen") && !html.includes("<Test>"));
    const b = { dataset:{ai:String(j+3)}, classList:{contains:()=>false} };
    ui.bind({querySelectorAll:()=>[b]});
    b.onclick();
    const prompt = copies[j+3];
    assert(prompt.includes(input.Lösung) && prompt.includes("Quellen") && !prompt.startsWith("undefined"));
    const [base,query] = links[j+3].split("?");
    assert(base.startsWith("https://"));
    if (direct && param) assert(decodeURIComponent(query.slice(param.length+1)) === prompt);
    else assert(query === undefined);
  }
  assert(ui.check("hl", { Werte: [1,2] }, true).includes("Letzte Auflösung prüfen"));
}
