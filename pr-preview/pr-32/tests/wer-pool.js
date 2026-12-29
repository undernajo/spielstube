// node tests/wer-pool.js
require("../js/logic.js");
require("../js/wer.js");
require("../js/querbeet.js");
require("../data/wer-data.js");
const W = globalThis.S10Wer, Q = globalThis.S10Querbeet, people = globalThis.SCHLAU10_WER;
function check(condition, message) { if (!condition) throw Error(message); }
const names = new Map();
for (const p of people) {
  check(p.n && p.land && p.b && p.beruf && p.f.length >= 2, p.n);
  for (const n of [p.n, ...(p.alt || [])]) {
    const key = globalThis.S10Logic.norm(n);
    check(!names.has(key) || names.get(key) === p, n);
    names.set(key, p);
  }
}
check(new Set(people.map(p => p.n)).size === people.length && people.length >= 600, "Personenpool");
for (const theme of Object.keys(W.THEMES)) {
  const [easy, normal, hard] = ["leicht", "normal", "alle"].map(level => W.pool(theme, level));
  check(easy.length < normal.length && normal.length < hard.length, theme);
  check(easy.every(i => normal.includes(i)) && normal.every(i => hard.includes(i)), theme);
}
for (const [level, expected] of [["leicht", "leicht"], ["gemischt", "normal"], ["profi", "alle"]]) {
  check(Q.stageOpts("wer", "alle", level).level === expected, level);
}
const normal = W.pool("mix", "normal").map(i => people[i]);
for (const [land, job] of [["Argentinien","Fußballspieler"], ["Deutschland","Formel-1-Fahrer"], ["Deutschland","Politikerin"], ["Italien","Sänger"], ["USA","Schauspieler"]]) {
  check(normal.filter(p => p.land.startsWith(land) && p.beruf === job && !p.tot).length >= 5, job);
}
function start(opts) {
  const s = { players: ["a","b"].map(id => ({ id, connected: true })) };
  check(W.start(s, opts), "Start");
  return s;
}
const fresh = start({ avoid: normal.slice(2).map(p => p.n) }).wer;
check(fresh.opts.level === "normal" && fresh.used.every(i => normal.slice(0,2).includes(people[i])), "Ungespielte zuerst");
for (const [target, text, hit] of [["Claude Monet","Manet",false], ["Claude Monet","Monet",true], ["Michael Schumacher","Schumacher",false], ["Michael Schumacher","Schumi",true], ["Ángel Di María","Di Maria",true]]) {
  const s = start({ask:"tippen"}), st = s.wer, id = st.turn;
  st.who[id] = people.findIndex(p => p.n === target);
  check(W.apply(s,id,{type:"wbGuess",text,move:st.move}), text);
  check(hit ? !!st.solved[id] : st.step === "judge", target + " / " + text);
}
