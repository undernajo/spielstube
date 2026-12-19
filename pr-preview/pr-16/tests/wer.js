// node tests/wer.js
require("../js/wer.js");
require("../js/querbeet.js");
const W = globalThis.S10Wer;
globalThis.SCHLAU10_WER = ["Anna", "Bert", "Clara", "David"].map(n => ({ n, f: [] }));
require("../js/logic.js");
function check(value) { if (!value) throw Error("Nachzug bei Wer bin ich?"); }
function play(n, end, moves) {
  const s = { players: Array.from({ length: n }, (_, i) => ({ id: String(i), connected: true })) };
  check(W.start(s, { end }));
  const st = s.wer;
  st.order = st.seats.slice();
  st.turn = "0";
  const send = (id, type, data) => check(W.apply(s, id, { type, move: st.move, ...data }));
  for (const [id, action] of moves) {
    check(st.turn === id);
    const others = st.seats.filter(x => x !== id);
    if (action === "hit") send(id, "wbGuess", { text: globalThis.SCHLAU10_WER[st.who[id]].n });
    else if (action === "drop") { s.players[Number(id)].connected = false; check(W.tick(s)); }
    else if (action === "pass") send(id, "wbGiveUp");
    else if (action === "ja" || action === "nein") {
      for (const x of others) send(x, "wbAnswer", { v: action });
    } else {
      send(id, "wbGuess", { loud: true });
      send(others[0], "wbJudge", { ok: action === "correct" });
    }
  }
  check(st.step === "final");
  return W.publicState(s).ranking.filter(x => x.at === 1).map(x => x.id).join();
}
check(play(2, undefined, [["0","hit"],["1","ja"],["1","correct"]]) === "0,1");
for (const miss of ["nein","wrong","drop","pass"]) check(play(2, "erster", [["0","correct"],["1",miss]]) === "0");
check(play(2, "erster", [["0","nein"],["1","hit"]]) === "1");
check(play(4, "erster", [["0","wrong"],["1","hit"],["2","nein"],["3","hit"]]) === "1,3");
check(play(3, "alle", [["0","hit"],["1","wrong"],["2","hit"],["1","hit"]]) === "0,2");
const result = globalThis.S10Querbeet.placePoints({ a: 1, b: 1, c: 0 }, ["a","b","c"]);
check(result.a.pts === 2 && result.b.pts === 2 && result.c.pts === 0);

function checkReroll() {
  const s = { players: ["a","b"].map(id => ({ id, connected: true })) };
  check(W.start(s, {ask:"tippen"}));
  const target = s.wer.turn, other = s.wer.seats.find(id => id !== target);
  const action = { type:"wbReroll", target, revision:0 };
  const old = s.wer.who[target];
  check(!W.apply(s, target, action));
  check(W.apply(s, other, action));
  check(old !== s.wer.who[target] && !W.privateState(s,target).persons[target]);
  check(!W.apply(s, other, action));
  check(W.apply(s, target, {type:"wbAsk", move:s.wer.move, text:"Lebe ich noch?"}));
  check(!W.publicState(s).rerollable.includes(target));
  check(!W.apply(s, other, {...action, revision:1}));
}
checkReroll();
