// node tests/jagd-nachschuss.js
require("../js/jagd.js");
const J = globalThis.S10Jagd;
function check(ok, label) { if (!ok) throw Error(label); }
function game(rounds = 12, fox = 38) {
  const s = { players: ["a","b"].map(id => ({ id, connected: true })) };
  check(J.start(s, {free:true, rounds}), "Start");
  const hide = { murmel:[12,13,14,21], gams:[6,7,8], hirsch:[75,76], fuchs:[fox] };
  for (const id of ["a","b"]) check(J.apply(s,id,{type:"jgHide",hide}), "Versteck");
  return s;
}
const fire = (s,id,i) => J.apply(s,id,{type:"jgShoot", round:s.jagd.round, i});
{
  const s = game(1);
  check(fire(s,"b",38) && !fire(s,"b",0), "Fuchs beendet Zug");
  check(fire(s,"a",12) && s.jagd.step === "play", "Letzte Runde wartet");
  check(!fire(s,"a",12) && !fire(s,"a",22) && !fire(s,"a",76), "Keine Wiederholung, Diagonale oder Fernschüsse");
  check(!J.apply(s,"a",{type:"jgScout",i:13}), "Kein Hochsitz im Nachschuss");
  check(fire(s,"a",13) && fire(s,"a",14), "Trefferserie");
  check(J.publicState(s).follow.a.includes(21) && fire(s,"a",21), "Nachbar des ersten Treffers");
  check(s.jagd.step === "final" && s.jagd.pts.a === 8 && s.jagd.pts.b === 5 && s.jagd.last.length === 5, "Endstand");
}
{
  const s = game();
  check(fire(s,"a",12) && fire(s,"a",11) && !fire(s,"a",13), "Fehlschuss beendet Zug");
  check(fire(s,"b",0) && s.jagd.round === 2, "Neue Runde");
  check(fire(s,"a",13) && fire(s,"a",21) && fire(s,"a",14), "Treffer früherer Runde");
  check(!fire(s,"a",6), "Erlegen beendet Zug");
}
{
  const s = game(12,10);
  check(fire(s,"a",12) && fire(s,"a",11) && s.jagd.shots.b[11].r === "track" && !fire(s,"a",10), "Spur beendet Zug");
  check(fire(s,"b",8) && !fire(s,"b",9) && fire(s,"b",7) && fire(s,"b",6), "Kein Zeilenumbruch");
}
