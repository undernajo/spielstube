// node tests/call-quality.js
require("../js/call-quality.js");
const create = globalThis.S10CallQuality.create;
function check(value, label) { if (!value) throw Error(label); }
function stream() {
  const ctrl = create();
  let time = 0, frames = 0, lost = 0;
  function step({ size = "stage", freeze = false, loss = 0, state = "connected" } = {}) {
    time += 3000;
    if (!freeze) frames += 30;
    lost += loss;
    return ctrl.sample(size, state, [
      {id:"a", type:"inbound-rtp", kind:"audio", packetsReceived:time/30, packetsLost:lost, audioLevel:0.1},
      {id:"v", type:"inbound-rtp", kind:"video", packetsReceived:frames, framesDecoded:frames, framesPerSecond:freeze ? 0 : 10}
    ], time);
  }
  return {ctrl, step};
}
{
  const {ctrl, step} = stream();
  check(step().audioLevel === 0.1, "Mikrofonpegel");
  for (const q of ["big","small","low"]) {
    check(step({loss:10}).weak && ctrl.quality("stage") === q, "Stufenweise reduzieren");
  }
  check(ctrl.quality("closed") === "closed", "Zugeklappt bleibt aus");
  check(create().quality("stage") === "stage", "Andere Verbindung bleibt unbeeinflusst");
  for (let i=0; i<4; i++) step();
  check(ctrl.quality("stage") === "low", "Keine zu frühe Erhöhung");
  for (let i=0; i<11; i++) step();
  check(ctrl.quality("stage") === "stage" && ctrl.quality("small") === "small", "Erholung und Obergrenze");
}
{
  const {ctrl, step} = stream();
  step();
  for (let i=0; i<3; i++) check(!step({freeze:true}).retry, "Kurze Pause");
  check(step({freeze:true}).retry, "Standbild");
  ctrl.reset();
  for (let i=0; i<4; i++) check(!step({freeze:true}).retry, "Wartezeit vor neuem Versuch");
  for (let i=0; i<20; i++) check(!step({size:"closed",freeze:true}).retry, "Nur Ton");
}
{
  const {step} = stream();
  check(!step({state:"disconnected"}).retry && !step().retry, "Kurze Unterbrechung");
  for (let i=0; i<3; i++) check(step({state:"failed"}).retry === (i===2), "Verbindungsabbruch");
}
