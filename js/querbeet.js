// „Querbeet“ – quer durch die Spiele (Ablauf beim Gastgeber, testbar in Node). Zustand in s.qb.
// Jede Etappe ist eine Kurzfassung eines Spiels. Gezählt wird nur die Platzierung pro Etappe – als Felder auf dem
// Spielbrett: der Letzte rückt 0 Felder vor, jeder Platz davor eins mehr (der Sieger so viele, wie hinter ihm liegen).
// Wettlauf ohne Etappenlimit: wer zuerst das Zielfeld erreicht, ist Stubenmeister.
// Ziel = Länge × Felder für einen Etappensieg → ein Turnier dauert mit jeder Spielerzahl etwa gleich lang.
(function (root) {
  // Länge = wie viele Etappensiege bis ins Ziel reichen würden
  const LENGTHS = {
    3: { name: "Kurz – 3 Siege", short: "Kurz" },
    5: { name: "Mittel – 5 Siege", short: "Mittel" },
    8: { name: "Lang – 8 Siege", short: "Lang" },
    12: { name: "Extra lang – 12 Siege", short: "Extra lang" },
    15: { name: "Marathon – 15 Siege", short: "Marathon" },
    19: { name: "Ultramarathon – 19 Siege", short: "Ultramarathon" },
  };
  // Bereits gespeicherte Einstellungen für Mittel und Lang übernehmen.
  function normalizeLength(value) {
    const n = Number(value);
    return n === 6 ? 8 : LENGTHS[n] ? n : 5;
  }
  // Felder für einen Platz: der Letzte 0, jeder Platz davor eins mehr; allein gibt es pro Etappe 1 Feld
  const fieldsFor = (place, n) => n <= 1 ? 1 : n - place;
  const unitFor = (n) => Math.max(1, n - 1); // Felder für einen Etappensieg
  const targetFor = (length, n) => length * unitFor(n);
  // Spiele mit Kurzfassung; kind sorgt für Abwechslung (nicht zweimal dieselbe Art hintereinander)
  const STAGES = {
    zehn: { kind: "wissen", name: "Siegesserie", short: "3 Karten", rule: "Eine Karte mit 10 Antworten – reihum aufdecken oder passen. Wer danebenliegt, verliert die Punkte dieser Runde." },
    wand: { kind: "wissen", min2: true, name: "Fragewand", short: "5 Kategorien", rule: "Reihum ein Feld wählen und die Frage beantworten – je mehr Punkte, desto schwerer. Falsch kostet nichts." },
    hl: { kind: "wissen", name: "Höher oder tiefer", short: "2 Kategorien, je 6 Vergleiche", rule: "Ist der Wert des nächsten Begriffs höher oder tiefer? Alle tippen gleichzeitig – richtig hintereinander bringt immer mehr Punkte." },
    geo: { kind: "karte", name: "Wo liegt das?", short: "5 Orte", rule: "Tippt auf der Karte, wo der Ort liegt – je näher, desto mehr Punkte." },
    land: { kind: "karte", name: "Länder finden", short: "8 Gebiete", rule: "Tippt das genannte Land (oder Bundesland, Region, Kanton) auf der Karte an." },
    oben: { kind: "karte", name: "Von oben", short: "3 Satellitenbilder", rule: "Erkennt den Ort von oben und tippt ihn auf der Karte an – wer früh tippt, bekommt mehr." },
    slf: { kind: "wort", name: "Stadt, Land, Fluss", short: "2 Buchstaben", rule: "Ein Buchstabe, sechs Kategorien. Wer fertig ist, ruft Stopp – dann bleiben noch 10 Sekunden." },
    duell: { kind: "wort", two: true, name: "Listen-Duell", short: "bis 3 Punkte", rule: "Abwechselnd Antworten aus der Liste nennen – wer patzt, verliert die Runde." },
    frage: { kind: "wort", two: true, name: "Weißt du’s?", short: "bis 3 Punkte", rule: "Der andere sucht dir eine Kategorie aus – dazu erfindest du eine knifflige Frage samt Antwort, die er beantworten muss." },
    schaetzen: { kind: "wissen", name: "Schätzen", short: "5 Schätzfragen", rule: "Eine Zahl schätzen – wer am nächsten dran ist, gewinnt die Runde." },
    hinweis: { kind: "wissen", name: "Hinweis für Hinweis", short: "4 Begriffe", rule: "Alle 10 Sekunden kommt ein leichterer Hinweis. Wer früh richtig rät, bekommt mehr – aber nur ein Versuch!" },
    siebzehn: { kind: "karten", name: "Siebzehn und Vier", short: "bis 3 Siege", rule: "Weitere Karte ziehen oder aufhören – wer am nächsten an 21 liegt, gewinnt die Runde. Wer zuerst 3 Runden gewinnt, gewinnt die Etappe – spätestens nach 8 Runden ist Schluss." },
    bus: { kind: "karten", name: "Busfahrt", short: "3 Runden à 5 Stationen", rule: "Station für Station tippen (Figur/Zahl, höher/tiefer, zwischen/außerhalb, Farbe genau, Wert genau) – nach jeder richtigen Station weiterfahren oder aussteigen. Falsch = Topf weg." },
    stich: { kind: "karten", minPlayers: 3, name: "Stichhaltig", short: "4 Runden (1 bis 4 Karten)", rule: "Stiche ansagen und genau so viele holen – Farbe bedienen, Trumpf sticht." },
    alm: { kind: "wuerfel", name: "Almsommer", short: "ganzer Sommer", rule: "Gemeinsame Würfel, jeder kreuzt auf seinem Tal an – fertige Flächen bringen Punkte." },
    jagd: { kind: "taktik", min2: true, name: "Auf der Jagd", short: "ganze Jagd", rule: "Wild verstecken, dann im Revier des Nachbarn schießen – bis einer dort alles Wild erlegt hat." },
    kurios: { kind: "wissen", min2: true, name: "Kaum zu glauben", short: "3 Fragen pro Spieler", rule: "Reihum ein Feld der Tafel wählen – von drei Aussagen stimmt nur eine. Richtig erkannt = 1 Punkt." },
    auktion: { kind: "wissen", min2: true, name: "Unterm Hammer", short: "5 Produkte", rule: "Produkte ersteigern, ohne die Preise zu kennen. Billiger gekauft = Gewinn, zu teuer = Verlust." },
    muenz: { kind: "wissen", min2: true, name: "Wer wagt, gewinnt", short: "4 Fragen + Masterfrage", rule: "Erst die Kategorie, dann 5 bis 20 Münzen setzen (bei Rückstand bis 50) und die Antwort eintippen. Richtig verdoppelt den Einsatz, zum Schluss alle Münzen auf die Masterfrage verteilen." },
    wer: { kind: "raten", min2: true, name: "Wer bin ich?", short: "mit Nachzug", rule: "Jeder bekommt geheim eine bekannte Person – reihum Ja/Nein-Fragen über sich stellen. Nach dem ersten Treffer wird die Runde zu Ende gespielt. Alle, die in dieser Runde richtig raten, gewinnen." },
    umriss: { kind: "karte", name: "Umriss-Rätsel", short: "6 Umrisse", rule: "Nur der Umriss ist zu sehen – welches Land (oder Bundesland, Region, Kanton) ist das?" },
  };
  // „So geht's“ auf der Etappenkarte: drei kurze Schritte (*fett*) und wie man die Etappe gewinnt
  const HOWTO = {
    zehn: { steps: ["Eine Karte mit einer Frage und *10 verdeckten Antworten*.", "Reihum *wählt jeder ein Feld und antwortet* – oder *passt* und sichert seine Punkte dieser Karte.", "Richtig = +1. *Falsch = alle Punkte dieser Karte weg* und du bist für diese Karte raus."], win: "Wer am Ende die meisten Punkte hat." },
    wand: { steps: ["Wer dran ist, *wählt ein Feld* – je höher die Zahl, desto schwerer.", "*Nur wer gewählt hat, antwortet* – eintippen oder auswählen, ohne Zeitdruck.", "*Richtig = Punkte* des Feldes. Falsch kostet nichts."], win: "Wer nach allen Zügen die meisten Punkte hat." },
    hl: { steps: ["Links ein Begriff *mit* Wert, rechts der nächste *ohne*.", "*Höher oder tiefer?* Alle tippen gleichzeitig.", "Richtig = *1 Punkt* – *hintereinander richtig* gibt 2, 3, 4 … Punkte. Falsch startet die Serie neu."], win: "Die meisten Punkte." },
    schaetzen: { steps: ["Eine Frage mit einer *Zahl* als Antwort.", "Alle *schätzen gleichzeitig*.", "*Am nächsten dran* = 3 Punkte, dann 2 und 1 – *genau getroffen* (höchstens 1 % daneben) +1."], win: "Die meisten Punkte nach allen Fragen." },
    hinweis: { steps: ["Gesucht ist ein Begriff – alle 10 Sekunden kommt ein *leichterer Hinweis*.", "Jeder hat *nur einen Versuch*.", "Richtig beim *1. Hinweis* = 5 Punkte, beim 5. noch *1*."], win: "Die meisten Punkte nach allen Begriffen." },
    geo: { steps: ["Oben steht ein *Ort*.", "*Alle tippen gleichzeitig* auf die Karte, wo er liegt.", "*Je näher* am echten Ort, desto mehr Punkte – *bis 1000*."], win: "Die meisten Punkte nach allen Orten." },
    land: { steps: ["Oben steht ein *Gebiet* (Land, Bundesland, Region oder Kanton).", "*Tippt es auf der Karte an* – alle gleichzeitig.", "Richtig = *100 Punkte* – die Schnellsten bekommen noch +30, +20, +10."], win: "Die meisten richtigen Gebiete." },
    umriss: { steps: ["Zu sehen ist nur ein *Umriss*.", "*Welches Gebiet ist das?* Eintippen – nur ein Versuch.", "Richtig = *2 Punkte* – wer als Erster richtig liegt, *+1*."], win: "Die meisten Punkte nach allen Umrissen." },
    oben: { steps: ["Ein Ort *von oben* – das Bild zoomt langsam heraus.", "*Tippe auf der Karte*, wo das ist.", "*Je näher und je früher*, desto mehr Punkte."], win: "Die meisten Punkte nach allen Bildern." },
    slf: { steps: ["Ein *Buchstabe*, sechs Kategorien.", "Zu jeder Kategorie *ein Wort* mit diesem Anfangsbuchstaben.", "Wer fertig ist, ruft *Stopp* – dann bleiben noch 10 Sekunden."], win: "Die meisten Punkte (Antworten, die *sonst keiner hat*, zählen mehr)." },
    duell: { steps: ["Ein Thema mit fester Liste, z. B. „die 10 größten Städte …“.", "*Abwechselnd* je eine Antwort nennen.", "*Falsch, doppelt oder zu spät* = Runde verloren. Sind alle gefunden, zählt die Runde nicht."], win: "Wer die meisten Runden gewinnt." },
    frage: { steps: ["Du suchst dem anderen eine von drei *Kategorien* aus, z. B. Tiere.", "Er *erfindet dazu eine knifflige Frage* samt Antwort – eine, die er selbst weiß. Du musst sie beantworten.", "*Richtig beantwortet* = Punkt für den Antwortenden, sonst für den Fragesteller."], win: "Wer die meisten Runden gewinnt." },
    siebzehn: { steps: ["Jeder bekommt *zwei Karten* (Unter 2, Ober 3, König 4, Ass 11).", "*Weitere Karte* ziehen oder *genug* – alle gleichzeitig.", "*Am nächsten an 21* gewinnt die Runde. Über 21 = raus, Gleichstand vorne zählt für keinen."], win: "Wer zuerst *3 Runden* gewinnt – nach spätestens *8 Runden* zählen die meisten Rundensiege." },
    bus: { steps: ["An jeder Station *tippen alle*: Figur oder Zahl? Höher oder tiefer? Zwischen oder außerhalb? Farbe? Wert?", "Richtig = Punkte in deinen *Topf* – die Stationen werden immer wertvoller.", "Ab Station 2 kannst du *aussteigen* und den Topf sichern. Falsch = Topf weg."], win: "Die meisten Punkte nach der Fahrt." },
    stich: { steps: ["Runde 1 mit *1 Karte*, jede Runde *eine mehr*. Alle sagen *geheim* an, wie viele Stiche sie holen.", "*Farbe bedienen* – die höchste Karte holt den Stich, *Trumpf sticht*.", "*Genau getroffen* = Punkte, daneben = Abzug."], win: "Die meisten Punkte nach allen Runden." },
    alm: { steps: ["*3 Würfel für alle* – jeder wählt einen (Gelände + Zahl).", "Bis zu *so viele Felder, wie der Würfel zeigt*, von diesem Gelände ankreuzen – zusammenhängend, Start am Hof.", "Ist eine Fläche *ganz angekreuzt*, bekommst du die Punkte, die in ihrer Ecke stehen.", "Beim *5. Gewitter* ⚡ ist der Sommer vorbei – spätestens nach 14 Wochen."], win: "Die meisten Punkte am Ende des Sommers." },
    auktion: { steps: ["Alle bekommen gleich viel *Startgeld*. Die Produkte kommen *eins nach dem anderen* dran.", "*Biete*, so oft du willst. Wer als *Letzter* übrig bleibt, kauft das Produkt zu seinem Gebot.", "Dann kommt der *echte Preis*: billiger gekauft = *Gewinn*, zu teuer = *Verlust*."], win: "Der höchste Kontostand: übriges Geld + echter Preis von allem, was man gekauft hat." },
    muenz: { steps: ["Alle starten mit *50 Münzen*. Zuerst kommt nur die *Kategorie* – jeder setzt verdeckt *5 bis 20 Münzen* (bei Rückstand bis 50).", "Dann die Frage: Antwort *eintippen*. Richtig = Einsatz *verdoppelt*, falsch = Einsatz *weg* (bei 0 gibt es eine Trostmünze).", "Zum Schluss die *Masterfrage*: alle Münzen auf vier Antworten verteilen – nur was auf der *richtigen* liegt, bleibt."], win: "Die meisten Münzen nach der Masterfrage." },
    kurios: { steps: ["Reihum *wählt jeder ein Feld* der Tafel – zu sehen ist nur ein Stichwort.", "Dann kommen *drei Aussagen* – nur eine davon stimmt.", "Die wahre erkannt = *1 Punkt*. Danach gibt es die Erklärung."], win: "Die meisten richtig erkannten Aussagen." },
    wer: { steps: ["Jeder bekommt *geheim eine Person* – alle anderen sehen sie samt Steckbrief, nur du nicht.", "Wer dran ist, stellt *Ja/Nein-Fragen* über sich – die anderen antworten per Knopf.", "Bei *Ja* darfst du weiterfragen, bei *Nein* ist der Nächste dran. *Raten* geht, wenn du dran bist."], win: "Wer in der ersten erfolgreichen Runde richtig rät, *gewinnt mit*." },
    jagd: { steps: ["*Versteck dein Wild* im eigenen Revier: Fuchs, Hirschpaar, Gamsrudel, Murmeltiere.", "Das Los bestimmt den Start. Ihr schießt *reihum* ins Revier des Nachbarn und spielt die letzte Runde zu Ende. *Angeschossen?* Schieß neben den Treffern dieses Tiers weiter, bis du daneben schießt oder es erlegst. Eine *Fuchsspur* 🐾 heißt: Der Fuchs steht direkt daneben.", "Schluss ist, sobald einer *alles Wild* seines Nachbarn erlegt hat."], win: "Wer zuerst *alles Wild* seines Nachbarn erlegt." },
  };
  // „Etappensieg: …“ passend zur Kurzfassung (Rundenzahl usw. aus den Etappen-Einstellungen)
  function winText(game, o) {
    o = o || {};
    const n = (k, one, many) => `*${k} ${k === 1 ? one : many}*`;
    switch (game) {
      case "zehn": return `Die meisten Punkte nach ${n(o.cards || 1, "Karte", "Karten")}.`;
      case "wand": return `Die meisten Punkte, wenn die Wand mit ${n(o.n || 5, "Kategorie", "Kategorien")} gespielt ist.`;
      case "hl": return `Die meisten Punkte in ${n(o.cats || 2, "Kategorie", "Kategorien")} mit je 6 Vergleichen – Serien bringen mehr.`;
      case "schaetzen": return `Die meisten Punkte nach ${n(o.rounds || 5, "Schätzfrage", "Schätzfragen")}.`;
      case "hinweis": return `Die meisten Punkte nach ${n(o.rounds || 4, "Begriff", "Begriffen")}.`;
      case "geo": return `Die meisten Punkte nach ${n(o.rounds || 5, "Ort", "Orten")}.`;
      case "land": return `Die meisten Punkte nach ${n(o.rounds || 8, "Gebiet", "Gebieten")}.`;
      case "umriss": return `Die meisten Punkte nach ${n(o.rounds || 6, "Umriss", "Umrissen")}.`;
      case "oben": return `Die meisten Punkte nach ${n(o.rounds || 3, "Bild", "Bildern")}.`;
      case "slf": return `Die meisten Punkte nach ${n(o.rounds || 2, "Buchstabe", "Buchstaben")} (Antworten, die *sonst keiner hat*, zählen mehr).`;
      case "siebzehn": return `Wer zuerst ${n(o.wins || 3, "Runde", "Runden")} gewinnt – nach spätestens *${o.maxRounds || 8} Runden* zählen die meisten Rundensiege.`;
      case "bus": return `Die meisten Punkte nach ${n(o.rounds || 3, "Runde", "Runden")}.`;
      case "stich": return `Die meisten Punkte nach ${n(o.rounds || 4, "Runde", "Runden")} (1 bis ${o.rounds || 4} Karten).`;
      case "alm": return o.weeks ? `Die meisten Punkte nach ${n(o.weeks, "Woche", "Wochen")}.` // Turniere, die noch mit Wochenzahl geplant wurden
        : "Die meisten Punkte, wenn der Sommer vorbei ist – beim *5. Gewitter*, spätestens nach *14 Wochen*.";
      case "jagd": return o.rounds ? `Die meisten Punkte für Treffer und erlegtes Wild nach ${n(o.rounds, "Runde", "Runden")}.` // Turniere, die noch mit Rundenzahl geplant wurden
        : "Wer zuerst *alles Wild* seines Nachbarn erlegt – die laufende Runde wird zu Ende gespielt. Für die übrigen Plätze zählen die getroffenen Tierfelder.";
      case "kurios": return `Die meisten richtig erkannten Aussagen – jeder wählt ${n(o.per || 3, "Feld", "Felder")}.`;
      case "muenz": return `Die meisten Münzen nach ${n(o.per || 4, "Frage", "Fragen")} und der Masterfrage.`;
      case "auktion": return `Der höchste Kontostand nach ${n(o.per || 5, "Produkt", "Produkten")}: übriges Geld + echter Preis von allem, was man gekauft hat.`;
      case "duell": return `Wer zuerst ${n(o.target || 3, "Runde", "Runden")} gewinnt.`;
      case "frage": return `Wer zuerst ${n(o.target || 3, "Runde", "Runden")} gewinnt – der andere darf noch *ausgleichen*, wenn er eine Frage weniger gestellt hat. Gleichstand = geteilter Sieg.`;
      case "wer": return "Nach dem ersten Treffer dürfen die übrigen Spieler der Runde *gleichziehen*.";
    }
    return HOWTO[game] ? HOWTO[game].win : "";
  }
  // „So geht's“ für Spiele, die es nur einzeln gibt (gemeinsame Erklärkarte beim Spielstart)
  const HOWTO_SOLO = {
    watten: { steps: ["Jeder bekommt *5 Karten*. Der Nicht-Geber sagt den *Schlag*, der Geber den *Trumpf* – durch Tippen auf eine eigene Karte.", "Reihum je eine Karte legen. Am höchsten sticht der *Gute* (Trumpf einen Rang über dem Schlag), dann der *Rechte* (Schlag in Trumpffarbe), dann die übrigen Schläge und Trümpfe. Wer *3 Stiche* hat, gewinnt die Runde.", "*Bieten* erhöht den Wert der Runde – wer ablehnt, gibt die Runde ab."] },
    schnapsen: { steps: ["Jeder bekommt *5 Karten*, die aufgedeckte Karte unter dem Talon zeigt *Trumpf*.", "Stiche holen und Augen sammeln – König und Ober derselben Farbe *ansagen* (20, in Trumpf 40).", "Wer zuerst *66 Augen* hat, gewinnt die Runde – je nach Vorsprung 1 bis 3 Punkte."] },
    wer: { steps: ["Jeder bekommt *geheim eine Person* – alle anderen sehen sie samt Steckbrief, nur du nicht.", "Wer dran ist, stellt *Ja/Nein-Fragen* über sich – die anderen antworten per Knopf.", "Bei *Ja* darfst du weiterfragen, bei *Nein* ist der Nächste dran. *Raten* geht, wenn du dran bist."] },
    tick: { steps: ["Alle sehen eine *Skala* zwischen zwei Gegensätzen – Felder 1 bis 10.", "Wer dran ist, bekommt *geheim eine Zahl* und nennt etwas, das für ihn genau dazu passt.", "Die anderen *tippen die Zahl* – je näher dran, desto mehr Punkte."] },
    kurios: { steps: ["Reihum *wählt jeder ein Feld* der Tafel – zu sehen ist nur ein Stichwort.", "Dann kommen *drei Aussagen* – nur eine davon stimmt.", "Die wahre erkannt = *1 Punkt*. Danach gibt es die Erklärung."] },
    auktion: { steps: ["Alle bekommen gleich viel *Startgeld*. Die Produkte kommen *eins nach dem anderen* dran.", "*Biete*, so oft du willst. Wer als *Letzter* übrig bleibt, kauft das Produkt zu seinem Gebot.", "Dann kommt der *echte Preis*: billiger gekauft = *Gewinn*, zu teuer = *Verlust*."] },
    muenz: { steps: ["Alle starten mit *50 Münzen*. Zuerst kommt nur die *Kategorie* – jeder setzt verdeckt *5 bis 20 Münzen* (bei Rückstand bis 50).", "Dann die Frage: Antwort *eintippen*. Richtig = Einsatz *verdoppelt*, falsch = Einsatz *weg* (bei 0 gibt es eine Trostmünze).", "Zum Schluss die *Masterfrage*: alle Münzen auf vier Antworten verteilen – nur was auf der *richtigen* liegt, bleibt."] },
  };
  const ORDER = ["zehn", "wand", "hl", "schaetzen", "hinweis", "kurios", "auktion", "muenz", "wer", "geo", "land", "umriss", "oben", "siebzehn", "stich", "bus", "alm", "jagd", "slf", "duell", "frage"];
  // Fertige Mischungen je nach Stimmung (null = alle Spiele); setzen nur die Haken bei „Mit dabei“
  const MIXES = {
    alle: { icon: "🎲", name: "Bunt gemischt", games: null },
    wissen: { icon: "🧠", name: "Wissensabend", games: ["zehn", "wand", "hl", "schaetzen", "hinweis", "kurios", "auktion", "muenz", "duell"] },
    welt: { icon: "🗺️", name: "Rund um die Welt", games: ["geo", "land", "umriss", "oben"] },
    gaudi: { icon: "🎉", name: "Gaudi", games: ["bus", "siebzehn", "stich", "slf", "frage", "alm", "jagd", "kurios", "auktion", "muenz", "wer"] },
    karten: { icon: "🃏", name: "Kartenabend", games: ["siebzehn", "stich", "bus"] },
    kurz: { icon: "⚡", name: "Kurz & schnell", games: ["hl", "schaetzen", "bus", "siebzehn", "oben", "geo"] },
    // allein spielbar und ohne Fragenvorrat (nur Karten, Würfel, Buchstaben)
    solo: { icon: "🙋", name: "Allein & ohne Verbrauch", games: ["siebzehn", "bus", "alm", "slf"] },
  };
  // Glücksspiele: allein immer dabei, ab 2 Spielern nur, wenn der Gastgeber sie eigens anhakt (on) – sonst entscheidet
  // in einem Turnier zu zweit reines Glück über einen ganzen Etappensieg. Der Kartenabend hakt sie gleich mit an.
  const LUCK = ["siebzehn", "bus"];
  const mixOff = (key) => { const m = MIXES[key]; return m && m.games ? ORDER.filter((k) => !m.games.includes(k)) : []; };
  const mixOn = (key) => key === "karten" ? LUCK.slice() : [];
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const mixOf = (off, on, players) => Object.keys(MIXES).find((k) => same(mixOff(k), off)
    && (players < 2 || same(mixOn(k).filter((g) => !off.includes(g)), (on || []).filter((g) => LUCK.includes(g) && !off.includes(g))))) || null;
  // Themenabende: alle Etappen mit passenden Inhalten
  const THEMES = { mix: { name: "Gemischt" }, suedtirol: { name: "Südtirol" }, welt: { name: "Welt" } };
  // Schwierigkeit für die Spiele mit Stufen (Wo liegt das?, Länder finden, Umriss-Rätsel); „Gemischt“ = bisheriges Verhalten
  // (Höher oder tiefer: deutliche bzw. knappe Vergleiche; Stadt, Land, Fluss bei „Leicht“ nur leichte Buchstaben)
  const LEVELS = { leicht: { name: "Leicht", desc: "bekannte Orte, deutliche Vergleiche, leichte Buchstaben" }, gemischt: { name: "Gemischt", desc: "wie es kommt" }, profi: { name: "Profi", desc: "schwere Orte, knappe Vergleiche" } };
  // Auszeichnungen bei der Siegerehrung (je Art von Spiel)
  const KIND_TITLES = { karte: "🧭 Kartenleser", wissen: "📚 Wandelndes Lexikon", wort: "✍️ Wortakrobat", karten: "🎴 Kartenhai" };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // Welche Spiele kommen in Frage? Zweier-Spiele nur bei genau zwei Spielern.
  function eligible(off, players, on) {
    return ORDER.filter((k) => !(off || []).includes(k) && (!STAGES[k].two || players === 2) && (!STAGES[k].min2 || players >= 2)
      && (!STAGES[k].minPlayers || players >= STAGES[k].minPlayers)
      && (!LUCK.includes(k) || players < 2 || (on || []).includes(k)));
  }

  // Bunt gemischt: die bisher beabsichtigte Mischung beibehalten, aber über die gesamte geplante
  // Reihenfolge ausgleichen. So geht kein Restspiel aus dem Beutel verloren.
  const GROUP_OF = (g) => ({ wissen: "wissen", karte: "karte", wort: "wort" })[STAGES[g].kind] || "spiel";
  // Zielverteilung wie bisher beabsichtigt: ca. 34 % Wissen, 27 % Spielen, je 19,5 % Wort und Landkarten.
  const GROUP_W = { wissen: 1.75, spiel: 1.4, wort: 1, karte: 1 };
  const countOf = (out, pred) => out.reduce((n, g) => n + (pred(g) ? 1 : 0), 0);
  function leastUsed(games, out) {
    const counts = games.map(g => countOf(out, x => x === g));
    const min = Math.min(...counts);
    return games.filter((g, i) => counts[i] === min);
  }
  function chooseStage(games, out, weighted) {
    if (games.length === 1) return games[0];
    const prev = out[out.length - 1], different = games.filter(g => g !== prev);
    const groupAlt = different.filter(g => !prev || GROUP_OF(g) !== GROUP_OF(prev));
    const kindAlt = different.filter(g => !prev || STAGES[g].kind !== STAGES[prev].kind);
    if (weighted) {
      // Bei gemischter Auswahl folgen, wenn möglich, unterschiedliche Hauptgruppen aufeinander.
      const eligible = groupAlt.length ? groupAlt : kindAlt.length ? kindAlt : different;
      const groups = [...new Set(eligible.map(GROUP_OF))];
      const load = gr => countOf(out, g => GROUP_OF(g) === gr) / GROUP_W[gr];
      const min = Math.min(...groups.map(load));
      // Zufall unter den Gruppen, die gegenüber ihrem Soll ungefähr gleichauf liegen.
      const choices = groups.filter(gr => load(gr) <= min + 0.8);
      let r = Math.random() * choices.reduce((n, gr) => n + GROUP_W[gr], 0), group = choices[choices.length - 1];
      for (const gr of choices) { r -= GROUP_W[gr]; if (r < 0) { group = gr; break; } }
      const pool = leastUsed(eligible.filter(g => GROUP_OF(g) === group), out);
      return pick(pool);
    }
    // Bei einer benutzerdefinierten Mischung bekommt jedes ausgewählte Spiel gleich viele
    // Etappen. Abwechslung ist ein Vorrang unter den am seltensten gespielten Spielen.
    const pool = leastUsed(different, out);
    const varied = pool.filter(g => !prev || GROUP_OF(g) !== GROUP_OF(prev));
    const variedKind = pool.filter(g => !prev || STAGES[g].kind !== STAGES[prev].kind);
    return pick(varied.length ? varied : variedKind.length ? variedKind : pool);
  }
  function buildPlan(games, n, theme, level, prevPlan, bagIn, weighted) {
    const out = (prevPlan || []).map(x => x.game), start = out.length;
    games = [...new Set(games)].filter(g => STAGES[g]);
    if (games.length) for (let i = 0; i < n; i++) out.push(chooseStage(games, out, weighted));
    const plan = out.slice(start).map(game => ({ game, opts: stageOpts(game, theme, level) }));
    plan.bag = []; // alte Spielstände/API bleiben kompatibel; die Historie ersetzt den Beutel
    return plan;
  }
  // Wenn jemand pausiert, hinzukommt oder geht: unzulässige zukünftige Etappen ersetzen,
  // niemals abgeschlossene Spiele oder die Auswahl des Gastgebers ändern.
  function reconcilePlan(q, players) {
    const games = eligible(q.opts.off, players, q.opts.on);
    if (!games.length) return false;
    const first = q.idx + 1;
    const bad = q.plan.findIndex((st, i) => i >= first && !games.includes(st.game));
    if (bad >= 0) {
      const prefix = q.plan.slice(0, bad);
      const repl = buildPlan(games, q.plan.length - bad, q.opts.theme, q.opts.level, prefix, null, !q.opts.off.length);
      q.plan = prefix.concat(repl); q.bag = [];
      if (bad === first) {
        q.ready = {};
        if (q.joker) Object.keys(q.joker).forEach(id => { if (q.joker[id] === first) delete q.joker[id]; });
        q.skipped = null;
      }
    }
    return true;
  }
  // Etappen nachziehen: es sind immer mindestens drei Etappen über die aktuelle hinaus geplant (das Ende ist offen)
  function extendPlan(q, players) {
    const need = q.idx + 4 - q.plan.length;
    if (need <= 0) return;
    const games = eligible(q.opts.off, players || q.players || 2, q.opts.on), add = buildPlan(games.length ? games : [q.plan[q.plan.length - 1].game], need, q.opts.theme, q.opts.level, q.plan, q.bag, !q.opts.off.length);
    q.bag = add.bag; q.plan.push(...add);
  }

  // Kurzfassung je Spiel – großzügige Zeiten, damit es nicht hektisch wird; theme: mix | suedtirol | welt
  const HL_ST = ["suedtirolBerge", "gemeinden", "orteHoehe", "entfernung"];
  function stageOpts(game, theme, level) {
    const st = theme === "suedtirol", w = theme === "welt";
    // „Gemischt“: Weltkarte bei Ländern/Umrissen leicht (sonst zu viele unbekannte Kleinstaaten); „Leicht“/„Profi“ gelten überall
    const lv = (region) => level === "leicht" || level === "profi" ? level : region === "welt" ? "leicht" : "gemischt";
    const pro = level === "profi";
    switch (game) {
      case "zehn": return st ? { sets: ["suedtirol"], cards: 3 } : { cards: 3 };
      case "wand": return { n: 5, theme: st ? "suedtirol" : w ? "welt" : null }; // 5 Kategorien ausgelost (20 Felder)
      case "hl": return { ...(st ? { cats: 2, only: HL_ST } : w ? { cats: 2, not: HL_ST } : { cats: 2 }), level: LEVELS[level] ? level : "gemischt" };
      case "geo": return { mode: "karte", region: pick(st ? ["suedtirol"] : w ? ["europa", "welt"] : ["suedtirol", "italien", "dach", "europa", "welt"]), level: LEVELS[level] ? level : "gemischt", rounds: 5, timer: "t60" };
      case "oben": return { mode: "oben", rounds: 3 };
      case "land": { // 8 Gebiete: Österreich (9, auf „Leicht“ 5) und Deutschland auf „Leicht“/„Profi“ (9/7) haben zu wenige
        const region = pick(st ? ["it", "it", "europa"] : w ? ["welt", "afrika", "asien", "amerika", "europa"] : ["europa", "europa", "welt", "afrika", "asien", "amerika", ...(level === "gemischt" ? ["de"] : []), "it"]);
        return { region, level: lv(region), rounds: 8, timer: "t45", free: true }; } // 45 s: kleine Länder muss man erst suchen
      // Umrisse von Bundesländern/Regionen sind kaum zu erkennen – nur bei „Profi“ (Österreich hat dort zu wenige Gebiete)
      case "umriss": { const region = pick(st ? (pro ? ["europa", "it"] : ["europa"]) : w ? ["welt", "europa"] : ["europa", "welt", ...(pro ? ["de", "it"] : [])]);
        return { mode: "umriss", region, level: lv(region), rounds: 6 }; }
      case "schaetzen": return { mode: "schaetzen", rounds: 5, theme: st ? "suedtirol" : w ? "allgemein" : "mix" };
      case "hinweis": return { mode: "hinweis", rounds: 4, theme: st ? "suedtirol" : w ? "allgemein" : "mix" };
      case "siebzehn": return { mode: "siebzehn", wins: 3, maxRounds: 8 };
      case "stich": return { mode: "stich", rounds: 4 };
      case "bus": return { mode: "bus", rounds: 3 };
      // Südtirol-Paket nur beim Thema Südtirol, sonst jedes Mal neu: sechs zufällige Kategorien
      case "slf": return { ...(st ? { preset: "suedtirol", rounds: 2, timer: "stopp" } : { preset: "zufall", rounds: 2, timer: "stopp" }), letters: level === "leicht" ? "leicht" : "alle" };
      case "alm": return { length: "normal", map: "zufall" }; // ganzer Sommer: bis zum 5. Gewitter, höchstens 14 Wochen, Tal ausgelost
      case "jagd": return { length: "ganz", map: "zufall" }; // bis einer alles Wild seines Nachbarn erlegt hat, Jagdgebiet ausgelost
      case "kurios": return { per: 3 }; // jeder wählt 3 Felder
      // erster Treffer mit Nachzug, mit Bereich-Hinweis; nur sehr bekannte Personen (bei „Profi“ alle). Fragen laut oder getippt wie in der Lobby
      case "wer": return { theme: st ? "suedtirol" : "mix", level: pro ? "alle" : level === "leicht" ? "leicht" : "normal", hint: "bereich", end: "erster" };
      case "auktion": return { per: 5, reveal: "ende", hammer: "aus" }; // 5 Produkte, Kassensturz am Ende, ohne Zeitdruck
      case "muenz": return { per: 4, theme: st ? "suedtirol" : w ? "welt" : "mix" }; // 4 Fragen + Masterfrage, Südtirol-Fragen zuerst bzw. ohne
      case "duell": return { target: 3, timer: "0" }; // ohne Zeitlimit
      case "frage": return { target: 3, write: "0", answer: "0", choices: "3" }; // der Antwortende sucht aus drei Kategorien aus
    }
    return {};
  }

  function create(opts, players, active = players) {
    const length = normalizeLength(opts && opts.length);
    const theme = THEMES[opts && opts.theme] ? opts.theme : "mix";
    const level = LEVELS[opts && opts.level] ? opts.level : "gemischt";
    const games = eligible(opts && opts.off, active, opts && opts.on);
    if (!games.length) return null;
    const joker = !(opts && opts.joker === false), n = Math.max(1, players || 1);
    const plan = buildPlan(games, 4, theme, level, null, null, !((opts && opts.off) || []).length); // nichts abgewählt = „Bunt gemischt“
    return { opts: { length, off: (opts && opts.off) || [], on: ((opts && opts.on) || []).filter((g) => LUCK.includes(g)), theme, level, joker }, plan, bag: plan.bag, players: n, target: targetFor(length, n),
      idx: -1, pts: {}, stages: [], step: "intro", ready: {}, done: false, winners: null,
      joker: {} }; // joker: Spieler-ID -> Etappe, in der sein Joker zählt (einmal pro Turnier)
  }

  // Platzierungen einer Etappe in Felder umrechnen (Gleichstand = gleicher Platz, die höheren Felder)
  function placePoints(scores, ids, jokers) {
    const sorted = ids.slice().sort((a, b) => (scores[b] || 0) - (scores[a] || 0)), n = ids.length;
    const out = {};
    sorted.forEach((id) => {
      const place = sorted.findIndex((x) => (scores[x] || 0) === (scores[id] || 0)); // erster mit gleicher Punktzahl
      const p = fieldsFor(place + 1, n), joker = !!(jokers && jokers.includes(id));
      out[id] = { place: place + 1, base: p, pts: p * (joker ? 2 : 1), score: scores[id] || 0, joker };
    });
    return out;
  }

  // Etappe abschließen: Felder gutschreiben, Ergebnis merken. Wer das Ziel erreicht, ist Stubenmeister –
  // schaffen es mehrere in derselben Etappe, gewinnt, wer weiter darüber hinaus käme (sonst gemeinsam).
  function finishStage(q, scores, ids) {
    const jokers = Object.keys(q.joker || {}).filter((id) => q.joker[id] === q.idx);
    // spielen mehr mit als beim Start (z. B. jemand kam später dazu), wächst das Ziel mit – kürzer wird es nie
    q.target = Math.max(q.target, targetFor(q.opts.length, ids.length)); q.players = Math.max(q.players || 1, ids.length);
    const res = placePoints(scores, ids, jokers);
    Object.entries(res).forEach(([id, r]) => { q.pts[id] = (q.pts[id] || 0) + r.pts; });
    const now = q.plan[q.idx], hits = now.game === "jagd" && !(now.opts && now.opts.rounds); // ganze Jagd: Treffer statt Punkte
    q.stages.push({ game: now.game, res, ...(hits ? { hits } : {}) });
    const top = Object.keys(q.pts).filter((id) => q.pts[id] >= q.target);
    if (top.length) { const best = Math.max(...top.map((id) => q.pts[id])); q.winners = top.filter((id) => q.pts[id] === best); q.step = "final"; }
    else { q.step = "break"; extendPlan(q); }
    q.ready = {}; q.done = false;
    return res;
  }

  // Joker setzen / zurücknehmen – vor einer Etappe (nicht vor dem Finale), einmal pro Turnier
  // Gastgeber überspringt die angekündigte Etappe: an ihre Stelle kommt ein anderes Spiel (das Turnier bleibt gleich lang).
  // Bevorzugt ein Spiel, das noch nicht im Plan ist und nicht zur selben Art wie die Nachbar-Etappen gehört.
  function skipStage(q, players) {
    const i = q.idx + 1, cur = q.plan[i];
    if (!cur || !(q.step === "intro" || q.step === "break")) return false;
    // schon abgelehnte Spiele für diese Etappe kommen nicht wieder – erst wenn alle durch sind, geht es von vorn los
    const tried = q.skipped && q.skipped.at === i ? q.skipped.tried.concat(cur.game) : [cur.game];
    const all = eligible(q.opts.off, players, q.opts.on).filter((g) => g !== cur.game);
    if (!all.length) return false;
    let games = all.filter((g) => !tried.includes(g)), fresh = tried;
    if (!games.length) { games = all; fresh = [cur.game]; }
    const prev = q.plan[i - 1], next = q.plan[i + 1], kinds = [prev, next].filter(Boolean).map((x) => STAGES[x.game].kind);
    const left = q.plan.slice(i).map((x) => x.game), done = q.plan.slice(0, i).map((x) => x.game);
    const neighbors = [prev, next].filter(Boolean).map(x => x.game);
    const score = g => (neighbors.includes(g) ? 20 : 0)
      + (neighbors.some(x => GROUP_OF(x) === GROUP_OF(g)) ? 4 : 0)
      + (kinds.includes(STAGES[g].kind) ? 1 : 0)
      + countOf(left.concat(done), x => x === g) * 2;
    const best = Math.min(...games.map(score)), game = pick(games.filter((g) => score(g) === best));
    q.plan[i] = { game, opts: stageOpts(game, q.opts.theme, q.opts.level) };
    // „statt …“ nennt das ursprünglich geplante Spiel
    q.skipped = { at: i, from: q.skipped && q.skipped.at === i ? q.skipped.from : cur.game, tried: fresh };
    q.ready = {};
    if (q.joker) Object.keys(q.joker).forEach((id) => { if (q.joker[id] === i) delete q.joker[id]; }); // Joker für diese Etappe neu überlegen
    return true;
  }

  function setJoker(q, pid, on) {
    const next = q.idx + 1;
    if (q.opts.joker === false || !(q.step === "intro" || q.step === "break") || next >= q.plan.length) return false;
    q.joker = q.joker || {};
    if (on) { if (q.joker[pid] != null && q.joker[pid] !== next) return false; q.joker[pid] = next; }
    else { if (q.joker[pid] !== next) return false; delete q.joker[pid]; }
    return true;
  }

  // Auszeichnungen aus den Etappen-Ergebnissen: beste je Spielart, Achterbahn, Aufholjagd, Joker-Glück
  function titles(q, ids) {
    const out = [], st = q.stages;
    const best = (score) => { const vals = ids.map((id) => [id, score(id)]); const max = Math.max(...vals.map((v) => v[1]));
      return max > 0 ? vals.filter((v) => v[1] === max).map((v) => v[0]) : []; };
    Object.entries(KIND_TITLES).forEach(([kind, name]) => {
      const ks = st.filter((x) => STAGES[x.game].kind === kind);
      if (ks.length < 2) return;
      const w = best((id) => ks.reduce((n, x) => n + (x.res[id] ? x.res[id].base : 0), 0));
      if (w.length && w.length < ids.length) out.push({ name, ids: w, why: `die meisten Platzpunkte in ${ks.length} ${({ karte: "Landkarten-Spielen", wissen: "Wissensspielen", wort: "Wortspielen", karten: "Kartenspielen" })[kind]}` });
    });
    if (ids.length >= 3 && st.length >= 4) {
      const swing = (id) => { const pl = st.filter((x) => x.res[id]).map((x) => x.res[id].place); return pl.length ? Math.max(...pl) - Math.min(...pl) : 0; };
      const w = best(swing);
      if (w.length && swing(w[0]) >= 2 && w.length < ids.length) out.push({ name: "🎢 Achterbahn", ids: w, why: "mal ganz vorn, mal ganz hinten" });
    }
    if (st.length >= 4) {
      const half = Math.floor(st.length / 2);
      const avg = (arr, id) => { const pl = arr.filter((x) => x.res[id]).map((x) => x.res[id].place); return pl.length ? pl.reduce((a, b) => a + b, 0) / pl.length : 0; };
      const gain = (id) => avg(st.slice(0, half), id) - avg(st.slice(half), id);
      const w = best(gain);
      if (w.length && gain(w[0]) >= 1 && w.length < ids.length) out.push({ name: "🚀 Aufholjagd", ids: w, why: "in der zweiten Hälfte deutlich besser" });
    }
    const jg = (id) => { const x = st.find((y) => y.res[id] && y.res[id].joker); return x ? x.res[id].pts / 2 : 0; };
    const wj = best(jg);
    if (wj.length && jg(wj[0]) >= 3) out.push({ name: "🃏 Glückshand", ids: wj, why: "den Joker genau richtig gesetzt" });
    return out;
  }

  function winners(q) {
    if (q.winners) return q.winners.slice();
    const max = Math.max(0, ...Object.values(q.pts));
    return Object.keys(q.pts).filter((id) => q.pts[id] === max);
  }

  root.S10Querbeet = { HOWTO_SOLO, winText, skipStage, extendPlan, reconcilePlan, fieldsFor, unitFor, targetFor, normalizeLength, LENGTHS, STAGES, HOWTO, ORDER, THEMES, LEVELS, MIXES, LUCK, mixOff, mixOn, mixOf, eligible, buildPlan, stageOpts, create, placePoints, finishStage, setJoker, titles, winners };
})(typeof window !== "undefined" ? window : globalThis);
