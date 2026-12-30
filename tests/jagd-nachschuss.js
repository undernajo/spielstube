// node tests/jagd-nachschuss.js
require("../js/jagd.js");
const J = globalThis.S10Jagd;
function check(ok, label) { if (!ok) throw Error(label); }
function game(rounds = 12, fox = 38, ids = ["a","b"]) {
  const s = { players: ids.map(id => ({ id, connected: true })) };
  check(J.start(s, {free:true, rounds}), "Start");
  const hide = { murmel:[12,13,14,21], gams:[6,7,8], hirsch:[75,76], fuchs:[fox] };
  for (const id of ids) check(J.apply(s,id,{type:"jgHide",hide}), "Versteck");
  return s;
}
const fire = (s,id,i) => J.apply(s,id,{type:"jgShoot", round:s.jagd.round, i});
{
  const s = game(1), [b,a] = s.jagd.order;
  check(fire(s,b,38) && !fire(s,b,0), "Fuchs beendet Zug");
  check(fire(s,a,12) && s.jagd.step === "play", "Letzte Runde wartet");
  check(!fire(s,a,12) && !fire(s,a,22) && !fire(s,a,76), "Keine Wiederholung, Diagonale oder Fernschüsse");
  check(!J.apply(s,a,{type:"jgScout",round:1,i:13}), "Kein Hochsitz im Nachschuss");
  check(fire(s,a,13) && fire(s,a,14), "Trefferserie");
  check(J.publicState(s).follow[a].includes(21) && fire(s,a,21), "Nachbar des ersten Treffers");
  check(J.publicState(s).reveal && !fire(s,a,0), "Reviere sichtbar und gesperrt");
  check(!J.apply(s,b,{type:"jgResults"},false), "Gast darf nicht überspringen");
  check(s.jagd.step === "review" && s.jagd.pts[a] === 8 && s.jagd.pts[b] === 5 && s.jagd.last.length === 5, "Endstand");
  check(J.apply(s,a,{type:"jgResults"},true) && s.jagd.step === "final", "Gastgeber zeigt Ergebnis");
}
{
  const s = game(), [a,b] = s.jagd.order;
  check(fire(s,a,12) && fire(s,a,11) && !fire(s,a,13), "Fehlschuss beendet Zug");
  check(fire(s,b,0) && s.jagd.round === 2, "Neue Runde");
  check(fire(s,a,13) && fire(s,a,21) && fire(s,a,14), "Treffer früherer Runde");
  check(!fire(s,a,6), "Erlegen beendet Zug");
}
{
  const s = game(12,10), [a,b] = s.jagd.order;
  check(fire(s,a,12) && fire(s,a,11) && s.jagd.shots[b][11].r === "track" && !fire(s,a,10), "Spur beendet Zug");
  check(fire(s,b,8) && !fire(s,b,9) && fire(s,b,7) && fire(s,b,6), "Kein Zeilenumbruch");
}

{
  const s = game(12,38,["a","b","c"]), [a,b,c] = s.jagd.order;
  const scout = id => J.apply(s,id,{type:"jgScout",round:1,i:30});
  check(J.publicState(s).turn === a && !fire(s,b,0) && !scout(c), "Nur der Startspieler darf handeln");
  check(scout(a) && fire(s,a,75) && !fire(s,b,1) && fire(s,a,76), "Hochsitz und Nachschuss");
  check(s.jagd.turn === b && fire(s,b,0) && fire(s,c,0), "Reihum");
  check(s.jagd.turn === a && s.jagd.round === 2 && !fire(s,c,1), "Kein Doppelzug");
  s.players.find(p => p.id === a).connected = false;
  check(J.tick(s) && s.jagd.turn === b, "Getrennten Spieler überspringen");
  s.players.find(p => p.id === a).connected = true;
  check(!J.tick(s) && s.jagd.turn === b, "Rückkehr unterbricht keinen Zug");
}
{
  const s = game(), [a,b] = s.jagd.order;
  for (const cells of [[12,13,14,21],[6,7,8],[75,76],[38]]) {
    for (const i of cells) check(fire(s,a,i), "Revier leeren");
    check(s.jagd.step === "play" && s.jagd.turn === b, "Letzter Zug bleibt erhalten");
    for (const i of cells) check(fire(s,b,i), "Gleichziehen");
  }
  check(s.jagd.step === "review" && s.jagd.round === 4 && s.jagd.winners.length === 2, "Geteilter Sieg");
}

