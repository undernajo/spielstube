// node tests/slf-kategorien.js
require("../js/slf.js");
require("../js/querbeet.js");
const J = globalThis.S10Slf, Q = globalThis.S10Querbeet;
function check(v) { if (!v) throw Error("Kategorien im Stubenturnier"); }
check(new Set(J.POOL).size === J.POOL.length && !J.POOL.includes("Erfindung"));
check(Q.stageOpts("slf","suedtirol","gemischt").preset === "suedtirol");
for (const theme of ["welt","alle"]) {
  const opts = Q.stageOpts("slf",theme,"gemischt");
  check(!opts.classics && opts.preset === "zufall");
  for (let i=0; i<100; i++) {
    const s = {players:[{id:"a",connected:true},{id:"b",connected:true}]};
    J.start(s,{...opts,free:true},0);
    const first = s.slf.cats.slice();
    J.tick(s,200000); J.tick(s,204000);
    for(let k=0;k<6;k++) J.apply(s,"a",{type:"slfNext"},true,205000);
    check(s.slf.round === 2 && first.length === 6 && s.slf.cats.length === 6);
    check(new Set(first.concat(s.slf.cats)).size === 12);
  }
}
