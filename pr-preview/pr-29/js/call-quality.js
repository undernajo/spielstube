// Pro Gegenstelle ein Regler. Die Fenstergröße bleibt die Obergrenze.
(function (root) {
  const levels = ["low", "small", "big", "stage"];
  function create() {
    let cap = 3, previous, stable = 0, stalled = 0, broken = 0, retries = 0, retryAt = 0;
    const quality = size => size === "closed" ? size : levels[Math.min(cap, levels.indexOf(size))];
    function reset() { previous = null; stable = stalled = broken = 0; }
    // Ein Messfenster dauert drei Sekunden. Erst nach fünf guten Fenstern hochstufen.
    function sample(size, state, report, now) {
      const down = state === "failed" || state === "disconnected";
      broken = down ? broken + 1 : 0;
      const video = size !== "closed";
      const current = new Map();
      let loss = false, slow = false, progress = false, comparable = false, audioLevel = 0;
      for (const r of report) {
        if (r.type !== "inbound-rtp") continue;
        const key = r.id, old = previous && previous.get(key);
        current.set(key, r);
        if (r.kind === "audio") audioLevel = Math.max(audioLevel, r.audioLevel || 0);
        if (!old || r.packetsReceived < old.packetsReceived) continue;
        const lost = Math.max(0, (r.packetsLost || 0) - (old.packetsLost || 0));
        const total = lost + r.packetsReceived - old.packetsReceived;
        if (total > 20 && lost / total > 0.05) loss = true;
        if (video && r.kind === "video") {
          comparable = true;
          if ((r.framesDecoded ?? r.packetsReceived) > (old.framesDecoded ?? old.packetsReceived)) progress = true;
          if (r.framesPerSecond != null && r.framesPerSecond < 6) slow = true;
        }
      }
      stalled = previous && video && state === "connected" && !progress ? stalled + 1 : 0;
      previous = current;
      const weak = down || loss || slow || stalled >= 2;
      if (weak && video) {
        cap = Math.max(0, levels.indexOf(quality(size)) - 1);
        stable = 0;
      } else if (video && comparable && progress && state === "connected") {
        if (++stable >= 5) { cap = Math.min(3, cap + 1); stable = retries = 0; }
      } else stable = 0;
      // Kein Neuaufbau bei absichtlich pausiertem Video. Bei wiederholten Fehlern Abstand erhöhen.
      const retry = (broken >= 3 || stalled >= 4) && now >= retryAt;
      if (retry) {
        retryAt = now + Math.min(120000, 15000 * 2 ** retries++);
        reset();
      }
      return { weak, retry, audioLevel };
    }
    return { quality, sample, reset };
  }
  root.S10CallQuality = { create };
})(typeof window !== "undefined" ? window : globalThis);