for (const disconnect of [false, true]) {
  const s = game(1), [a,b] = s.jagd.order;
  const ready = id => J.apply(s,id,{type:"jgReady"},id === a);
  check(!ready(a) && fire(s,a,0) && fire(s,b,0), "Erst nach der Jagd bereit");
  check(!ready("viewer") && ready(a) && !ready(a), "Nur einmal pro Mitspieler");
  check(s.jagd.step === "review" && J.publicState(s).resultReady.length === 1, "Auf die anderen warten");
  if (disconnect) {
    s.players.find(p => p.id === b).connected = false;
    check(J.tick(s), "Getrennte Spieler überspringen");
  } else check(ready(b), "Alle bereit");
  check(s.jagd.step === "final" && !ready(b), "Gemeinsam zum Ergebnis");
}

// Etappe im Stubenturnier: ohne Rundengrenze, bis einer alles Wild seines Nachbarn erlegt hat
{
  require("../js/querbeet.js");
  const opts = globalThis.S10Querbeet.stageOpts("jagd", "mix", "gemischt");
  const s = { players: ["a","b"].map(id => ({ id, connected: true })) };
  check(J.start(s, {...opts, map:"hochalm", free:true}), "Start der Etappe");
  const hide = { murmel:[12,13,14,21], gams:[6,7,8], hirsch:[75,76], fuchs:[38] };
  for (const id of ["a","b"]) check(J.apply(s,id,{type:"jgHide",hide}), "Versteck");
  const [a,b] = s.jagd.order, wild = Object.values(hide).flat();
  const pub = J.publicState(s);
  check(pub.rounds === null && pub.lengthName === "Ganze Jagd", "Keine Rundengrenze angezeigt");
  const leer = Array.from({length:81}, (_,i) => i).filter(i => !wild.includes(i));
  for (let k = 0; k < 25; k++) check(fire(s,a,leer[k]) && fire(s,b,leer[k]), "Fehlschüsse");
  check(s.jagd.step === "play" && s.jagd.round === 26, "Läuft über 12 und 20 Runden hinaus");
  for (const cells of [[12,13,14,21],[6,7,8],[75,76],[38]]) {
    check(s.jagd.step === "play", "Noch Wild übrig");
    for (const i of cells) check(fire(s,a,i), "Wild erlegen");
    check(fire(s,b,leer[30 + s.jagd.round - 26]), "Runde zu Ende");
  }
  check(s.jagd.step === "review" && s.jagd.endReason === "leer" && s.jagd.winners.join() === a, "Ende, wenn alles erlegt ist");
}

// Ganze Jagd: Der Stand sind die getroffenen Tierfelder; mit Rundenzahl bleiben es die Punkte
{
  const hide = { murmel:[12,13,14,21], gams:[6,7,8], hirsch:[75,76], fuchs:[38] };
  const s = { players: ["a","b","c"].map(id => ({ id, connected: true })) };
  check(J.start(s, {length:"ganz", map:"hochalm"}), "Start ganze Jagd");
  for (const id of ["a","b","c"]) check(J.apply(s,id,{type:"jgHide",hide}), "Versteck");
  const [a,b,c] = s.jagd.order;
  check(fire(s,a,38), "Fuchs: 1 Treffer, 5 Punkte");
  for (const i of [12,13,14]) check(fire(s,b,i), "3 Treffer, 3 Punkte");
  check(fire(s,b,22) && fire(s,c,0), "Runde zu Ende");
  const pub = J.publicState(s);
  check(pub.open && pub.standing[a] === 1 && pub.standing[b] === 3 && pub.standing[c] === 0 && pub.pts[a] === 5, "Treffer statt Punkte");
  check(J.FIELDS === 10, "10 Tierfelder");
  const k = game(12), [x] = k.jagd.order;
  fire(k,x,38);
  check(!J.publicState(k).open && J.publicState(k).standing[x] === 5, "Mit Rundenzahl zählen Punkte");
}
