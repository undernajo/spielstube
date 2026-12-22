// node tests/slf-paare.js
require("../js/logic.js");
require("../js/slf.js");
const J = globalThis.S10Slf;
function check(v) { if (!v) throw Error("Doppelwertung"); }
function game(words) {
  const s = { players: words.map((_,i) => ({id:String(i), connected:true})) };
  J.start(s,{free:true,rounds:1},0);
  s.slf.letter = words[0][0].toUpperCase();
  s.slf.cats = ["Test","Weiter"];
  words.forEach((word,i) => { s.slf.drafts[i] = {Test:word}; });
  J.tick(s,200000); J.tick(s,204000);
  return s;
}
const pair = {type:"slfPair", round:1, ci:0, left:"0", right:"1", same:false};
const points = s => Object.values(J.publicState(s,205000).roundPoints).join(",");
const act = (s,a) => J.apply(s,"0",a,true,205000);
const s = game(["malen","mahlen"]);
check(points(s) === "5,5");
check(!J.apply(s,"1",pair,false,205000));
act(s,{type:"slfReady"});
check(act(s,pair) && points(s) === "10,10" && !s.slf.ready["0"]);
check(act(s,{...pair,same:true}) && points(s) === "5,5");
act(s,pair);
const vote = {type:"slfVote",pid:"1",cat:"Test"};
const wrongLetter = game(["malen","lesen"]);
check(points(wrongLetter) === "20,-10");
check(act(wrongLetter,vote) && points(wrongLetter) === "10,10");
check(points(game(["malen",""])) === "20,0");
check(act(s,vote) && points(s) === "20,-10" && !act(s,{...pair,same:true}));
check(act(s,vote) && points(s) === "10,10");
act(s,{type:"slfNext"});
check(!act(s,{...pair,same:true}));
act(s,{type:"slfNext"});
check(s.slf.total["0"] === 10 && s.slf.total["1"] === 10);
const three = game(["USA","United States of America","Uruguay"]);
check(points(three) === "10,10,10");
check(act(three,{...pair,same:true}) && points(three) === "5,5,10");
