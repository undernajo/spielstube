// „Weißt du’s?“ – Spiellogik (läuft beim Gastgeber, testbar in Node). Zustand in s.frage.
// Zwei Spieler. Der Antwortende schiebt dem Fragensteller eine von drei Kategorien zu (wahlweise ist eine vorgegeben), der
// Fragensteller denkt sich dazu eine Frage samt
// Antwort aus – eine, die er selbst weiß, der andere aber vielleicht nicht. Der andere beantwortet sie:
// richtig = Punkt für ihn, sonst Punkt für den Fragensteller. Die Antwort sieht bis zur Auflösung nur der Fragensteller.
// Ende: Hat einer die Zielpunkte, darf der andere noch seine Frage stellen, wenn er damit gleichziehen kann (beide haben dann
// gleich oft gefragt). Steht es danach gleich, ist es ein geteilter Sieg.
(function (root) {
  const TARGETS = [3, 5, 7];
  const CHOICES = { "3": { name: "Mitspieler wählt aus 3", n: 3 }, "1": { name: "1 vorgegeben", n: 1 } };
  const CHOOSE_MS = 30000; // nur bei Spielen mit Zeitlimit fürs Ausdenken: danach gilt die erste Kategorie
  const WRITE = { "60": { name: "1 Minute", ms: 60000 }, "120": { name: "2 Minuten", ms: 120000 }, "180": { name: "3 Minuten", ms: 180000 }, "300": { name: "5 Minuten", ms: 300000 }, "0": { name: "ohne Zeitlimit", ms: 0 } };
  const ANSWER = { "15": { name: "15 Sekunden", ms: 15000 }, "30": { name: "30 Sekunden", ms: 30000 }, "45": { name: "45 Sekunden", ms: 45000 }, "60": { name: "1 Minute", ms: 60000 }, "0": { name: "ohne Zeitlimit", ms: 0 } };
  const themes = () => root.SCHLAU10_FRAGE || [];
  const L = () => root.S10Logic;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Zahlen auch als Wort: „3“ = „drei“
  const ONES = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn",
    "sechzehn", "siebzehn", "achtzehn", "neunzehn"];
  const TENS = { 20: "zwanzig", 30: "dreißig", 40: "vierzig", 50: "fünfzig", 60: "sechzig", 70: "siebzig", 80: "achtzig", 90: "neunzig" };
  function numWords(n) {
    if (n < 20) return n === 1 ? ["eins", "ein", "eine"] : [ONES[n]];
    if (n < 100) { const t = n - (n % 10), o = n % 10; return [o ? (o === 1 ? "ein" : ONES[o]) + "und" + TENS[t] : TENS[t]]; }
    if (n === 100) return ["hundert", "einhundert"];
    if (n === 1000) return ["tausend", "eintausend"];
    return [];
  }
  const norm = (x) => String(x).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
  // „sieben“ → 7, „7“ → 7, sonst null
  function wordNum(text) {
    const g = norm(text);
    if (/^\d+$/.test(g)) return Number(g);
    for (let n = 0; n <= 100; n++) if (numWords(n).some((w) => norm(w) === g)) return n;
    return numWords(1000).some((w) => norm(w) === g) ? 1000 : null;
  }
  // Antwort des Antwortenden mit der des Fragestellers vergleichen; Zahlen auch als Wort, „3 Könige“ zählt bei 3
  function correct(answer, text) {
    const g = norm(text);
    if (!g || !norm(answer)) return false;
    if (norm(answer) === g) return true;
    const na = wordNum(answer);
    if (na != null) { if (wordNum(text) === na) return true; const m = String(text).match(/\d+/g); return !!m && m.length === 1 && Number(m[0]) === na; }
    return L().textMatches(answer, text, [], false);
  }

  function start(s, opts, now) {
    opts = opts || {};
    const seats = s.players.filter((p) => p.connected && !p.paused).slice(0, 2).map((p) => p.id);
    if (seats.length < 2) return false;
    const tn = Number(opts.target), target = TARGETS.includes(tn) || (opts.free && Number.isInteger(tn) && tn > 0 && tn <= 9) ? tn : 5; // free: Querbeet
    const write = WRITE[String(opts.write)] ? String(opts.write) : "0";
    const answer = ANSWER[String(opts.answer)] ? String(opts.answer) : "0";
    const choices = CHOICES[String(opts.choices)] ? String(opts.choices) : "3";
    const order = shuffle(themes().map((_, i) => i));
    s.game = "frage"; s.phase = "frage";
    s.cardIdx = null; s.pending = null; s.undo = null; s.undoReq = null; s.winners = null;
    s.frage = { opts: { target, write, answer, choices }, seats, score: { [seats[0]]: 0, [seats[1]]: 0 }, order, asked: { [seats[0]]: 0, [seats[1]]: 0 }, own: "", li: -1, cur: null, options: [], round: 0,
      asker: seats[Math.random() < 0.5 ? 0 : 1], history: [] };
    s.players.forEach((p) => { p.waiting = false; p.status = "active"; });
    nextRound(s, now);
    return true;
  }
  const other = (st, id) => st.seats.find((x) => x !== id);
  // st.cur ist die Nummer der Kategorie, die Antwort (st.own) tippt der Fragensteller selbst
  const cat = (st) => themes()[st.cur != null ? st.cur : st.order[st.li]];

  function nextRound(s, now) {
    const st = s.frage;
    st.round++;
    // abwechselnd fragen; hat eine Runde nicht gezählt, fragt derselbe noch einmal – so bleibt die Zahl der Fragen gleich
    if (st.round > 1 && !(st.result && st.result.voided)) st.asker = other(st, st.asker);
    pick(st);
    st.own = ""; st.question = ""; st.guess = ""; st.result = null; st.appeal = false;
    st.step = multi(st) ? "choose" : "write"; setDeadline(st, now, st.step);
  }
  // nächste Kategorie aus dem gemischten Stapel; bei Auswahl kommen die folgenden dazu.
  function pick(st) {
    st.li = (st.li + 1) % st.order.length;
    const n = Math.min(CHOICES[st.opts.choices || "1"].n, st.order.length);
    st.cur = st.order[st.li]; st.options = [st.cur];
    for (let k = 1; st.options.length < n; k++) st.options.push(st.order[(st.li + k) % st.order.length]);
  }
  const multi = (st) => st.options && st.options.length > 1;
  function choose(st, i, now) {
    // gewählte Kategorie an die aktuelle Stelle im Stapel tauschen: die anderen bleiben im Spiel, sie selbst kommt nicht gleich wieder
    const k = st.order.indexOf(st.options[i]);
    [st.order[st.li], st.order[k]] = [st.order[k], st.order[st.li]];
    st.cur = st.order[st.li]; st.options = [st.cur];
    st.step = "write"; setDeadline(st, now, "write");
  }
  const timeFor = (st, kind) => kind === "choose" ? (WRITE[st.opts.write].ms ? CHOOSE_MS : 0) : (kind === "write" ? WRITE[st.opts.write] : ANSWER[st.opts.answer]).ms;
  function setDeadline(st, now, kind) {
    const ms = timeFor(st, kind);
    st.deadline = ms ? now + ms : 0;
  }
  // gewertete Fragen je Spieler (fehlt bei Spielständen, die vor dieser Regel begonnen wurden)
  const asked = (st, id) => (st.asked && st.asked[id]) || 0;
  const reached = (st) => st.seats.some((id) => st.score[id] >= st.opts.target);
  // Zielpunkte erreicht, aber der andere hat eine Frage weniger gestellt und kann damit noch gleichziehen: Wer? (sonst null)
  function lastChance(st) {
    if (!reached(st)) return null;
    const [a, b] = st.seats, id = st.score[a] < st.score[b] ? a : b, o = other(st, id);
    return st.score[o] > st.score[id] && st.score[o] - st.score[id] <= asked(st, o) - asked(st, id) ? id : null;
  }
  function finish(s, winner, why) {
    const st = s.frage;
    st.score[winner]++;
    st.asked = { ...st.asked, [st.asker]: asked(st, st.asker) + 1 };
    st.result = { winner, why };
    st.complaint = null; // Beschwerde über eine unpassende Frage: { state: "open" | "accepted" | "rejected" }
    st.history.push({ cat: cat(st), winner });
    st.deadline = 0;
    st.step = reached(st) && !lastChance(st) ? "final" : "reveal";
    if (st.step === "final") { const max = Math.max(...st.seats.map((id) => st.score[id])); st.winners = st.seats.filter((id) => st.score[id] === max); }
  }

  function tick(s, now) {
    if (s.phase !== "frage" || !s.frage) return false;
    const st = s.frage;
    if (!st.deadline || now < st.deadline) return false;
    if (st.step === "choose") { choose(st, 0, now); return true; }
    if (st.step === "write") { finish(s, other(st, st.asker), "noq"); return true; }   // keine Frage gestellt
    if (st.step === "answer") { finish(s, st.asker, "time"); return true; }             // keine Antwort
    return false;
  }

  function apply(s, pid, a, isHost, now) {
    if (!a || typeof a !== "object" || !s.frage) return false;
    const st = s.frage, guesser = other(st, st.asker);
    switch (a.type) {
      case "fqPick": { // der Antwortende sucht aus, zu welcher Kategorie der andere fragen muss
        const i = Number(a.pick);
        if (st.step !== "choose" || pid !== guesser || a.round !== st.round || !Number.isInteger(i) || i < 0 || i >= st.options.length) return false;
        choose(st, i, now); return true;
      }
      case "fqQuestion": {
        if (st.step !== "write" || pid !== st.asker || a.round !== st.round) return false;
        const q = String(a.text || "").trim().slice(0, 300);
        if (!q) return false;
        const own = String(a.answer || "").trim().slice(0, 80);
        if (!own) return false;
        st.own = own;
        st.question = q; st.step = "answer"; setDeadline(st, now, "answer");
        return true;
      }
      case "fqPass": // dem Fragensteller fällt keine Frage ein – Punkt für den anderen
        if (st.step !== "write" || pid !== st.asker || a.round !== st.round) return false;
        finish(s, guesser, "pass"); return true;
      case "fqGuess": {
        if (st.step !== "answer" || pid !== guesser || a.round !== st.round) return false;
        const g = String(a.text || "").trim().slice(0, 80);
        if (!g) return false;
        st.guess = g;
        if (correct(st.own, g)) finish(s, guesser, "right");
        else { st.step = "check"; st.deadline = 0; st.appeal = false; } // nicht erkannt – der Antwortende sieht die Lösung: „Weiter“ oder Einspruch
        return true;
      }
      case "fqCheck": { // Antwortender nach „nicht erkannt“: gibt auf (Punkt an den Fragesteller) oder legt Einspruch ein (Fragesteller entscheidet)
        if (st.step !== "check" || pid !== guesser || a.round !== st.round) return false;
        if (a.appeal) { st.step = "judge"; st.appeal = true; } else finish(s, st.asker, "wrong");
        return true;
      }
      case "fqJudge":
        if (st.step !== "judge" || pid !== st.asker) return false;
        finish(s, a.ok ? guesser : st.asker, a.ok ? "right" : "wrong");
        return true;
      case "fqComplain": // der Antwortende findet die Frage unpassend – gleich beim Ansehen der Lösung (oder nach abgelaufener Zeit)
        if (st.step === "check" && pid === guesser && a.round === st.round) { finish(s, st.asker, "wrong"); st.complaint = { state: "open" }; return true; }
        if ((st.step !== "reveal" && st.step !== "final") || pid !== guesser || !st.result || st.result.winner !== st.asker || st.complaint) return false;
        st.complaint = { state: "open" };
        return true;
      case "fqComplaint": // der Fragensteller nimmt die Beschwerde an (Runde zählt nicht) oder lehnt ab
        if (!st.complaint || st.complaint.state !== "open" || pid !== st.asker) return false;
        if (a.ok) {
          st.score[st.asker]--; st.asked[st.asker]--; st.result.voided = true;
          const h = st.history[st.history.length - 1]; if (h) h.winner = null;
          st.step = "reveal"; st.winners = null; // falls der Punkt das Spiel entschieden hatte, geht es weiter
        }
        st.complaint.state = a.ok ? "accepted" : "rejected";
        return true;
      case "fqNext":
        if (st.complaint && st.complaint.state === "open") return false;
        if (st.step !== "reveal" || (!st.seats.includes(pid) && !isHost)) return false;
        nextRound(s, now); return true;
    }
    return false;
  }

  // Die Antwort bekommt während der Runde nur der Fragensteller
  function privateState(s, id) {
    const st = s.frage;
    if (!st || id !== st.asker || st.step === "reveal" || st.step === "final") return null;
    return { roundNo: st.round, li: st.li, answer: st.own };
  }

  function publicState(s, now) {
    const st = s.frage;
    if (!st) return null;
    const open = st.step === "reveal" || st.step === "final";
    return {
      step: st.step, round: st.round, seats: st.seats.slice(), score: { ...st.score }, target: st.opts.target, winners: st.winners || null, lastChance: lastChance(st), asker: st.asker, guesser: other(st, st.asker),
      cat: st.step === "choose" ? "" : cat(st), options: st.step === "choose" ? st.options.map((o) => themes()[o]) : null, question: st.step === "choose" || st.step === "write" ? "" : st.question, guess: st.step === "judge" || st.step === "check" || open ? st.guess : "", li: st.li, appeal: !!st.appeal,
      deadlineIn: st.deadline ? Math.max(0, st.deadline - now) : 0,
      timerMs: timeFor(st, st.step),
      writeName: WRITE[st.opts.write].name, answerName: ANSWER[st.opts.answer].name,
      answer: open || st.step === "check" || st.step === "judge" ? st.own : null, result: st.result ? { ...st.result } : null, history: st.history.slice(),
      complaint: st.complaint ? { ...st.complaint } : null,
    };
  }

  root.S10Frage = { start, apply, tick, publicState, privateState, correct, numWords, TARGETS, WRITE, ANSWER, CHOICES };
})(typeof window !== "undefined" ? window : globalThis);
