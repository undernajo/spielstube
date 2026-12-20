// node tests/call-diagnostics.js
require("../js/call-diagnostics.js");
const d = globalThis.S10CallDiagnostics.create();
const pc = {connectionState:"connected", label:"Geheimname"};
function check(value) { if (!value) throw Error("Anrufdiagnose"); }
function sample(time, packetsReceived, packetsLost, retry) {
  const stats = new Map([
    ["a", {type:"inbound-rtp",kind:"audio",ssrc:987654,packetsReceived,packetsLost,jitter:0.018}],
    ["v", {type:"inbound-rtp",kind:"video",framesDecoded:1,framesPerSecond:12,deviceId:"Geheim-ID"}],
    ["t", {type:"transport",selectedCandidatePairId:"p"}],
    ["p", {type:"candidate-pair",currentRoundTripTime:0.125,address:"192.168.1.1"}]
  ]);
  d.record("Geheimname",pc,stats,"small",{weak:retry,retry},false,time);
}
sample(0,100,0,false);
sample(3000,190,10,true);
const text = d.report(["Ton abgehackt"],3000);
check(["Ton abgehackt","10%","18ms","125ms","0 fps","Neuaufbau angefordert"].every(v=>text.includes(v)));
check(!/Geheim|987654|192\.168/.test(text));
check(d.report([],61000).includes("1 Probe"));
check(d.report([],64000).includes("Keine aktuellen"));
sample(65000,210,10,false);
d.clear();
check(d.report([],66000).includes("Keine aktuellen"));
