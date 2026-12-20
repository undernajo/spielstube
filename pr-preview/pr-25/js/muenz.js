// „Wer wagt, gewinnt“ – Spiellogik (läuft beim Gastgeber, testbar in Node). Zustand in s.muenz.
// Alle starten mit 50 Münzen. Pro Frage wird zuerst nur die Kategorie gezeigt; alle setzen verdeckt und gleichzeitig
// (Pflichteinsatz 5 bis 20 Münzen, bei Rückstand bis 50; wer weniger als 5 hat, setzt alles). Dann kommt die Frage, alle tippen ihre Antwort verdeckt ein
// (unscharfer Abgleich wie bei der Fragewand; Zweifelsfälle kann der Gastgeber bei der Auflösung als richtig werten).
// Richtig = Einsatz verdoppelt (+Einsatz), falsch = Einsatz weg. Wer auf 0 fällt, bekommt eine Trostmünze.
// Zum Schluss die Masterfrage (Schätzfrage mit vier Zahlen): Jeder verteilt ALLE seine Münzen auf die vier Antworten
// und behält nur, was auf der richtigen liegt. Wer am Ende die meisten Münzen hat, gewinnt.
// Fragen: eigener Pool in data/muenz-data.js (jede Frage mit eigener Kategorie, kurze Antwort mit Schreibvarianten);
// Eigene Masterfragen und Schwierigkeitsstufen in data/muenz-data.js.
(function (root) {
  const START = 50;
  const BET_MIN = 5, BASE_MAX = 20;
  // Je 20 Münzen Rückstand steigt das Limit um 10, höchstens auf 50.
  function betRange(st, id) {
    const coins = st.coins[id] || 0;
    const gap = Math.max(...st.seats.map((seat) => st.coins[seat])) - coins;
    const limit = BASE_MAX + 10 * Math.min(3, Math.floor(gap / 20));
    return { lo: Math.min(BET_MIN, coins), hi: Math.min(limit, coins), gap };
  }
  const SIZES = { "6": { name: "Kurz (6 Fragen + Masterfrage)", n: 6 }, "8": { name: "Mittel (8 Fragen + Masterfrage)", n: 8 }, "10": { name: "Lang (10 Fragen + Masterfrage)", n: 10 } };
  const data = () => root.SCHLAU10_MUENZ || [];
  const masters = () => root.SCHLAU10_MUENZ_MASTER || [];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const active = (s, id) => { const p = s.players.find((x) => x.id === id); return !!(p && p.connected && !p.paused); };

  // Bei umformulierten Fragen bleibt der bisherige Schlüssel erhalten (Verlauf und laufende Partien).
  const keyOf = (q) => q.key || q.t;
  // Alle Fragen nach Kategorie
  function pool() {
    const out = {};
    data().forEach((q) => { if (q.t && q.a) (out[q.k] = out[q.k] || []).push(keyOf(q)); });
    return out;
  }
  // Zahlen als einzelne Zahl oder Zahlwort (mit sinnvoller Einheit), niemals als Teil
  // einer beliebigen Zeichenkette. Das normale Text-Matching entfernt Satzzeichen,
  // sodass z.B. "2,44" sonst fälschlich wie "244" aussehen würde.
  function numberMatches(q, text, L) {
    const raw = String(text).trim().toLowerCase().replace(/\s+/g, " ");
    const want = Number(q.a);
    if ((q.alt || []).some(x => String(x).trim().toLowerCase() === raw)) return true;
    const validNumber = /^(?:-?(?:\d+|\d{1,3}(?:[ .'’]\d{3})+)(?:[,.]\d+)?|[a-zäöüß]+)$/i;
    const check = (part, factor) => {
      part = part.trim().replace(/’/g, "'");
      return validNumber.test(part) && L.parseNumCandidates(part)
        .some(v => Math.abs(v * factor - want) < 1e-8);
    };
    if (check(raw, 1)) return true;
    const units = q.u || {};
    for (const [unit, factor] of Object.entries(units)) {
      if (raw.endsWith(unit) && check(raw.slice(0, -unit.length), factor)) return true;
      if ((unit === "€" || unit === "$") && raw.startsWith(unit) && check(raw.slice(1), factor)) return true;
    }
    return false;
  }
  // Kleine Tippfehler bei Text, Umlaute und zugelassene Schreibvarianten zählen.
  function matches(q, text) {
    const L = root.S10Logic;
    if (!L || !text || !String(text).trim()) return false;
    if (/^\d+$/.test(String(q.a).trim())) return numberMatches(q, text, L);
    // Einzelne ausdrücklich erlaubte Symbole (z.B. ♭) überstehen die Textnormalisierung nicht.
    if ([q.a, ...(q.alt || [])].some(x => String(x).trim() === String(text).trim())) return true;
    // Bei sehr ähnlichen, aber sachlich verschiedenen Begriffen (Ostermontag/Ostersonntag)
    // nur ausdrücklich erlaubte Schreibvarianten automatisch erkennen.
    if (q.strict) {
      const given = L.norm(text);
      return !!given && [q.a, ...(q.alt || [])].some(x => L.norm(x) === given);
    }
    return L.textMatches(q.a, text, q.alt || [], false);
  }
  const qOf = (key) => { const q = data().find((x) => keyOf(x) === key || x.t === key) || (root.SCHLAU10_MUENZ_ARCHIV || []).find((x) => keyOf(x) === key) || data()[0]; return { cat: { ico: q.i || "❓", name: q.k }, q }; };

  // Drei unterschiedliche Abstände aus dem eigenen Antwortpool der Frage.
  function masterPatterns(row) {
    const [, value, , , alternatives] = row;
    const allowed = new Set([value, ...alternatives]);
    const higher = alternatives.filter(x => x > value).sort((a, b) => a - b);
    const patterns = [];
    // Ein Muster ist nur fair, wenn es mit jeder der vier Lösungspositionen funktioniert.
    for (const [i, a] of higher.entries()) {
      for (let j = i + 1; j < higher.length; j++) {
        const b = higher[j];
        for (const c of higher.slice(j + 1)) {
          if (new Set([a - value, b - a, c - b]).size !== 3) continue;
          const values = [value, a, b, c];
          const options = values.map(anchor => values.map(x => x - anchor + value));
          if (options.every(list => list.every(x => allowed.has(x)))) patterns.push(options);
        }
      }
    }
    return patterns;
  }

  function masterFrom(row) {
    const [t, , unit] = row;
    const pattern = pick(masterPatterns(row));
    if (!pattern) throw new Error("Keine passenden Masterantworten für: " + t);
    // Unabhängig vom Muster ziehen, damit auch die Abstände keine Position bevorzugen.
    const right = Math.floor(Math.random() * 4);
    return { t, unit, year: unit === "", opts: pattern[right], right };
  }

  function start(s, opts) {
    opts = opts || {};
    const seats = s.players.filter((p) => p.connected && !p.paused).map((p) => p.id);
    const P = pool();
    if (seats.length < 2 || !Object.keys(P).length || !masters().length) return false;
    const size = SIZES[String(opts.size)] ? String(opts.size) : "8";
    // Stubenturnier: feste Zahl (per) und Thema (suedtirol = Südtirol-Fragen zuerst, welt = ohne Südtirol)
    const per = Math.max(1, Math.min(20, Math.floor(Number(opts.per) || 0)));
    const n = opts.per ? per : SIZES[size].n, avoid = new Set(opts.avoid || []);
    const theme = opts.theme === "suedtirol" || opts.theme === "welt" ? opts.theme : null;
    // Gleichmäßig verteilte Stichprobe mit zufälligem Start. So kommen auch bei
    // vier Fragen im Mittel 20 / 50 / 25 / 5 Prozent der vier Stufen vor.
    const offset = Math.random();
    const levels = Array.from({ length: n }, (_, i) => {
      const x = (i + offset) / n;
      return x < 0.20 ? 1 : x < 0.70 ? 2 : x < 0.95 ? 3 : 4;
    });
    const all = shuffle(data().filter((q) => theme !== "welt" || !q.st));
    const qs = [], used = new Set();
    // Seltene Stufen zuerst reservieren, danach die Spielreihenfolge mischen.
    for (const level of levels.sort((a, b) => b - a)) {
      if (!all.length) break;
      // Priorität: Thema, ungespielt, passende Stufe, neue Kategorie.
      const cost = (q) => (theme === "suedtirol" && !q.st ? 32 : 0)
        + ((avoid.has(keyOf(q)) || avoid.has(q.t)) ? 16 : 0) + 2 * Math.abs(q.d - level) + Number(used.has(q.k));
      let best = 0;
      for (let i = 1; i < all.length; i++) if (cost(all[i]) < cost(all[best])) best = i;
      const [q] = all.splice(best, 1);
      qs.push(keyOf(q));
      used.add(q.k);
    }
    shuffle(qs);
    const fit = masters().filter((row) => !theme || !!row[3] === (theme === "suedtirol"));
    const master = pick(fit.length ? fit : masters());
    s.game = "muenz"; s.phase = "muenz";
    s.cardIdx = null; s.pending = null; s.undo = null; s.undoReq = null; s.winners = null;
    s.muenz = { opts: { size, ...(opts.per ? { per: n } : {}), ...(theme ? { theme } : {}) }, seats, start: START, coins: Object.fromEntries(seats.map((id) => [id, START])),
      qs, idx: 0, step: "bet", bets: {}, picks: {}, last: null, history: [],
      master: masterFrom(master), dist: {}, mres: null, move: 0, winners: null };
    s.players.forEach((p) => { p.waiting = false; p.status = "active"; });
    return true;
  }

  const need = (s) => s.muenz.seats.filter((id) => active(s, id));
  const cur = (st) => qOf(st.qs[st.idx]);

  // alle (anwesenden) fertig? Dann weiter – Fehlende setzen den Mindesteinsatz, antworten nicht bzw. verteilen gleichmäßig
  function check(s, force) {
    const st = s.muenz;
    if (st.step === "bet" && (force || need(s).every((id) => id in st.bets))) {
      st.seats.forEach((id) => { if (!(id in st.bets)) st.bets[id] = betRange(st, id).lo; });
      st.step = "answer"; st.move++; return true;
    }
    if (st.step === "answer" && (force || need(s).every((id) => id in st.picks))) { resolve(s); return true; }
    if (st.step === "master" && (force || need(s).every((id) => id in st.dist))) { resolveMaster(s); return true; }
    return false;
  }
  function resolve(s) {
    const st = s.muenz, { q } = cur(st), res = {};
    st.seats.forEach((id) => {
      const bet = st.bets[id] || 0, p = st.picks[id] || null, ok = !!(p && p.ok);
      res[id] = { bet, given: p ? p.text : null, ok, auto: ok, before: st.coins[id] };
      score(st, id, res[id]);
    });
    st.last = { idx: st.idx, a: q.a, res };
    st.history.push({ key: st.qs[st.idx], res });
    st.step = "reveal"; st.move++;
  }
  // Münzen nach einer Frage: richtig +Einsatz, falsch −Einsatz, bei 0 eine Trostmünze
  function score(st, id, r) {
    const n = r.before + (r.ok ? r.bet : -r.bet);
    r.trost = n <= 0; r.after = r.trost ? 1 : n; st.coins[id] = r.after;
  }
  function resolveMaster(s) {
    const st = s.muenz, m = st.master, res = {};
    st.seats.forEach((id) => {
      let d = st.dist[id];
      if (!d) { const c = st.coins[id], b = Math.floor(c / 4); d = [0, 1, 2, 3].map((i) => b + (i < c - 4 * b ? 1 : 0)); st.dist[id] = d; }
      res[id] = { before: st.coins[id], dist: d.slice(), after: d[m.right] };
      st.coins[id] = d[m.right];
    });
    st.mres = res; st.step = "mreveal"; st.move++;
  }
  function finish(s) {
    const st = s.muenz, top = Math.max(...st.seats.map((id) => st.coins[id]));
    st.winners = st.seats.filter((id) => st.coins[id] === top); s.winners = st.winners;
    st.step = "final"; st.move++;
  }

  function apply(s, pid, a, isHost) {
    const st = s.muenz;
    if (!st || !a) return false;
    const seated = st.seats.includes(pid);
    switch (a.type) {
      case "mzBet": { // Einsatz: ganze Münzen bis zum persönlichen Limit (bzw. alles, wenn weniger da ist); einmal abgegeben, gilt er
        const amt = Math.round(Number(a.amt));
        if (st.step !== "bet" || Number(a.k) !== st.idx || !seated || pid in st.bets) return false;
        const r = betRange(st, pid);
        if (!(amt >= r.lo && amt <= r.hi)) return false;
        st.bets[pid] = amt; st.move++; check(s); return true;
      }
      case "mzAnswer": { // eingetippte Antwort (a.pass: „Weiß ich nicht“); einmal abgegeben, gilt sie
        const text = a.pass ? "" : String(a.text || "").trim().slice(0, 80);
        if (st.step !== "answer" || Number(a.k) !== st.idx || !seated || pid in st.picks || (!text && !a.pass)) return false;
        st.picks[pid] = { text, ok: !!text && matches(cur(st).q, text) }; st.move++; check(s); return true;
      }
      case "mzJudge": { // Gastgeber: eine Antwort bei der Auflösung doch als richtig (oder wieder als falsch) werten
        const r = st.last && st.last.res[a.id];
        if (!isHost || st.step !== "reveal" || Number(a.k) !== st.idx || !r || r.given == null || r.auto) return false;
        r.ok = !!a.ok; r.judged = r.ok; score(st, a.id, r);
        st.history[st.history.length - 1].res = st.last.res; st.move++; return true;
      }
      case "mzNext": { // nach der Auflösung: nächste Frage oder Masterfrage
        if (st.step !== "reveal" || Number(a.k) !== st.idx || (!seated && !isHost)) return false;
        st.idx++; st.bets = {}; st.picks = {}; st.move++;
        st.step = st.idx >= st.qs.length ? "master" : "bet";
        return true;
      }
      case "mzMaster": { // Verteilung auf die vier Antworten: ganze Münzen, zusammen genau alles
        const d = Array.isArray(a.dist) ? a.dist.map((x) => Math.round(Number(x))) : null;
        if (st.step !== "master" || !seated || pid in st.dist || !d || d.length !== 4 || d.some((x) => !(x >= 0))) return false;
        if (d.reduce((x, y) => x + y, 0) !== st.coins[pid]) return false;
        st.dist[pid] = d; st.move++; check(s); return true;
      }
      case "mzFinish":
        if (st.step !== "mreveal" || (!seated && !isHost)) return false;
        finish(s); return true;
      case "mzSkip": // Gastgeber: nicht auf Fehlende warten
        if (!isHost || !["bet", "answer", "master"].includes(st.step)) return false;
        return check(s, true);
    }
    return false;
  }
  // z. B. jemand ist gegangen oder pausiert: dann nicht mehr auf ihn warten
  function tick(s) { return !!(s.phase === "muenz" && s.muenz && check(s)); }

  // Eigener Einsatz, eigene Antwort und Verteilung – bis zur Auflösung nur für einen selbst
  function privateState(s, id) {
    const st = s.muenz;
    if (!st || !st.seats.includes(id)) return null;
    return { mz: true, idx: st.idx, step: st.step, bet: id in st.bets ? st.bets[id] : null, pick: id in st.picks ? st.picks[id].text : null, dist: st.dist[id] ? st.dist[id].slice() : null };
  }
  function publicState(s) {
    const st = s.muenz;
    if (!st) return null;
    const q = st.idx < st.qs.length ? cur(st) : null, m = st.master, inMaster = ["master", "mreveal", "final"].includes(st.step);
    return {
      step: st.step, move: st.move, seats: st.seats.slice(), idx: st.idx, total: st.qs.length, start: st.start,
      coins: { ...st.coins }, need: need(s),
      betDone: Object.keys(st.bets), pickDone: Object.keys(st.picks), distDone: Object.keys(st.dist),
      // Kategorie sofort, die Frage erst nach dem Setzen
      cat: q && !inMaster ? { ico: st.step === "reveal" ? q.cat.ico : "❓", name: q.cat.name } : null,
      q: q && !inMaster && st.step !== "bet" ? { t: q.q.t } : null,
      last: st.step === "reveal" ? st.last : null,
      master: inMaster ? { t: m.t, unit: m.unit, year: m.year, opts: m.opts.slice(), right: st.step === "master" ? null : m.right } : null,
      mres: st.step === "master" ? null : st.mres,
      history: st.step === "final" ? st.history.map((h) => ({ cat: qOf(h.key).cat.ico, res: h.res })) : null,
      winners: st.winners,
    };
  }
  const usedKeys = (st) => st.qs.slice(0, st.step === "bet" ? st.idx : st.idx + 1);

  root.S10Muenz = { start, apply, tick, publicState, privateState, usedKeys, SIZES, START, BET_MIN, BASE_MAX, betRange, masterPatterns, masterFrom, pool, keyOf, matches };
})(typeof window !== "undefined" ? window : globalThis);
