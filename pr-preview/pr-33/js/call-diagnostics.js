// Nur ausgewählte Messwerte speichern. Keine Rohstatistiken, Geräte- oder Verbindungskennungen im Bericht.
(function (root) {
  function create() {
    let rows = [], sequence = 0, peers = new Map(), previous = new WeakMap();
    const finite = Number.isFinite;
    const trim = now => { rows = rows.filter(r => now - r.time <= 60000).slice(-600); };
    function record(id, pc, stats, size, result, paused, now = Date.now()) {
      if (!peers.has(id)) peers.set(id, ++sequence);
      const old = previous.get(pc) || {}, next = {};
      const row = { time: now, peer: peers.get(id), state: pc.connectionState, size,
        weak: result.weak, retry: result.retry, paused };
      let pair;
      stats?.forEach(r => {
        if (r.type === "transport" && r.selectedCandidatePairId) pair = stats.get(r.selectedCandidatePairId);
        if (r.type !== "inbound-rtp" || !["audio", "video"].includes(r.kind)) return;
        const k = r.kind, last = old[k];
        next[k] = { ssrc: r.ssrc, received: r.packetsReceived, lost: r.packetsLost,
          frames: r.framesDecoded, freezes: r.freezeCount, concealed: r.concealedSamples, samples: r.totalSamplesReceived };
        if (finite(r.jitter)) row[k + "Jitter"] = Math.round(r.jitter * 1000);
        if (k === "video" && size !== "closed" && finite(r.framesPerSecond)) row.fps = Math.round(r.framesPerSecond);
        if (!last || last.ssrc !== r.ssrc) return;
        const received = r.packetsReceived - last.received, lost = Math.max(0, r.packetsLost - last.lost);
        if (received >= 0 && received + lost > 0) row[k + "Loss"] = Math.round(1000 * lost / (received + lost)) / 10;
        if (k === "video" && size !== "closed" && old.visible) {
          if (finite(last.frames) && r.framesDecoded === last.frames) row.fps = 0;
          if (r.freezeCount > last.freezes) row.freezes = r.freezeCount - last.freezes;
        }
        if (k === "audio" && r.totalSamplesReceived > last.samples && r.concealedSamples >= last.concealed)
          row.concealed = Math.round(1000 * (r.concealedSamples-last.concealed)/(r.totalSamplesReceived-last.samples))/10;
      });
      next.visible = size !== "closed";
      previous.set(pc, next);
      if (finite(pair?.currentRoundTripTime)) row.rtt = Math.round(pair.currentRoundTripTime * 1000);
      rows.push(row);
      trim(now);
    }
    function report(symptoms, now = Date.now()) {
      trim(now);
      const ua = root.navigator?.userAgent || "";
      const browser = ua.match(/(?:Edg|Firefox|Chrome|CriOS)\/\d+/g)?.pop() || (/Safari/.test(ua) ? "Safari" : "unbekannt");
      const os = /Android|iPhone|iPad|Macintosh|Windows|Linux/.exec(ua)?.[0] || "unbekannt";
      const lines = ["Bitte analysiere den Videoanruf der Spielstube (undernajo/spielstube). Welche Ursachen passen zu den Messwerten, was bleibt offen und was sollten wir als Nächstes testen?",
        "Beobachtet: " + (symptoms.join(", ") || "nicht angegeben"),
        "Empfang auf diesem Gerät: " + browser + " / " + os + ". Proben der letzten 60 s, etwa alle 3 s. Fehlende Werte sind unbekannt. closed = Bild absichtlich pausiert, aus oder Tab im Hintergrund."];
      if (!rows.length) lines.push("Keine aktuellen Empfangsmesswerte vorhanden.");
      for (const peer of new Set(rows.map(r => r.peer))) {
        const a = rows.filter(r => r.peer === peer);
        const metrics = [["audioLoss","Paketverlust Audio","%"],["videoLoss","Paketverlust Video","%"],["audioJitter","Audio-Jitter","ms"],["videoJitter","Video-Jitter","ms"],["concealed","ersetzte Audioproben","%"],["rtt","RTT","ms"],["fps","Bilder/s",""]];
        const values = [];
        for (const [key,label,unit] of metrics) {
          const nums = a.map(r => r[key]).filter(finite);
          if (nums.length) values.push(label+" "+(Math.min(...nums) === Math.max(...nums) ? nums[0] : Math.min(...nums)+"–"+Math.max(...nums))+unit);
        }
        lines.push("Gegenstelle "+peer+" ("+a.length+(a.length === 1 ? " Probe): " : " Proben): ")+values.join(", "),
          "Bildstopps laut Browser: "+a.reduce((n,r)=>n+(r.freezes||0),0)+" gemeldet. Angeforderte Stufen: "+a.map(r=>r.size).filter((q,i)=>!i||q!==a[i-1].size).join(" → "));
        const events = a.filter(r => r.retry || r.weak || r.paused || r.state !== "connected" || r.fps === 0 || r.freezes);
        lines.push("Auffällige Proben: "+(events.map(r => "vor "+Math.round((now-r.time)/1000)+"s "+[r.state,r.weak&&"schwach",r.paused&&"Player pausiert",r.fps===0&&"0 fps",r.freezes&&"Bildstopp",r.retry&&"Neuaufbau angefordert"].filter(Boolean).join(" ")).join(", ") || "keine"));
      }
      return lines.join("\n");
    }
    function clear() { rows = []; sequence = 0; peers.clear(); previous = new WeakMap(); }
    return { record, report, clear, trim };
  }
  root.S10CallDiagnostics = { create };
})(typeof window !== "undefined" ? window : globalThis);
