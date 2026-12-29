// „Wer bin ich?“ – Spiellogik (läuft beim Gastgeber, testbar in Node). Zustand in s.wer.
// Jeder bekommt geheim eine Person. Alle anderen sehen sie samt Steckbrief (privat verschickt, wie Handkarten),
// nur man selbst nicht. Reihum stellt man Ja/Nein-Fragen über sich, die anderen antworten Ja / Nein / Weiß nicht.
//  - Mehrheit Ja (oder unklar): man darf weiterfragen. Mehrheit Nein: der Nächste ist dran.
//  - Wer dran ist, kann statt einer Frage raten. Erkennt das Spiel den Namen nicht, entscheiden die anderen.
//  - Falsch geraten: der Nächste ist dran. Aufgeben ist möglich (die Person wird aufgedeckt).
//  - Fragen laut (Videoanruf oder am selben Tisch, Standard): wer dran ist, fragt einfach laut; die erste Antwort per Knopf
//    öffnet die Frage. Auf dem Notizzettel kann jeder beliebig viele eigene Notizen festhalten. Raten geht ebenfalls laut.
//  - Neue Person: solange jemand noch keine Frage gestellt hat, können die anderen ihm eine neue Person losen
//    (z. B. wenn sie glauben, er kennt sie nicht). Die alte kommt in dieser Partie nicht wieder.
//  - Nach dem ersten Treffer wird die laufende Runde zu Ende gespielt. Alle Treffer dieser Runde teilen Platz 1.
(function (root) {
  const THEMES = {
    mix: { name: "Bunt gemischt", desc: "echte Menschen und Figuren", ok: () => true },
    echt: { name: "Nur echte Menschen", desc: "Promis aus Musik, Sport, Film, Geschichte …", ok: (p) => !p.fik },
    suedtirol: { name: "Südtirol & Alpen", desc: "Leute aus Südtirol, Tirol, Österreich, der Schweiz", ok: (p) => !!p.st },
    figuren: { name: "Erfundene Figuren", desc: "aus Märchen, Büchern, Filmen, Comics", ok: (p) => !!p.fik },
  };
  const HINTS = { aus: { name: "Nichts verraten" }, bereich: { name: "Bereich verraten (z. B. „Sport“)" } };
  const MODES = { laut: { name: "Laut fragen – im Videoanruf oder am selben Tisch" }, tippen: { name: "Fragen eintippen" } };
  const ENDS = { alle: { name: "Bis alle ihre Person erraten haben" }, erster: { name: "Erster Treffer mit Nachzug" } };
  const ANSWERS = ["ja", "nein", "egal"];
  const data = () => root.SCHLAU10_WER || [];
  const L = () => root.S10Logic;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const LEVELS = {
    leicht: { name: "Leicht – sehr bekannte Namen" },
    normal: { name: "Normal – erweiterte Auswahl" },
    alle: { name: "Schwer – alle Namen" },
  };
  // Ein exakter Name hat Vorrang vor Tippfehlertoleranz (z. B. Monet / Manet).
  function matchesPerson(p, t) {
    if (!L().textMatches(p.n, t, p.alt, false)) return false;
    const key = L().norm(t);
    const exact = q => [q.n, ...(q.alt || [])].some(v => L().norm(v) === key);
    return exact(p) || !data().some(exact);
  }
  const pool = (theme, level) => data().map((p, i) => i).filter((i) => (THEMES[theme] || THEMES.mix).ok(data()[i]) && (level === "alle" || (!data()[i].sch && (level !== "leicht" || !data()[i].mittel))));

  function start(s, opts) {
    opts = opts || {};
    const seats = s.players.filter((p) => p.connected && !p.paused).map((p) => p.id);
    if (seats.length < 2) return false;
    const theme = THEMES[opts.theme] ? opts.theme : "mix", hint = HINTS[opts.hint] ? opts.hint : "aus", end = ENDS[opts.end] ? opts.end : "erster", ask = MODES[opts.ask] ? opts.ask : "laut", level = LEVELS[opts.level] ? opts.level : "normal";
    const avoid = new Set(opts.avoid || []), all = pool(theme, level);
    if (all.length < seats.length) return false;
    const fresh = shuffle(all.filter((i) => !avoid.has(data()[i].n))), old = shuffle(all.filter((i) => avoid.has(data()[i].n)));
    const picks = [...fresh, ...old].slice(0, seats.length), who = {};
    seats.forEach((id, k) => { who[id] = picks[k]; });
    s.game = "wer"; s.phase = "wer";
    s.cardIdx = null; s.pending = null; s.undo = null; s.undoReq = null; s.winners = null;
    // id: Kennung dieser Partie, daran merkt die Ansicht, dass ein neues Spiel begonnen hat (und leert die Eingabefelder)
    s.wer = { id: Math.random().toString(36).slice(2, 10), opts: { theme, hint, end, ask, level }, seats, avoid: [...avoid], used: picks.slice(), rr: {}, order: shuffle(seats.slice()), who, turn: null, step: "ask", move: 0,
      q: null, guess: null, last: null, solved: {}, solvedN: 0, catchUp: false, qn: Object.fromEntries(seats.map((id) => [id, 0])), log: Object.fromEntries(seats.map((id) => [id, []])) };
    s.wer.turn = s.wer.order[0];
    s.players.forEach((p) => { p.waiting = false; p.status = "active"; });
    return true;
  }

  const open = (st) => st.order.filter((id) => !st.solved[id]);
  const connectedIds = (s) => new Set(s.players.filter((p) => p.connected).map((p) => p.id));
  // wer antworten soll: alle anderen am Tisch, die verbunden sind (auch wer schon fertig ist)
  const answerers = (s) => { const st = s.wer, c = connectedIds(s); return st.seats.filter((id) => id !== st.turn && c.has(id)); };

  function nextTurn(s) {
    const st = s.wer;
    st.q = null; st.guess = null; st.move++;
    // Nur die noch ausstehenden Züge der laufenden Runde, kein neuer Umlauf.
    const i = st.order.indexOf(st.turn);
    const connected = connectedIds(s);
    const remaining = st.order.slice(i + 1).filter(id => !st.solved[id] && connected.has(id));
    if (st.catchUp && !remaining.length) st.catchUp = false;
    const next = remaining[0] ?? open(st).find(id => connected.has(id));
    if (!next || (st.opts.end === "erster" && st.solvedN && !st.catchUp)) {
      st.step = "final"; st.turn = null; return;
    }
    st.turn = next;
    st.step = "ask";
  }
  function solve(s, id, gaveUp) {
    const st = s.wer;
    if (!gaveUp) {
      st.solvedN++;
      if (st.solvedN === 1) st.catchUp = true;
    }
    st.solved[id] = { at: gaveUp ? 0 : st.catchUp ? 1 : st.solvedN, q: st.qn[id], gaveUp: !!gaveUp };
  }
  // Fragen auswerten: Mehrheit der Ja- und Nein-Stimmen („Weiß nicht“ zählt nicht)
  function resolve(s) {
    const st = s.wer, a = st.q.answers, tally = { ja: 0, nein: 0, egal: 0 };
    Object.values(a).forEach((v) => { tally[v]++; });
    const res = tally.ja > tally.nein ? "ja" : tally.nein > tally.ja ? "nein" : "unklar";
    st.qn[st.turn]++;
    const text = st.q.text, loud = !text;
    st.log[st.turn].push({ t: text, r: res, tally, loud, nr: st.log[st.turn].filter((x) => !x.n).length + 1 });
    st.last = { kind: "q", by: st.turn, text, r: res, tally, loud };
    if (res === "nein") nextTurn(s);
    else { st.q = null; st.step = "ask"; st.move++; }
  }

  function tick(s) {
    if (s.phase !== "wer" || !s.wer) return false;
    const st = s.wer;
    // wer dran ist, hat die Stube verlassen: weiter zum Nächsten
    const c = connectedIds(s);
    if ((st.step === "ask" || st.step === "answer" || st.step === "judge") && !c.has(st.turn) && (st.catchUp || open(st).some((id) => id !== st.turn && c.has(id)))) {
      st.last = { kind: "skip", by: st.turn }; nextTurn(s); return true;
    }
    if (st.step === "answer") { const need = answerers(s); if (need.length && need.every((id) => st.q.answers[id])) { resolve(s); return true; } }
    return false;
  }

  function apply(s, pid, a, isHost) {
    if (!a || typeof a !== "object" || !s.wer) return false;
    const st = s.wer, mine = pid === st.turn;
    if (a.type !== "wbEnd" && a.type !== "wbNote" && a.type !== "wbNoteDel" && a.type !== "wbReroll" && a.move !== st.move) return false; // veralteter Klick
    switch (a.type) {
      case "wbAsk": {
        if (st.step !== "ask" || !mine) return false;
        const t = String(a.text || "").trim().slice(0, 200);
        if (!t) return false;
        st.q = { text: t, answers: {} }; st.step = "answer"; st.move++;
        return true;
      }
      case "wbAnswer": {
        // laut gefragt: die erste Antwort öffnet die Frage (ohne neuen Zug, damit die Klicks der anderen gültig bleiben)
        if (st.step === "ask" && st.opts.ask === "laut" && !mine && st.seats.includes(pid)) { st.q = { text: "", answers: {} }; st.step = "answer"; }
        if (st.step !== "answer" || mine || !st.seats.includes(pid) || !ANSWERS.includes(a.v)) return false;
        st.q.answers[pid] = a.v;
        const need = answerers(s);
        if (need.every((id) => st.q.answers[id])) resolve(s);
        return true;
      }
      case "wbResolve": // nicht alle haben geantwortet: wer fragt (oder der Gastgeber) wertet mit den Antworten bisher aus
        if (st.step !== "answer" || (!mine && !isHost) || !Object.keys(st.q.answers).length) return false;
        resolve(s); return true;
      case "wbReroll": { // neue Person für einen anderen, solange er noch nicht gefragt hat
        const t = a.target;
        if (a.revision !== (st.rr[t] || 0) || !canReroll(st, pid, t)) return false;
        const all = pool(st.opts.theme, st.opts.level).filter((i) => !st.used.includes(i));
        if (!all.length) return false;
        const av = new Set(st.avoid), fresh = all.filter((i) => !av.has(data()[i].n)), list = fresh.length ? fresh : all;
        const i = list[Math.floor(Math.random() * list.length)];
        st.who[t] = i; st.used.push(i); st.rr[t] = (st.rr[t] || 0) + 1;
        st.last = { kind: "reroll", by: pid, for: t };
        return true;
      }
      case "wbNote": { // eigene Notiz auf den Notizzettel (jederzeit, jede Notiz eine eigene Zeile)
        const t = String(a.text || "").trim().slice(0, 120);
        if (!t || st.step === "final" || !st.seats.includes(pid) || st.log[pid].length >= 200) return false;
        st.log[pid].push({ n: t }); return true;
      }
      case "wbNoteDel": { // eigene Notiz wieder löschen
        const lg = st.log[pid], i = Number(a.i);
        if (!lg || !Number.isInteger(i) || !lg[i] || !lg[i].n) return false;
        lg.splice(i, 1); return true;
      }
      case "wbGuess": {
        if (st.step !== "ask" || !mine) return false;
        if (a.loud) { st.guess = { text: "", loud: true }; st.step = "judge"; st.move++; st.qn[pid]++; return true; } // laut geraten: die anderen entscheiden
        const t = String(a.text || "").trim().slice(0, 80);
        if (!t) return false;
        const p = data()[st.who[pid]];
        st.qn[pid]++;
        if (matchesPerson(p, t)) { st.last = { kind: "guess", by: pid, text: t, ok: true }; solve(s, pid); nextTurn(s); }
        else { st.guess = { text: t }; st.step = "judge"; st.move++; }
        return true;
      }
      case "wbJudge": { // nicht erkannt: einer der anderen entscheidet
        if (st.step !== "judge" || mine || !st.seats.includes(pid)) return false;
        const ok = !!a.ok;
        st.last = { kind: "guess", by: st.turn, text: st.guess.text, ok, judge: pid };
        st.log[st.turn].push({ t: st.guess.loud ? "laut geraten" : "Bin ich " + st.guess.text + "?", r: ok ? "ja" : "nein", guess: true, loud: !!st.guess.loud });
        st.last.loud = !!st.guess.loud;
        if (ok) solve(s, st.turn);
        nextTurn(s);
        return true;
      }
      case "wbGiveUp":
        if (st.step !== "ask" || !mine) return false;
        st.last = { kind: "giveup", by: pid };
        solve(s, pid, true); nextTurn(s);
        return true;
      case "wbEnd": // Gastgeber beendet das Spiel vorzeitig – alle Personen werden aufgedeckt
        if (!isHost || st.step === "final") return false;
        st.step = "final"; st.turn = null; st.q = null; st.guess = null; st.move++;
        return true;
    }
    return false;
  }

  // nur vor der ersten eigenen Frage und nicht mitten in einer laufenden Frage oder einem Tipp
  const canReroll = (st, pid, t) => st.step !== "final" && st.seats.includes(pid) && st.seats.includes(t) && pid !== t && !st.solved[t] && !st.qn[t] && !(t === st.turn && st.step !== "ask")
    && pool(st.opts.theme, st.opts.level).some((i) => !st.used.includes(i));
  const card = (i) => { const p = data()[i]; return p ? { n: p.n, b: p.b, g: p.g, geb: p.geb, tot: p.tot, ca: !!p.ca, fik: !!p.fik, aus: p.aus || "", land: p.land, beruf: p.beruf, par: p.par || "", f: p.f.slice(),
    k: p.k || "", sp: p.sp || "", a: (p.a || []).slice(), fam: p.fam || "", w: p.w || "", art: p.art || "", kraft: p.kraft || "", gut: p.gut || "" } : null; };
  // Personen der anderen (nie die eigene, solange sie nicht erraten ist) – nur an den jeweiligen Spieler
  function privateState(s, id) {
    const st = s.wer;
    if (!st) return null;
    const persons = {};
    st.seats.forEach((x) => { if (x !== id || st.solved[x] || st.step === "final") persons[x] = card(st.who[x]); });
    return { wer: true, move: st.move, persons };
  }

  // Platzierung: wer früher errät, ist vorn; Aufgeben und nicht Erratene danach (weniger Fragen = besser)
  function ranking(st) {
    return st.seats.map((id) => { const v = st.solved[id]; return { id, at: v && !v.gaveUp ? v.at : 0, gaveUp: !!(v && v.gaveUp), q: st.qn[id] }; })
      .sort((x, y) => ((x.at || 99) - (y.at || 99)) || (x.at ? 0 : x.q - y.q));
  }
  function publicState(s) {
    const st = s.wer;
    if (!st) return null;
    const fin = st.step === "final", revealed = {};
    st.seats.forEach((id) => { if (st.solved[id] || fin) revealed[id] = card(st.who[id]); });
    return {
      id: st.id, step: st.step, move: st.move, seats: st.seats.slice(), order: st.order.slice(), turn: st.turn, opts: { ...st.opts },
      themeName: THEMES[st.opts.theme].name, catchUp: !fin && !!st.catchUp,
      q: st.q ? { text: st.q.text, answers: { ...st.q.answers } } : null, need: st.step === "answer" || (st.step === "ask" && st.opts.ask === "laut") ? answerers(s) : [],
      guess: st.guess ? { ...st.guess } : null, last: st.last ? { ...st.last } : null,
      solved: JSON.parse(JSON.stringify(st.solved)), qn: { ...st.qn }, log: JSON.parse(JSON.stringify(st.log)), revealed,
      hints: st.opts.hint === "bereich" ? Object.fromEntries(st.seats.map((id) => [id, data()[st.who[id]].b])) : null,
      ranking: fin ? ranking(st) : null, rr: { ...st.rr },
      rerollable: st.used.length >= pool(st.opts.theme, st.opts.level).length ? [] : st.seats.filter((t) => !st.solved[t] && !st.qn[t] && !(t === st.turn && st.step !== "ask") && st.step !== "final"),
    };
  }
  const names = (st) => st.seats.map((id) => data()[st.who[id]].n);

  root.S10Wer = { start, apply, tick, publicState, privateState, names, pool, THEMES, HINTS, ENDS, MODES, LEVELS };
})(typeof window !== "undefined" ? window : globalThis);
