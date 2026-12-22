// Stadt, Land, Fluss – Spiellogik (läuft beim Gastgeber, testbar in Node).
// Der Zustand liegt in s.slf; Spieler (s.players) teilt sich das Spiel mit der Siegesserie.
// Ablauf pro Runde: Buchstabe dreht sich (SPIN_MS) → schreiben → einsammeln → Auswertung Kategorie für Kategorie
// (jeder kann fremde Antworten per Daumen anzweifeln; bei Mehrheit kippt die Wertung) → nächste Runde.
(function (root) {
  const LETTERS = "ABDEFGHIKLMNOPRSTUVWZ".split(""); // ohne C, J, Q, X, Y
  // „Leicht“: nur Buchstaben, mit denen in fast jeder Kategorie viele Wörter beginnen (ohne E, I, N, O, U, V, Z)
  const LETTER_SETS = { alle: { name: "Alle Buchstaben", desc: "ohne C, J, Q, X, Y", letters: LETTERS },
    leicht: { name: "Nur leichte Buchstaben", desc: "A B D F G H K L M P R S T W", letters: "ABDFGHKLMPRSTW".split("") } };
  const SPIN_MS = 2600; // so lange dreht sich der Buchstabe, bevor geschrieben wird
  const PRESETS = {
    klassisch: { name: "Klassisch", cats: ["Stadt", "Land", "Fluss", "Name", "Tier", "Beruf"] },
    gemischt: { name: "Gemischt", cats: ["Stadt", "Land", "Tier", "Etwas Rundes", "Name für ein Haustier", "Etwas, das man im Supermarkt kauft"] },
    spass: { name: "Spaß", cats: ["Etwas im Kühlschrank", "Ausrede fürs Zuspätkommen", "Schlechtes Geschenk", "Grund für einen Streit", "Etwas im Rucksack", "Etwas, das stinkt", "Mordwaffe", "Todesursache"] },
    suedtirol: { name: "Südtirol", cats: ["Südtiroler Ort", "Berg oder Gipfel", "Essen & Trinken", "Dialektwort", "Etwas auf der Alm", "Vorname"] },
    zufall: { name: "Jede Runde neu", cats: [], random: 6 },
  };
  // Eine Gruppe pro Themenfeld. Bei engen Kategorien nur geeignete Anfangsbuchstaben zulassen.
  const groups = [
    ["Stadt", "Land", "Europäische Stadt", "Hauptstadt", "Insel", "Bundesstaat der USA"],
    ["Fluss", "See", "Berg oder Gebirge", "Meer oder Ozean", "Nationalpark"],
    ["Vorname", "Weiblicher Vorname", "Männlicher Vorname", "Nachname"],
    ["Tier", "Vogelart", "Fischart", "Säugetier", "Hunderasse", "Insekt", "Tier mit vier Beinen"],
    ["Pflanze", "Baumart", "Blume", "Küchenkraut oder Gewürz", "Obstsorte", "Gemüseart"],
    ["Beruf", "Handwerksberuf", "Beruf im Gesundheitswesen", "Ausbildungsberuf"],
    ["Sportart", "Sportgerät", "Fußballverein", "Begriff aus dem Fußball", "Olympische Disziplin"],
    ["Musikinstrument", "Band", "Liedtitel", "Musikrichtung"],
    ["Film oder Serie", "Buchtitel", "Märchenfigur", "Comicfigur", "Figur aus einem Film oder einer Serie"],
    ["Schauspieler oder Schauspielerin", "Sportler oder Sportlerin", "Sänger oder Sängerin", "Historische Persönlichkeit", "Autor oder Autorin"],
    ["Körperteil", "Krankheit", "Inneres Organ", "Knochen im Körper"],
    ["Kleidungsstück", "Schuhart", "Kopfbedeckung", "Schmuckstück"],
    ["Werkzeug", "Baumaterial", "Elektrowerkzeug", "Gartengerät"],
    ["Fahrzeug", "Automarke", "Autoteil", "Teil eines Fahrrads", "Verkehrszeichen"],
    ["Gebäudeart", "Sehenswürdigkeit", "Teil eines Hauses", "Raum in einem Haus"],
    ["Möbelstück", "Küchengerät", "Küchenutensil", "Haushaltsgerät", "Reinigungsmittel"],
    ["Getränk", "Süßigkeit", "Käsesorte", "Nudelgericht", "Backware", "Suppenart", "Eissorte", "Nachspeise"],
    ["Brettspiel", "Kartenspiel", "Videospiel", "Kinderspiel"],
    ["Sprache", "Schulfach", "Schreibwaren", "Märchentitel"],
    ["Tätigkeit (Verb)", "Adjektiv", "Wort mit Doppelkonsonant", "Wort mit genau fünf Buchstaben", "Wort mit mehr als 10 Buchstaben"],
    ["Chemisches Element", "Metall", "Edelstein", "Gesteinsart"],
    ["App oder Internetseite", "Computerzubehör", "Programmiersprache"],
    ["Naturkatastrophe", "Wetterphänomen", "Sternbild"],
    ["Tanz", "Fest oder Feiertag", "Währung", "Wasserfahrzeug"],
    ["Tierlaut", "Geräuschwort", "Ausruf des Erstaunens"],
    ["Zirkusnummer", "Fahrgeschäft auf dem Jahrmarkt"],
    ["Bekanntes Fabelwesen", "Gottheit aus der Mythologie"],
    ["Verwandtschaftsbezeichnung"],
  ];
  const POOL = groups.flat();
  const lettersFor = {
    "Insel": "ABDEFGHIKLMNOPRST", "Berg oder Gebirge": "ABDEFGHKLMPRSTWZ", "Blume": "ABDEFGHKLMNPRSTWZ",
    "Vogelart": "ABDEFGHKLMNPRSTWZ", "Fischart": "ABDEFGHKLMPRSTWZ", "Säugetier": "ABDEFGHIKLMNOPRSTWZ",
    "Sportart": "ABDEFGHKLMPRSTVW", "Begriff aus dem Fußball": "ABDEFGHKLMPRSTVWZ", "Fahrzeug": "ABDFGHKLMPRSTUWZ",
    "Gottheit aus der Mythologie": "AHMORST", "Verwandtschaftsbezeichnung": "GOSTV",
    "Tierlaut": "BGKMSW", "Geräuschwort": "BKPST", "Ausruf des Erstaunens": "AHOW",
    "Zirkusnummer": "AFKST", "Fahrgeschäft auf dem Jahrmarkt": "AKRS", "Bekanntes Fabelwesen": "DEGKW",
    "Europäische Stadt": "ABDEFGHIKLMNOPRSTUVWZ", "Sportgerät": "BFHKRST", "Gebäudeart": "ABDFGHKLMPRSTW",
    "Land": "ABDEFGHIKLMNOPRSTUV", "Hauptstadt": "ABDEFGHKLMNPRSTW", "Bundesstaat der USA": "AIKMNOTVW",
    "Meer oder Ozean": "ABKNS", "Nationalpark": "ABGHKSTW", "See": "ABGKLMSW",
    "Kleidungsstück": "ABDEFGHKLMPRSTUWZ", "Werkzeug": "ABDFGHKLMPRSTWZ", "Körperteil": "ABDFGHKLMNORSTUWZ",
    "Getränk": "ABDEGHKLMOPRSTWZ", "Süßigkeit": "ABDEFGHKLMNPRSTWZ", "Küchengerät": "BEGKMSTW",
    "Küchenutensil": "BFGKLMPRSTW", "Haushaltsgerät": "BEFGHKMSTW", "Baumaterial": "BGHKLMPSWZ",
    "Teil eines Hauses": "BDFGKLSTW", "Kinderspiel": "BFHKLMSV", "Sprache": "ABDEFGHIKLMNPRSTU",
    "Hunderasse": "ABDFGHKLMPRSTW", "Insekt": "ABFGHKLMSW", "Baumart": "ABEFHKLMPSTW",
    "Küchenkraut oder Gewürz": "ABDKMPRST", "Obstsorte": "ABGHKMPS", "Gemüseart": "ABGKMPRSTZ",
    "Handwerksberuf": "BDFGKMST", "Beruf im Gesundheitswesen": "AHKPS", "Ausbildungsberuf": "ABFGHKMPST",
    "Olympische Disziplin": "BFGHKLRSTW", "Musikinstrument": "ABFGHKLMST",
    "Musikrichtung": "BDGHPRST", "Märchenfigur": "ABDFGHKPRSW", "Comicfigur": "ABDGHLMS",
    "Inneres Organ": "BDHLMN", "Knochen im Körper": "BHKRS", "Schuhart": "BHLPS", "Kopfbedeckung": "BHKMS", "Schmuckstück": "AHKOS",
    "Elektrowerkzeug": "ABFKS", "Gartengerät": "BHGKRS", "Automarke": "ABDFHKLMPRSTV",
    "Autoteil": "ABFGHKLRSTW", "Teil eines Fahrrads": "BGKLPRSV", "Verkehrszeichen": "ABFGHPSV",
    "Raum in einem Haus": "ABDGKSTW", "Möbelstück": "ABHKRST", "Reinigungsmittel": "ABFGKSW",
    "Käsesorte": "BGMPRST", "Nudelgericht": "LMPST", "Backware": "ABHKMPS", "Suppenart": "BGKLMRST",
    "Eissorte": "BEHKMPSZ", "Nachspeise": "ABEKMPST", "Brettspiel": "ABDKMRS", "Kartenspiel": "BDS",
    "Schulfach": "BDEGKMPS", "Schreibwaren": "BFHKMPS", "Märchentitel": "ADHRS",
    "Chemisches Element": "ABEGHKLMNPRST", "Metall": "ABEKMSTZ", "Edelstein": "ABGRST", "Gesteinsart": "BGKMS",
    "Computerzubehör": "DGKLMST", "Programmiersprache": "ABPRST", "Naturkatastrophe": "BEHST",
    "Wetterphänomen": "GHNRSW", "Sternbild": "ABGKLPSW", "Tanz": "BFLMSTW", "Fest oder Feiertag": "AHMOPW",
    "Währung": "DKLPR", "Wasserfahrzeug": "BFKMS",
  };
  const TIMERS = {
    stopp: { name: "„Stopp!“ + 10 s", limit: 180000, grace: 10000 },
    t90: { name: "90 Sekunden fest", limit: 90000 },
    t60: { name: "60 Sekunden fest", limit: 60000 },
  };
  const ROUND_CHOICES = [3, 5, 8];

  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clean = (t, n) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, n);
  const low = (c) => c.toLowerCase();

  function categoriesFrom(opts) {
    if (opts && opts.preset === "eigene") {
      const list = String(opts.custom || "").split(/[,\n;]/).map((c) => clean(c, 30)).filter(Boolean);
      const uniq = [...new Set(list)].slice(0, 10);
      if (uniq.length) return uniq;
    }
    return (PRESETS[opts && opts.preset] || PRESETS.klassisch).cats.slice();
  }

  function start(s, opts, now) {
    opts = opts || {};
    const rn = Number(opts.rounds), rounds = ROUND_CHOICES.includes(rn) || (opts.free && Number.isInteger(rn) && rn > 0 && rn <= 10) ? rn : 5; // free: Querbeet
    const timer = TIMERS[opts.timer] ? opts.timer : "stopp";
    const preset = opts.preset === "eigene" || PRESETS[opts.preset] ? opts.preset : "klassisch";
    const letters = LETTER_SETS[opts.letters] ? opts.letters : "alle";
    const random = preset === "zufall" ? PRESETS.zufall.random : 0;
    // bei „Jede Runde neu“ optional einige Klassiker fest dabei
    const classics = random ? Math.max(0, Math.min(Math.floor(Number(opts.classics) || 0), random)) : 0;
    s.game = "slf"; s.phase = "slf";
    s.cardIdx = null; s.pending = null; s.undo = null; s.undoReq = null; s.winners = null;
    s.slf = {
      opts: { preset, custom: clean(opts.custom, 400), rounds, timer, surprise: !!opts.surprise, letters },
      baseCats: random ? [] : categoriesFrom({ preset, custom: opts.custom }), random, classics, surprise: !random && !!opts.surprise,
      cats: [], surpriseCat: null, catsUsed: [], rounds, timer, round: 0, used: [], total: {}, history: [],
    };
    s.players.forEach((p) => { s.slf.total[p.id] = 0; p.waiting = false; p.status = "active"; });
    nextRound(s, now);
  }

  // n Kategorien aus dem Pool ziehen, die in dieser Partie noch nicht dran waren und nicht schon fest gesetzt sind
  function drawCats(st, n) {
    const fixed = new Set(st.baseCats.map(low));
    const used = new Set(st.catsUsed.map(low));
    const available = groups.filter(group => !group.some(c => fixed.has(low(c))));
    const out = [], taken = new Set();
    // Bei langen Partien erst nach Ausschöpfen der passenden Gruppen wiederholen.
    for (const repeat of [false, true]) {
      const candidates = available.flatMap(group => {
        if (taken.has(group)) return [];
        return group.filter(c => (repeat || !used.has(low(c))) &&
          (!lettersFor[c] || lettersFor[c].includes(st.letter))).map(c => ({ c, group }));
      });
      for (const { c, group } of shuffle(candidates)) {
        if (taken.has(group)) continue;
        out.push(c);
        taken.add(group);
        if (out.length === n) break;
      }
      if (out.length === n) break;
    }
    st.catsUsed.push(...out);
    return out;
  }

  // Klassische Kategorien für „Jede Runde neu“ mit festen Klassikern
  const CLASSICS = ["Stadt", "Land", "Fluss", "Vorname", "Tier", "Beruf"];
  function drawRandomCats(st) {
    const n = st.classics || 0;
    if (!n) return drawCats(st, st.random);
    const used = new Set(st.catsUsed.map(low));
    let free = CLASSICS.filter((c) => !used.has(low(c)));
    if (free.length < n) free = CLASSICS.slice();
    const fixed = shuffle(free.slice()).slice(0, n);
    // der Zufallsteil kommt aus dem Rest des Topfs – ohne Klassiker
    const tmp = { letter: st.letter, baseCats: CLASSICS, catsUsed: [...st.catsUsed, ...fixed] };
    const rest = drawCats(tmp, st.random - n);
    st.catsUsed = tmp.catsUsed; // enthält Klassiker und Zufall (oder wurde beim Leerlaufen des Topfs zurückgesetzt)
    return [...fixed, ...rest];
  }

  function nextRound(s, now) {
    const st = s.slf;
    st.round++;
    const set = (LETTER_SETS[st.opts.letters] || LETTER_SETS.alle).letters;
    const free = set.filter((l) => !st.used.includes(l));
    st.letter = shuffle(free.length ? free : set.slice())[0];
    st.used.push(st.letter);
    st.cats = st.random ? drawRandomCats(st) : st.baseCats.slice();
    st.surpriseCat = null;
    if (st.surprise) { const c = drawCats(st, 1)[0]; if (c) { st.cats.push(c); st.surpriseCat = c; } }
    st.step = "writing";
    st.startAt = now + SPIN_MS;
    st.deadline = st.startAt + TIMERS[st.timer].limit;
    st.stoppedBy = null; st.done = {}; st.stuck = {}; st.drafts = {}; st.submitted = {};
    st.review = null; st.ready = {}; st.collectUntil = null;
  }

  const activeIds = (s) => s.players.filter((p) => p.connected && !p.paused).map((p) => p.id);

  function cleanAnswers(st, answers) {
    const out = {};
    if (answers && typeof answers === "object") st.cats.forEach((c) => { out[c] = clean(answers[c], 60); });
    return out;
  }
  const allFilled = (st, answers) => st.cats.every((c) => !!(answers && answers[c]));

  // ---------- Prüfung & Punkte ----------
  const firstLetter = (t) => {
    const ch = String(t).trim().charAt(0).toUpperCase();
    return ({ "Ä": "A", "Ö": "O", "Ü": "U" })[ch] || ch.normalize("NFD").charAt(0);
  };
  function sameAnswer(a, b) {
    const M = root.S10Logic && root.S10Logic.textMatches;
    if (M) return M(a, b) || M(b, a);
    return a.trim().toLowerCase() === b.trim().toLowerCase();
  }
  // Wer über eine Antwort abstimmen darf: alle verbundenen Mitspieler außer dem, der sie geschrieben hat
  const votersFor = (s, pid) => activeIds(s).filter((id) => id !== pid && s.slf.review.answers[id]);
  // Berechnet für jede Kategorie und jeden Spieler: Text, gültig?, Buchstabe passt?, Stimmen, doppelt?, Punkte.
  // Gültig ist eine Antwort mit passendem Anfangsbuchstaben – außer die Mehrheit der Mitspieler stimmt dagegen.
  // Umgekehrt kann die Mehrheit eine Antwort mit „falschem“ Buchstaben doch gelten lassen.
  const pairKey = (cat, a, b) => JSON.stringify([cat, ...[a, b].sort()]);
  function scoreTable(s, currentPairs) {
    const st = s.slf, rv = st.review, ids = Object.keys(rv.answers);
    const table = {};
    st.cats.forEach((cat) => {
      const row = {};
      ids.forEach((pid) => {
        const text = (rv.answers[pid] || {})[cat] || "";
        const auto = !!text && firstLetter(text) === st.letter;
        const voters = Object.keys(rv.votes[pid + "|" + cat] || {});
        const elig = votersFor(s, pid).length;
        const flipped = !!text && voters.length > 0 && voters.length * 2 > elig;
        const accepted = flipped ? !auto : auto;
        row[pid] = { text, auto, voters, need: Math.floor(elig / 2) + 1, valid: accepted, overridden: flipped, dup: false, points: text && !accepted ? -10 : 0 };
      });
      const valid = ids.filter((pid) => row[pid].valid);
      valid.forEach((a, i) => {
        for (const b of valid.slice(i + 1)) {
          const auto = sameAnswer(row[a].text, row[b].text);
          const same = rv.pairs?.[pairKey(cat, a, b)] ?? auto;
          if (same) row[a].dup = row[b].dup = true;
          if (currentPairs && cat === st.cats[rv.ci]) currentPairs.push({ a, b, same, auto });
        }
      });
      valid.forEach((pid) => {
        row[pid].points = valid.length === 1 && ids.length > 1 ? 20 : row[pid].dup ? 5 : 10;
      });
      table[cat] = row;
    });
    return table;
  }
  // Punkte der Runde – upTo: nur die ersten upTo Kategorien (für den Zwischenstand beim Aufdecken)
  function roundPoints(s, upTo) {
    const table = scoreTable(s), pts = {}, cats = s.slf.cats.slice(0, upTo == null ? s.slf.cats.length : upTo);
    Object.keys(s.slf.review.answers).forEach((pid) => { pts[pid] = cats.reduce((n, c) => n + table[c][pid].points, 0); });
    return pts;
  }

  function buildReview(s) {
    const st = s.slf;
    const answers = {};
    // alle aktuell verbundenen Spieler plus alle, die etwas abgegeben haben
    new Set([...activeIds(s), ...Object.keys(st.drafts)]).forEach((pid) => {
      if (s.players.some((p) => p.id === pid)) answers[pid] = st.drafts[pid] || {};
    });
    st.review = { answers, votes: {}, ci: 0 };
    st.step = "review"; st.ready = {};
  }

  function finishRound(s, now) {
    const st = s.slf, pts = roundPoints(s);
    Object.entries(pts).forEach(([pid, n]) => { st.total[pid] = (st.total[pid] || 0) + n; });
    st.history.push({ round: st.round, letter: st.letter, points: pts });
    if (st.round >= st.rounds) st.step = "final";
    else nextRound(s, now);
  }
  // nächste Kategorie aufdecken – nach der letzten ist die Runde vorbei
  function nextCat(s, now) {
    const st = s.slf;
    st.review.ci++; st.ready = {};
    if (st.review.ci >= st.cats.length) finishRound(s, now);
  }

  // Zeitsteuerung beim Gastgeber; true = Zustand hat sich geändert
  function tick(s, now) {
    if (s.phase !== "slf" || !s.slf) return false;
    const st = s.slf, ids = activeIds(s);
    if (st.step === "writing") {
      // vorbei, wenn alle fertig sind oder nicht mehr weiterwissen („Mir fällt nichts mehr ein“)
      const allDone = ids.length > 0 && ids.every((id) => st.done[id] || st.stuck[id]);
      if (now >= st.deadline || allDone) { st.step = "collecting"; st.collectUntil = now + 3000; return true; }
    } else if (st.step === "collecting") {
      const allIn = ids.every((id) => st.submitted[id]);
      if (now >= st.collectUntil || allIn) { buildReview(s); return true; }
    }
    return false;
  }

  function apply(s, pid, a, isHost, now) {
    if (!a || typeof a !== "object" || !s.slf) return false;
    const st = s.slf;
    switch (a.type) {
      case "slfDone":
        if (st.step !== "writing" || st.done[pid] || now < st.startAt) return false;
        if (a.answers) st.drafts[pid] = cleanAnswers(st, a.answers);
        // Stopp rufen darf nur, wer alle Felder ausgefüllt hat
        if (st.timer === "stopp" && !allFilled(st, st.drafts[pid])) return false;
        st.done[pid] = true;
        if (st.timer === "stopp" && !st.stoppedBy) { st.stoppedBy = pid; st.deadline = Math.min(st.deadline, now + TIMERS.stopp.grace); }
        tick(s, now);
        return true;
      case "slfStuck":
        // „Mir fällt nichts mehr ein“ – nochmal tippen nimmt es zurück; stimmen alle zu, endet die Schreibzeit
        if (st.step !== "writing" || st.done[pid] || now < st.startAt) return false;
        if (a.answers) st.drafts[pid] = cleanAnswers(st, a.answers);
        if (st.stuck[pid]) delete st.stuck[pid]; else st.stuck[pid] = true;
        tick(s, now);
        return true;
      case "slfDraft":
        if (a.round !== st.round || (st.step !== "writing" && st.step !== "collecting")) return false;
        st.drafts[pid] = cleanAnswers(st, a.answers);
        return false; // Entwürfe werden nicht veröffentlicht
      case "slfSubmit":
        if (a.round !== st.round || (st.step !== "writing" && st.step !== "collecting")) return false;
        st.drafts[pid] = cleanAnswers(st, a.answers);
        st.submitted[pid] = true;
        return tick(s, now);
      case "slfPair": {
        if (!isHost || st.step !== "review" || a.round !== st.round || a.ci !== st.review.ci) return false;
        const pairs = [];
        scoreTable(s, pairs);
        const pair = pairs.find(p => p.a === a.left && p.b === a.right);
        if (!pair || typeof a.same !== "boolean" || pair.same === a.same) return false;
        const key = pairKey(st.cats[a.ci], pair.a, pair.b);
        const changes = st.review.pairs || (st.review.pairs = {});
        if (pair.auto === a.same) delete changes[key];
        else changes[key] = a.same;
        st.ready = {};
        return true;
      }
      case "slfVote": {
        // Daumen bei einer fremden Antwort der gerade aufgedeckten Kategorie (nochmal tippen = zurücknehmen)
        const rv = st.review;
        if (st.step !== "review" || a.cat !== st.cats[rv.ci] || a.pid === pid || !rv.answers[a.pid] || !rv.answers[pid]) return false;
        if (!(rv.answers[a.pid] || {})[a.cat]) return false;
        const key = a.pid + "|" + a.cat, v = rv.votes[key] || (rv.votes[key] = {});
        if (v[pid]) delete v[pid]; else v[pid] = true;
        st.ready = {}; // nach einer Änderung bestätigen alle neu
        return true;
      }
      case "slfReady": {
        if (st.step !== "review") return false;
        st.ready[pid] = !st.ready[pid];
        const ids = activeIds(s).filter((id) => st.review.answers[id]);
        if (ids.length && ids.every((id) => st.ready[id])) nextCat(s, now);
        return true;
      }
      case "slfNext":
        if (!isHost || st.step !== "review") return false;
        nextCat(s, now); return true;
      case "slfRestart":
        if (st.step !== "final") return false;
        start(s, st.opts, now); return true;
    }
    return false;
  }

  function publicState(s, now) {
    const st = s.slf;
    if (!st) return null;
    const out = {
      cats: st.cats, surpriseCat: st.surpriseCat, rounds: st.rounds, round: st.round, letter: st.letter, step: st.step, timer: st.timer,
      timerName: TIMERS[st.timer].name, stoppedBy: st.stoppedBy, used: st.used.slice(), done: { ...st.done }, stuck: { ...(st.stuck || {}) }, total: { ...st.total },
      endsIn: st.step === "writing" ? Math.max(0, st.deadline - now) : 0,
      timerMs: TIMERS[st.timer] ? TIMERS[st.timer].limit : 0,
      startsIn: st.step === "writing" ? Math.max(0, st.startAt - now) : 0,
    };
    if (st.step === "review" && st.review) {
      // nur die schon aufgedeckten Kategorien verschicken
      const ci = st.review.ci, pairs = [], full = scoreTable(s, pairs), table = {};
      st.cats.slice(0, ci + 1).forEach((c) => { table[c] = full[c]; });
      Object.assign(out, { ready: { ...st.ready }, ci, table, pairs, roundPoints: roundPoints(s, ci + 1), answered: Object.keys(st.review.answers) });
    }
    if (st.step === "final") {
      const max = Math.max(...Object.values(st.total));
      out.winners = Object.keys(st.total).filter((id) => st.total[id] === max);
    }
    return out;
  }

  root.S10Slf = { start, apply, tick, publicState, PRESETS, POOL, LETTER_SETS, TIMERS, ROUND_CHOICES, SPIN_MS, firstLetter, categoriesFrom };
})(typeof window !== "undefined" ? window : globalThis);
