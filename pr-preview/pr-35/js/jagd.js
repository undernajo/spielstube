// Auf der Jagd – Spiellogik (läuft beim Gastgeber). Jeder versteckt sein Wild im eigenen Revier,
// dann schießen alle reihum mit Nachschüssen ins Revier des Nachbarn (im Kreis: jeder jagt bei genau einem).
//
// Regeln:
//  1. Revier 9 × 9, Gelände für alle gleich. Wild: Fuchs 1 Feld (überall), Hirschpaar 2 (Wald), Gamsrudel 3 (Fels),
//     Murmeltier-Kolonie 4 (Wiese). Formen frei, aber zusammenhängend; verschiedene Tiere berühren sich nicht.
//  2. Schuss: Treffer / 🐾 Fuchsspur (der Fuchs steht direkt daneben) / nichts – sofort aufgelöst und für alle sichtbar.
//  3. Hochsitz: einmal pro Partie, kostet keinen Schuss – 3 × 3 beobachten (nur man selbst sieht das Ergebnis).
//  4. Punkte: jeder Treffer +1, wer ein Tier fertig macht, erlegt es (+ Bonus je Tier). Ende nach der Rundenzahl (kurz 12,
//     lang 20; „ganze Jagd“ ohne Grenze) oder sobald
//     jemand das Revier seines Nachbarn leergejagt hat (am Ende dieser Runde). Meiste Punkte gewinnt;
//     in der ganzen Jagd ist das immer, wer alles erlegt hat – dort zählen Anzeige und Plätze die getroffenen Tierfelder.
(function (root) {
  // ---------- Revier ----------
  // Jagdgebiete (je 9 × 9, für alle Jäger einer Partie gleich): g Wiese, w Wald, f Fels
  const MAPS = {
    hochalm: { name: "Hochalm", desc: "oben Fels, in der Mitte Almwiesen, unten Wald",
      rows: ["fffffgfff", "fffggggff", "ffgggggff", "gggwwgggf", "ggwwwwggf", "wwwwggwww", "wwgggggww", "gggggwwgg", "ggwwwgfff"] },
    laerchenwald: { name: "Lärchenwald", desc: "dichter Wald mit Lichtungen, Felsen am Rand",
      rows: ["wwwwgwwff", "wwwggwfff", "wwgggwwff", "wgggwwwwf", "wwgwwwggw", "fwwwwgggw", "ffwwwwgww", "fwwgwwwww", "wwgggwwww"] },
    kar: { name: "Dolomitenkar", desc: "weites Felskar mit Geröll, unten Wiesen und Wald",
      rows: ["fffffffff", "ffgfffgff", "fgggfgggf", "ffgffggff", "wfffffffw", "wwfggggww", "wwggwggww", "wgggwwggw", "wwgwwwgww"] },
    bergwiesen: { name: "Bergwiesen", desc: "weite Almwiesen mit Waldinseln, Fels in den Ecken",
      rows: ["ggggfffgg", "gggggffgg", "ggwgggggg", "gwwwggggw", "ggwgggwww", "gggggggwg", "fggwggggg", "ffgwwgggg", "fffgwwggf"] },
  };
  const N = 9, CELLS = N * N;
  Object.values(MAPS).forEach((m) => { m.T = m.rows.join("").split(""); });
  const mapOf = (m) => MAPS[m] || MAPS.hochalm;
  const terrain = (m) => mapOf(m).T;
  const MAP_LIST = Object.entries(MAPS).map(([id, m]) => ({ id, name: m.name, desc: m.desc }));
  const NAMES = { g: "Wiese", w: "Wald", f: "Fels" };
  const rc = (i) => [Math.floor(i / N), i % N], at = (r, c) => r * N + c;
  const nb4 = (i) => { const [r, c] = rc(i), o = []; if (r) o.push(i - N); if (r < N - 1) o.push(i + N); if (c) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };
  const area3 = (center) => { const [r, c] = rc(center), o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) o.push(at(rr, cc)); } return o; };

  // ---------- Wild ----------
  // kill: Bonus fürs Erlegen (kleine Tiere sind schwerer zu finden)
  const ANIMALS = [
    { id: "fuchs", name: "Fuchs", terr: null, len: 1, kill: 4 },
    { id: "hirsch", name: "Hirschpaar", terr: "w", len: 2, kill: 2 },
    { id: "gams", name: "Gamsrudel", terr: "f", len: 3, kill: 3 },
    { id: "murmel", name: "Murmeltier-Kolonie", terr: "g", len: 4, kill: 4 },
  ];
  const HIT = 1;
  // ganze Jagd: bis jemand alles Wild seines Nachbarn erlegt hat (spätestens nach 81 Runden ist jedes Revier leer)
  const LENGTHS = { kurz: { name: "Kurze Jagd", rounds: 12, desc: "12 Runden" }, normal: { name: "Lange Jagd", rounds: 20, desc: "20 Runden" },
    ganz: { name: "Ganze Jagd", rounds: CELLS, open: true, desc: "bis einer alles Wild seines Nachbarn erlegt hat" } };

  const connected = (cells) => { if (!cells.length) return true; const seen = new Set([cells[0]]), q = [cells[0]];
    while (q.length) { const i = q.pop(); for (const j of nb4(i)) if (cells.includes(j) && !seen.has(j)) { seen.add(j); q.push(j); } } return seen.size === cells.length; };
  // passt das Tier hierhin? Gelände, zusammenhängend, kein anderes Tier auf oder direkt neben den Feldern
  function fits(a, cells, occupied, m) {
    const T = terrain(m);
    if (!Array.isArray(cells) || cells.length !== a.len || new Set(cells).size !== cells.length || !connected(cells)) return false;
    for (const i of cells) {
      if (!Number.isInteger(i) || i < 0 || i >= CELLS) return false;
      if (a.terr && T[i] !== a.terr) return false;
      if (occupied.has(i) || nb4(i).some((j) => occupied.has(j) && !cells.includes(j))) return false;
    }
    return true;
  }
  // alle möglichen Verstecke eines Tiers (zusammenhängende Formen auf passendem Gelände), einmal berechnet
  const PLACE = {};
  function allPlacements(a, m) {
    const key = (MAPS[m] ? m : "hochalm") + ":" + a.id, T = terrain(m);
    if (PLACE[key]) return PLACE[key];
    const ok = (i) => !a.terr || T[i] === a.terr, seen = new Set(), out = [];
    const grow = (cells) => { const key = cells.slice().sort((x, y) => x - y).join(","); if (seen.has(key)) return; seen.add(key);
      if (cells.length === a.len) { out.push(cells.slice().sort((x, y) => x - y)); return; }
      for (const i of cells) for (const j of nb4(i)) if (ok(j) && !cells.includes(j)) grow(cells.concat(j)); };
    for (let i = 0; i < CELLS; i++) if (ok(i)) grow([i]);
    return (PLACE[key] = out);
  }
  function validHide(h, m) {
    if (!h || typeof h !== "object") return false;
    const occ = new Set();
    for (const a of ANIMALS.slice().sort((x, y) => y.len - x.len)) {
      if (!fits(a, h[a.id], occ, m)) return false;
      h[a.id].forEach((i) => occ.add(i));
    }
    return true;
  }
  function randomHide(m) {
    for (let tries = 0; tries < 500; tries++) {
      const occ = new Set(), hide = {};
      let ok = true;
      for (const a of ANIMALS.slice().sort((x, y) => y.len - x.len)) {
        const opts = allPlacements(a, m).filter((c) => fits(a, c, occ, m));
        if (!opts.length) { ok = false; break; }
        const c = opts[Math.floor(Math.random() * opts.length)]; hide[a.id] = c.slice(); c.forEach((i) => occ.add(i));
      }
      if (ok) return hide;
    }
    return null;
  }
  const ownerOf = (hide, i) => (hide ? Object.keys(hide).find((k) => hide[k].includes(i)) || null : null);
  // Schussergebnis: Treffer / Fuchsspur (nur der Fuchs hinterlässt Spuren) / nichts
  const resolveShot = (hide, i) => (ownerOf(hide, i) ? "hit" : nb4(i).some((j) => ownerOf(hide, j) === "fuchs") ? "track" : "miss");

  // ---------- Ablauf ----------
  function start(s, opts) {
    opts = opts || {};
    const length = LENGTHS[opts.length] ? opts.length : "normal";
    // Jagdgebiet: fest gewählt oder „zufall“ (bei „Nochmal jagen“ wird dann neu gelost)
    const mapChoice = opts.map === "zufall" || MAPS[opts.map] ? opts.map : "hochalm";
    const map = mapChoice === "zufall" ? Object.keys(MAPS)[Math.floor(Math.random() * Object.keys(MAPS).length)] : mapChoice;
    const seats = s.players.filter((p) => p.connected && !p.paused).map((p) => p.id);
    if (seats.length < 2) return false;
    s.game = "jagd"; s.phase = "jagd";
    s.cardIdx = null; s.pending = null; s.undo = null; s.undoReq = null; s.winners = null;
    // Kreis: jeder jagt im Revier des nächsten (Anna → Berta → Chris → Anna); zu zweit jagt man beim anderen
    const target = Object.fromEntries(seats.map((id, k) => [id, seats[(k + 1) % seats.length]]));
    // Querbeet (free): eigene Rundenzahl möglich, sonst gilt die Länge
    const rounds = opts.free && Number.isInteger(opts.rounds) && opts.rounds > 0 && opts.rounds <= CELLS ? opts.rounds : LENGTHS[length].rounds;
    s.jagd = { opts: { length, map: mapChoice }, free: !!opts.free, map, rounds, round: 0, seats, target, step: "hide", hide: {}, ready: {}, cleared: [], cur: [],
      shots: Object.fromEntries(seats.map((id) => [id, {}])), pick: {}, scout: {}, pts: Object.fromEntries(seats.map((id) => [id, 0])),
      kills: [], last: [], news: [], endReason: "", winners: null };
    s.players.forEach((p) => { p.waiting = false; p.status = "active"; });
    return true;
  }
  const isOpen = (st) => !!LENGTHS[st.opts.length].open && st.rounds === CELLS; // ganze Jagd: keine Rundengrenze
  // Was den Stand bestimmt: in der ganzen Jagd die getroffenen Tierfelder (von FIELDS), sonst die Punkte.
  // Am Sieger ändert das nichts: Wer alles erlegt hat, hat als Einziger alle Felder und zugleich die Höchstzahl an Punkten.
  const FIELDS = ANIMALS.reduce((n, a) => n + a.len, 0);
  const standing = (st) => (isOpen(st) ? Object.fromEntries(st.seats.map((id) => [id, Object.values(st.shots[st.target[id]] || {}).filter((x) => x.r === "hit").length])) : st.pts);
  const activeSeats = (s) => s.jagd.seats.filter((id) => (s.players.find((p) => p.id === id) || {}).connected);
  const killed = (st, t, a) => st.kills.some((k) => k.t === t && k.a === a);
  const hasWild = (st, t) => ANIMALS.some((a) => !killed(st, t, a.id));

  function finish(s, reason) {
    const st = s.jagd;
    st.turn = null; st.step = "review"; st.resultReady = []; st.endReason = reason; st.pick = {};
    const best = Math.max(...st.seats.map((id) => st.pts[id] || 0));
    st.winners = st.seats.filter((id) => (st.pts[id] || 0) === best);
  }
  // Schuss sofort auflösen (jedes Revier hat nur einen Schützen – das Ergebnis verrät niemandem etwas):
  // Treffer +1, ist das Tier damit ganz getroffen, ist es erlegt (+ Bonus)
  function shoot(s, pid, t, i) {
    const st = s.jagd, r = resolveShot(st.hide[t], i);
    st.shots[t][i] = { r, by: [pid], round: st.round };
    if (r === "hit") st.pts[pid] = (st.pts[pid] || 0) + HIT;
    st.cur.push({ by: pid, t, i, r });
    const a = ANIMALS.find((x) => (st.hide[t][x.id] || []).includes(i));
    if (a && !killed(st, t, a.id) && st.hide[t][a.id].every((c) => st.shots[t][c] && st.shots[t][c].r === "hit")) {
      st.pts[pid] = (st.pts[pid] || 0) + a.kill;
      st.kills.push({ t, a: a.id, cells: st.hide[t][a.id].slice(), by: [pid], round: st.round });
      st.news.push({ round: st.round, t, a: a.id, by: [pid], pts: a.kill + HIT });
    }
  }
  // Nach einem Teiltreffer zählen alle bereits getroffenen Felder desselben Tiers.
  function followUp(st, t, i) {
    const id = ownerOf(st.hide[t], i);
    if (!id || killed(st, t, id)) return null;
    const hits = st.hide[t][id].filter(c => st.shots[t][c]);
    return [...new Set(hits.flatMap(nb4).filter(c => !st.shots[t][c]))];
  }
  // Runde abschließen, wenn alle Züge beendet sind.
  function endRound(s) {
    const st = s.jagd;
    st.follow = {}; st.last = st.cur; st.cur = []; st.pick = {};
    st.cleared = st.seats.filter((pid) => !hasWild(st, st.target[pid])); // wer das Revier seines Nachbarn leergejagt hat
    if (st.cleared.length) return finish(s, "leer");
    if (st.round >= st.rounds) return finish(s, "runden");
    st.round++;
  }
  function tick(s) {
    if (s.phase !== "jagd" || !s.jagd) return false;
    const st = s.jagd, act = activeSeats(s);
    if (!act.length) return false;
    if (st.step === "review") {
      if (!act.every(id => st.resultReady.includes(id))) return false;
      st.step = "final";
      return true;
    }
    if (st.step === "hide" && act.every((id) => st.ready[id])) {
      // wer (getrennt) noch nicht versteckt hat, bekommt ein zufälliges Versteck
      st.seats.forEach((id) => { if (!st.hide[id]) { st.hide[id] = randomHide(st.map); st.ready[id] = true; } });
      const first = st.seats.indexOf(act[Math.floor(Math.random() * act.length)]);
      st.order = st.seats.slice(first).concat(st.seats.slice(0, first));
      st.step = "play"; st.round = 1;
    }
    if (st.step !== "play") return false;
    // Abgemeldete Plätze überspringen, ohne bei Wiederkehr den laufenden Zug zu unterbrechen.
    const order = st.order || st.seats;
    const available = id => act.includes(id) && !st.pick[id] && canShoot(st, id);
    const previous = st.turn;
    const next = order.slice(Math.max(0, order.indexOf(previous))).find(available);
    if (next != null) {
      st.turn = next;
      return previous !== next;
    }
    endRound(s);
    if (st.step === "play") st.turn = order.find(available);
    return true;
  }
  // geschossen wird nur im Revier des Nachbarn (solange dort noch Wild ist)
  const canShoot = (st, pid) => hasWild(st, st.target[pid]);
  const validTarget = (st, pid, t, i) => t === st.target[pid] && hasWild(st, t) && Number.isInteger(i) && i >= 0 && i < CELLS;

  function apply(s, pid, a, host = false) {
    if (!a || typeof a !== "object" || !s.jagd) return false;
    const st = s.jagd, seated = st.seats.includes(pid);
    switch (a.type) {
      case "jgHide": {
        if (st.step !== "hide" || !seated || st.ready[pid]) return false;
        const h = {};
        for (const an of ANIMALS) h[an.id] = Array.isArray(a.hide && a.hide[an.id]) ? a.hide[an.id].map(Number) : null;
        if (!validHide(h, st.map)) return false;
        st.hide[pid] = h; st.ready[pid] = true;
        tick(s); return true;
      }
      case "jgShoot": {
        if (st.step !== "play" || !seated || st.turn !== pid || st.pick[pid] || a.round !== st.round) return false;
        const t = st.target[pid], i = Number(a.i);
        if (!validTarget(st, pid, t, i) || st.shots[t][i]) return false;
        const follow = st.follow || (st.follow = {});
        if (follow[pid] && !follow[pid].includes(i)) return false;
        shoot(s, pid, t, i);
        const next = followUp(st, t, i);
        if (next && next.length) follow[pid] = next;
        else {
          delete follow[pid];
          st.pick[pid] = { t, i };
        }
        tick(s); return true;
      }
      case "jgScout": { // Hochsitz: kostet keinen Schuss, Ergebnis nur für den Spieler selbst
        if (st.step !== "play" || !seated || st.turn !== pid || a.round !== st.round || st.scout[pid] || st.pick[pid] || (st.follow && st.follow[pid])) return false;
        const t = st.target[pid], c = Number(a.i);
        if (!validTarget(st, pid, t, c)) return false;
        const cells = area3(c).filter((i) => !st.shots[t][i]);
        const seen = {}, res = {}; // seen: Feld → gesichtetes Tier
        cells.forEach((i) => { const o = ownerOf(st.hide[t], i); if (o) seen[i] = o; else res[i] = resolveShot(st.hide[t], i); });
        st.scout[pid] = { t, center: c, cells, seen, res, round: st.round };
        return true;
      }
      case "jgReady":
        if (st.step !== "review" || !activeSeats(s).includes(pid) || st.resultReady.includes(pid)) return false;
        st.resultReady.push(pid);
        tick(s);
        return true;
      case "jgResults":
        if (!host || st.step !== "review") return false;
        st.step = "final";
        return true;
      case "jgRestart":
        if (st.step !== "final") return false;
        return start(s, st.opts);
    }
    return false;
  }

  // ---------- Was alle sehen dürfen (keine Verstecke!) ----------
  function publicState(s) {
    const st = s.jagd;
    if (!st) return null;
    return {
      step: st.step, turn: st.turn ?? null, round: st.round, rounds: isOpen(st) ? null : st.rounds, open: isOpen(st), standing: standing(st), seats: st.seats, target: st.target, cleared: st.cleared || [], ready: Object.keys(st.ready), picked: Object.keys(st.pick), follow: st.follow || {},
      shots: st.shots, kills: st.kills, pts: st.pts, last: st.last, cur: st.cur || [], news: st.news.slice(-8), scoutUsed: Object.keys(st.scout),
      left: Object.fromEntries(st.seats.map((t) => [t, ANIMALS.filter((a) => !killed(st, t, a.id)).map((a) => a.id)])),
      endReason: st.endReason, winners: st.winners, lengthName: st.free && !isOpen(st) ? `${st.rounds} Runden` : LENGTHS[st.opts.length].name, map: st.map, mapName: mapOf(st.map).name,
      // am Ende alle Verstecke aufdecken
      resultReady: st.step === "review" ? activeSeats(s).filter(id => st.resultReady.includes(id)) : [],
      resultTotal: st.step === "review" ? activeSeats(s).length : 0,
      reveal: st.step === "review" || st.step === "final" ? st.hide : null,
    };
  }
  // ---------- Was nur der Spieler selbst sieht ----------
  function privateState(s, pid) {
    const st = s.jagd;
    if (!st || !st.seats.includes(pid)) return null;
    return { jagd: true, hide: st.hide[pid] || null, scout: st.scout[pid] || null, pick: st.pick[pid] || null, round: st.round };
  }

  root.S10Jagd = { start, apply, tick, publicState, privateState, MAPS, MAP_LIST, terrain, N, NAMES, ANIMALS, HIT, FIELDS, standing, LENGTHS, nb4, area3, connected, fits, allPlacements, randomHide, validHide, ownerOf };
})(typeof window !== "undefined" ? window : globalThis);
