# Spielstube

Kleine Online-Spielesammlung für zwei oder mehr Spieler: Quiz- und Wissensspiele, Erdkunde, Karten-, Würfel- und Taktikspiele und das Stubenturnier quer durch alle Spiele.
Es braucht keinen eigenen Server. Die Schriften (Fredoka, Nunito, Noto Color Emoji für Flaggen) liegen im Ordner `fonts/` und werden nicht von Google geladen. Die Spielzüge laufen über einen öffentlichen MQTT-Vermittlungsserver (HiveMQ, bei Ausfall EMQX). Das funktioniert hinter jedem Router.

## Spielen

1. Die Seite muss für beide erreichbar sein, am einfachsten so:
   - **GitHub Pages:** Die Seite läuft über GitHub Pages, ein Push auf `main` veröffentlicht sie (die Action „Seite veröffentlichen“ legt sie in den Branch `gh-pages`, von dem Pages ausliefert).
   - **Vorschau eines Pull Requests:** Für jeden PR veröffentlicht die Action „PR-Vorschau“ die Seite unter `…/spielstube/pr-preview/pr-<Nummer>/`, der Link (mit QR-Code fürs Handy) steht als Kommentar im PR. Sie wird bei jedem Commit aktualisiert und beim Schließen wieder entfernt. Unten links steht „Vorschau PR n“; die Vorschau hat ihren eigenen Browser-Speicher, Stammstuben und Spielstände der echten Seite bleiben also unberührt. Mitspieler brauchen den Vorschau-Link, nicht den normalen.
   - Lokal testen: `python3 -m http.server 8000` und http://localhost:8000 in zwei Fenstern öffnen.
2. Einer klickt **Neue Spielstube eröffnen** und schickt den Link (`…?room=ABCDE`) oder den 5-stelligen Code.
3. Der andere öffnet den Link (oder gibt den Code ein). Dann startet der Gastgeber das Spiel.

Der Gastgeber muss die Seite offen lassen, denn das Spiel läuft in seinem Browser.
Lädt er die Seite neu, kann er mit **Laufendes Spiel fortsetzen** weitermachen. Der Mitspieler verbindet sich dann automatisch neu.

**Stammstuben:** Jede eröffnete Stube merkt sich das Gerät des Gastgebers (in der Lobby kann er ihr einen Namen geben, z. B. „Familie“). Auf der Startseite steht sie unter **Meine Stuben** → „Öffnen“ startet eine frische Lobby mit demselben Code, der alte Link gilt also wieder. Gäste finden besuchte Stuben unter **Zuletzt dabei** → „Beitreten“ (wer zu früh kommt, wartet, bis die Stube offen ist). Ist die Stube gerade schon offen (anderes Gerät/Tab), wird sie nicht ein zweites Mal geöffnet. Die Listen liegen nur im jeweiligen Browser.

Mit **Raum-Link kopieren** kommt der Beitrittslink direkt in die Zwischenablage. **Über WhatsApp einladen** öffnet eine vorbereitete Nachricht mit Code und Link. Den Chat wählst du in WhatsApp selbst aus.

Die Spielzüge sind mit einem Schlüssel aus dem Stuben-Code verschlüsselt (AES-GCM). Auch der Kanalname auf dem Server verrät den Code nicht. Nur wer den Code kennt, kann mitlesen oder mitspielen. Dafür muss die Seite über `https://` (z. B. GitHub Pages) oder `http://localhost` geöffnet werden.

## Ordner

- `index.html`, `style.css`: Einstieg und Gestaltung
- `js/`: Spiellogik, ein Skript pro Spiel; `game.js` hält alles zusammen (Verbindung, Lobby, Siegesserie); `symbole.js`: gezeichnete Spielsymbole
- `js/ansicht/`: Darstellung der einzelnen Spiele; jede Datei bekommt von `game.js` den gemeinsamen Kontext `G` (Helfer wie `esc`, `send`, `render` und aktuelle Werte wie `G.view`, `G.myId`)
- `data/`: Inhalte der Spiele (`*-data.js`, Orte, Länderkarte); `data/fragen/`: Siegesserie-Karten
- `img/`: Symbole
- `entwuerfe/`: lokale Gestaltungsentwürfe, nicht im Repo (steht in `.gitignore`)

Vor jedem Push (also jeder Veröffentlichung) einmal `./bump.sh` ausführen. Das erhöht die Versionsnummer `?v=` aller eigenen Dateien in `index.html` um eins, damit Browser nichts Altes aus dem Zwischenspeicher nehmen; dieselbe Nummer steht unten auf der Startseite. So zählt sie die Veröffentlichungen (`./bump.sh 20` setzt eine bestimmte Nummer).

## Testen

`npm test` prüft zuerst ohne Browser den Code der Ansichten (`tests/check.js`, z. B. dass keine Ansicht den gemeinsamen Kontext `G` überdeckt). Danach spielt `tests/smoke.js` jedes Spiel einmal mit Gastgeber und Gast in Chrome an und meldet JavaScript-Fehler; bei Weißt du’s? wird eine ganze Runde bis zur Auflösung durchgespielt. Die Seite selbst braucht dafür nichts, nur der Test braucht Node und ein installiertes Chrome:

```
cd tests
npm install        # einmalig
npm test           # alle Spiele (dauert gut 2 Minuten)
npm test -- watten schnapsen   # nur bestimmte Spiele
```

Der Test startet einen eigenen kleinen Webserver; die Spielzüge laufen wie beim echten Spielen über den öffentlichen MQTT-Server, es braucht also Internet. Ein anderes Chrome lässt sich mit `CHROME_PATH=…` angeben.

## Spiele

Der Gastgeber wählt in der Lobby das Spiel. Die Abschnitte hier folgen der Lobby.

**Finalrunde:** Bei Schätzen, Hinweis für Hinweis, Umriss-Rätsel, Wo liegt das?, Von oben und Länder finden zählt die letzte Runde doppelt, bei Höher oder tiefer die letzte Kategorie. Nach jeder Auflösung zeigen ▲▼ in der Spielerliste, wer Plätze gewonnen oder verloren hat.

### Stubenturnier (intern „Querbeet“)

Ein Wettlauf über ein Spielbrett, quer durch die Spiele.

- **Etappen:** Jede Etappe ist ein kleines Spiel: 3 Karten „Siegesserie“, 5 Kategorien Fragewand, 2 Kategorien Höher oder tiefer, 5 Schätzfragen, 4 Begriffe Hinweis für Hinweis, 3 Fragen pro Spieler „Kaum zu glauben“ (ab 2), 5 Produkte „Unterm Hammer“ (ab 2, Kassensturz am Ende, ohne Hammer), 4 Fragen + Masterfrage „Wer wagt, gewinnt“ (ab 2), 6 Umrisse, 5 Orte „Wo liegt das?“, 8 Gebiete „Länder finden“, 3 Bilder „Von oben“, 2 Buchstaben Stadt, Land, Fluss, Siebzehn und Vier bis 3 Rundensiege, 3 Runden Busfahrt, 4 Runden Stichhaltig (ab 3 Spielern, 1 bis 4 Karten), ein ganzer Almsommer (bis zum 5. Gewitter, höchstens 14 Wochen), eine ganze Jagd (bis einer alles Wild seines Nachbarn erlegt hat) – zu zweit auch Listen-Duell und „Weißt du’s?“ (bis 3 Punkte).
- **Ziehen:** Nach jeder Etappe ziehen die Spielfiguren vor: der Letzte bleibt stehen (±0), jeder Platz davor ein Feld mehr (Gleichstand = gleicher, besserer Platz). Gezogen wird nacheinander – zuerst wer hinten lag, zum Schluss der Etappensieger, mit „überholt!“.
- **Ziel:** **Wer zuerst das Zielfeld erreicht, ist Stubenmeister.** Es gibt kein Etappenlimit, weitere Etappen werden laufend geplant (schaffen es mehrere in derselben Etappe, gewinnt, wer weiter darüber hinaus käme). Das Zielfeld ergibt sich aus der gewählten Länge × Felder für einen Etappensieg. Für Kurz, Mittel und Lang sind das 3, 5 und 8 Etappensiege. Extra lang, Marathon und Ultramarathon entsprechen 12, 15 und 19 Siegen. Auch Punkte für andere Platzierungen und der Joker zählen zum Ziel.
- **Brett:** Holzrahmen, bunte Felder, goldenes Zielfeld; bis 8 Felder eine gerade Leiste, darüber eine Spirale. Darüber zeigt ein Tourenplan die gespielten Etappen mit Sieger und die nächsten.
- **Joker:** Jeder hat einen Joker (eine Etappe zählt für ihn doppelt – als Letzter verschenkt).
- **Einstellungen:** Themen Gemischt, Südtirol oder Welt. Schwierigkeit Leicht, Gemischt oder Profi – gilt für die Landkarten-Spiele, Höher oder tiefer und (bei „Leicht“: nur leichte Buchstaben) Stadt, Land, Fluss. Der Gastgeber kann einzelne Spiele abwählen und eine angekündigte Etappe tauschen.
- **Mischungen:** Bunt gemischt, Wissensabend, Rund um die Welt, Gaudi, Kartenabend, Kurz & schnell und „Allein & ohne Verbrauch“ (Siebzehn und Vier, Busfahrt, Almsommer, Stadt, Land, Fluss – allein spielbar, verbraucht keine Fragen).
- **Abwechslungsreiche Auslosung:** Bei „Bunt gemischt“ werden Wissens-, Landkarten-, Wort- und übrige Spiele möglichst abwechselnd gezogen (langfristig ca. 34 % Wissen, 19,5 % Landkarten, 19,5 % Wort und 27 % übrige Spiele). Innerhalb einer Gruppe kommen die einzelnen Spiele gleichmäßig dran; bei eigenen Mischungen zählt die Häufigkeit je Spiel. Ändert sich die aktive Spielerzahl, werden unzulässige zukünftige Etappen durch ausgewählte passende Spiele ersetzt und neu bestätigt.
- **Zwischen den Etappen:** Spielbrett mit Ergebnis und Stand sowie kurze Erklärung des nächsten Spiels; weiter, wenn alle „Bereit“ getippt haben.
- **Siegerehrung:** mit Auszeichnungen (Kartenleser, Wandelndes Lexikon, Wortakrobat, Achterbahn, Aufholjagd, Glückshand).

### Quiz & Wissen

- **Siegesserie:** das Quiz mit zehn Antworten pro Karte (siehe [Regeln](#regeln-kurz) und [Eigene Fragen](#eigene-fragen)).
- **Fragewand (ab 2):** Tafel aus 5 Kategorien × 4 Fragen (10, 20, 30, 50 Punkte, je schwerer, desto mehr).
  - Reihum wählt jeder ein Feld und beantwortet die Frage allein – alle Fragen auch auf der 10-Punkte-Stufe frei eintippen. Die Punktestufen unterscheiden sich durch die Schwierigkeit der Frage, nicht durch vorgegebene Auswahlantworten. Kleine Abweichungen und Tippfehler zählen; erkennt das Spiel eine Antwort nicht, sieht der Antwortende die Lösung und tippt „Weiter“ oder legt Einspruch ein, dann urteilen die anderen.
  - Falsch kostet nichts, kein Zeitlimit. Alle kommen gleich oft dran (geht es nicht auf, endet die Partie nach der letzten vollen Runde).
  - **Vorzeitiges Ende:** Steht die ganze Rangfolge rein rechnerisch fest, ist die Partie sofort vorbei – also wenn kein Spieler mehr zu einem vor ihm aufschließen kann, auch nicht, wenn er bei allen eigenen restlichen Zügen die wertvollsten offenen Felder richtig beantwortet. Solange zwei gleichauf liegen oder jemand noch gleichziehen kann, wird weitergespielt. Fehlt gerade jemand (getrennt oder pausiert), wird nicht vorzeitig beendet. Gilt auch im Stubenturnier.
  - Inhalt: 17 Kategorien mit zusammen 530 Fragen, überwiegend 7–9 pro Kategorie auf den schweren Stufen 30 und 50 (`data/fragewand-data.js`); gespielte Fragen kommen erst wieder, wenn alle dran waren.
- **Höher oder tiefer:** Ein Begriff mit Wert (z. B. „Schlern – 2.563 m“), daneben der nächste ohne Wert. Alle tippen gleichzeitig „höher“ oder „tiefer“ (bei Jahreszahlen „später“/„früher“). Gut zu zweit, ohne Zeitdruck.
  - Punkte mit **Serienbonus** (Standard): hintereinander richtig = 1, 2, 3 … Punkte, falsch setzt die Serie zurück (Punkte bleiben), jede Kategorie beginnt neu; wahlweise „Einfach“ (jeder richtige Tipp 1 Punkt).
  - 25 Kategorien (Gipfel der Alpen & Südtirols, Südtiroler Gemeinden, Seen, Bauwerke, Bauwerke – was ist älter? (mit „v. Chr.“), Geschichte, Filme, Essen – Kalorien, Tiere – Gewicht/Lebenserwartung, Olympische Medaillen (nach Person), Lieder (auch deutsch- und italienischsprachige), Marken – was ist älter?, Wie alt wurden sie?, Entfernung von Bozen, Orte in Südtirol – wie hoch?, Tiere – Tempo, Tiere – Herzschlag, Zucker, Was wiegt mehr?, Sportgeräte – wie schwer?, Wie groß ist das Spielfeld?, Wie viele sind es?, Wie lange dauert das?, Erfindungen des Alltags) – bewusst mit Werten, die man vergleichen, aber kaum genau wissen kann, damit es sich vom Schätzen unterscheidet.
  - Ähnliche Kategorien bilden Gruppen (Jahreszahlen, Tiere, Südtirol, Gewichte) – pro Spiel kommt aus jeder Gruppe höchstens eine. Je 6 Vergleiche; Länge 3, 5 oder 8 Kategorien. Schwierigkeit: Leicht (nur deutliche Unterschiede, mindestens 1,5-fach bzw. 15 Jahre), Gemischt oder Profi (möglichst knappe Vergleiche).
- **Schätzen:** Zahlenfrage, am nächsten dran = 3/2/1 Punkte, Volltreffer +1. 133 Fragen, davon 37 zu Südtirol – bewusst eher Zahlen, die man überlegen statt wissen muss; keine Überschneidung mit Höher oder tiefer.
- **Hinweis für Hinweis:** fünf Hinweise von schwer bis leicht, alle 10 Sekunden ein neuer, nur ein Versuch – früh richtig = mehr Punkte (5 … 1). Wird eine richtige Antwort nicht erkannt, kann man bei der Auflösung Einspruch einlegen; ein Mitspieler entscheidet, und zählt sie, gibt es die Punkte für den Hinweis, bei dem geantwortet wurde. 180 aktive Begriffe (davon 52 zu Südtirol; ältere Dubletten bleiben für laufende Spielstände gespeichert), jeder mit Thema (`th`: Personen, Orte, Natur, Essen, Dinge, Figuren, Bräuche, Sport – noch nicht auswählbar).
- **Kaum zu glauben (ab 2):** kuriose Fragen statt Schulwissen.
  - Auf einer Tafel (9, 12 oder 16 Felder) zeigt jedes Feld nur ein Stichwort (z. B. „🐙 Kraken“). Reihum wählt jeder ein Feld; dann erscheinen drei Aussagen, nur eine stimmt. Richtig = 1 Punkt, falsch kostet nichts; danach eine kurze Erklärung. Alle kommen gleich oft dran (wie bei der Fragewand). Auch als Querbeet-Etappe (jeder wählt 3 Felder).
  - Inhalt: 320 aktive Fragen in `data/kurios-data.js` (22 weitere archiviert; alte Schlüssel bleiben gültig), jede mit Thema (`th`: Tiere, Essen, Natur, Weltall, Mensch, Erdkunde, Alltag, Geschichte, Sprache, Erfindungen, Sport, Alpen, Kultur) – noch nicht auswählbar. Wahre Aussagen werden redaktionell geprüft, Mythen höchstens als falsche; Antwortreihenfolge unabhängig pro Feld gemischt. Plausible und sprachlich vergleichbare Alternativen erschweren das Erraten anhand formaler Muster. Gespielte Fragen kommen erst wieder, wenn alle dran waren.
- **Unterm Hammer (ab 2, Prototyp):** Versteigerung mit echten Preisen.
  - Ein Sortiment (6, 8 oder 10 Produkte) kommt nacheinander unter den Hammer – welche Produkte noch kommen, sieht man nicht, nur wie viele; alle haben das gleiche Startgeld. Jeder bietet, wann er will (Schnellknöpfe auf glatte Euro, mindestens +5/+10/+25/+100 € über dem Höchstgebot, oder eigener Betrag auf den Cent genau, z. B. „12,49“; ohne Zeitdruck); Gebote sind feste Beträge – kommt eines zu spät, weil schon jemand höher geboten hat, wird es abgelehnt. Aussteigen gilt für das ganze Produkt; sind alle außer dem Höchstbietenden draußen, fällt der Hammer. Bietet keiner, bleibt es unverkauft. Der Gastgeber kann jemanden, der nicht reagiert, aussteigen lassen (⏭). Wahlweise mit **Auktionshammer** (Lobby: aus / 15 / 30 Sekunden): Kommt so lange nach dem letzten Gebot kein höheres, fällt der Hammer von selbst – ein Balken läuft ab, in den letzten 6 Sekunden „Zum Ersten / Zum Zweiten / Zum Dritten“ mit Ton. Der Hammer läuft erst, wenn jemand geboten hat; die Restzeit wird übertragen, nicht die Uhrzeit (Geräteuhren gehen verschieden). Unter dem Produkt stehen groß die Kontostände aller Spieler (übriges Geld, Zahl der Käufe) mit „bietet mit / führt / raus“.
  - **Kassensturz (Standard):** Nach dem Zuschlag sieht man nur, wer wie viel bezahlt hat; in der Spielerliste stehen Restgeld und Zahl der Käufe, kein Stand. Erst am Ende werden die echten Preise Produkt für Produkt aufgedeckt, als kleine Show (ca. 5 Sekunden je Produkt): Produkt und Kaufpreis erscheinen, „?“ mit Trommelwirbel, dann zählt der echte Preis hoch, die Differenz springt auf und der große Kontostand des Käufers (Startgeld ± Differenzen) zählt mit; danach „Nächstes Produkt“ oder „Alle aufdecken“, am Ende das Treppchen. Bei „Bewegung reduzieren“ im System steht alles sofort da. So bleibt bis zum Schluss offen, wer vorne liegt. In der Lobby umstellbar auf „Nach jedem Zuschlag“ (Preis gleich nach dem Hammer).
  - Wertung: **Endstand = übriges Geld + echter Wert aller gekauften Produkte** (gleichbedeutend: Startgeld + Σ echter Preis − Gebot). Unter Wert gekauft = Plus, überboten = Minus, nicht ausgegebenes Geld zählt mit. Der höchste Endstand gewinnt.
  - Startgeld: 60 % des Sortimentswerts geteilt durch die Spielerzahl, aber mindestens 110 % des teuersten Produkts (sonst würde es zum Wettrennen, wer zuerst alles setzt). Weil in jeder Partie ein teures Produkt dabei ist, ist das Geld bei vielen Spielern eher reichlich – da übriges Geld mitzählt, ist das kein Nachteil.
  - Inhalt: 136 Produkte in 7 Kategorien, alle ab 10 € (darunter wäre die Differenz zum echten Preis zu klein, um etwas zu entscheiden), ausgerichtet auf Südtirol (Ämter und Alltag vor allem aus Italien, dazu Nachbarn mit Bezug wie Brenner, Vignette, Oktoberfest) (Technik, Spiel & Bauen, Ämter & Dokumente, Reisen & Sehenswürdigkeiten, Unterwegs/Alltag & Abos, Südtirol & Dolomiten, Sport) in `data/auktion-data.js` – nur mit festem, nachprüfbarem Preis (Herstellerpreise, Gebühren für Dokumente und Leistungen, Eintritte, Abos, offizielle Ticket-Nennwerte – keine Strafen oder Steuern, die man ja nicht kauft), Stand 2025/26. Jedes Produkt hat einen Steckbrief, der beim Bieten unter dem Namen steht (was es ist, nie ein Hinweis auf den Preis), und eine Preisangabe mit Stand, die erst beim Aufdecken erscheint. Pro Partie höchstens 1–2 Produkte je Kategorie, immer günstige (10–50 €), mittlere und teure (über 250 €) dabei. Gespielte Produkte kommen erst wieder, wenn alle dran waren. Preise stehen mit Cent in den Daten (z. B. 899,99 €), gerechnet wird intern in Cent. Preise ändern sich (2026 z. B. Konsolen, Apple, Kindle wegen teurer Speicherchips) – vor dem Veröffentlichen prüfen. Im Stubenturnier als Etappe mit 5 Produkten (Mischungen Wissensabend und Gaudi).
- **Wer wagt, gewinnt (ab 2, Entwurf):** Quiz mit Münzeinsätzen.
  - Alle starten mit **50 Münzen**. 6, 8 (Standard) oder 10 Fragen, möglichst aus unterschiedlichen Kategorien. Zuerst erscheint nur die Kategorie, alle setzen **verdeckt und gleichzeitig** (mindestens 5 und höchstens 20 Münzen, ab 20/40/60 Münzen Rückstand bis zu 30/40/50, maximal das eigene Guthaben). Dann kommt die Frage, alle tippen ihre Antwort verdeckt ein (Abgleich wie bei der Fragewand: Tippfehler, Umlaute, Groß/Klein, Schreibvarianten, Zahlen auch als Wort). Nicht erkannte Antworten kann der Gastgeber bei der Auflösung mit „zählt doch“ als richtig werten. Richtig = Einsatz verdoppelt, falsch = Einsatz weg; wer auf 0 fällt, bekommt eine **Trostmünze**. Einsätze und Antworten gehen nur privat an den jeweiligen Spieler und werden erst bei der Auflösung aufgedeckt.
  - `data/muenz-data.js` enthält 400 aktive Fragen. Die interne Schwierigkeit bleibt verborgen. Die Auswahl zielt auf 20 % leichte, 50 % mittlere, 25 % schwere und 5 % sehr schwere Fragen. Themen und noch ungespielte Fragen haben Vorrang. Alte Fragen im Archiv dienen nur laufenden Spielständen. Mit `node tests/muenz.js` lassen sich Auswahl und Einsätze prüfen.
  - **Masterfrage** zum Schluss: eine Schätzfrage aus einem eigenen Pool mit vier aufsteigenden Zahlen. Für jede Frage sind plausible Alternativen hinterlegt. Die drei Abstände unterscheiden sich. Die richtige Position wird unabhängig von den Abständen ausgelost. Jeder verteilt **alle** Münzen auf die vier Antworten und behält nur, was auf der richtigen liegt. Die meisten Münzen gewinnen.
  - Fragen: eigener Pool in `data/muenz-data.js` (178 Fragen, 18 davon zu Südtirol), absichtlich keine aus der Fragewand. Jede Frage hat ihre eigene Kategorie mit Symbol (z. B. „Opern“, „Sagen“, „Meerengen“), die vor dem Setzen erscheint, aber nichts verrät; viele Kategorien gibt es nur für eine Frage. In einer Partie kommt jede Kategorie höchstens einmal. Gespielte Fragen kommen erst wieder, wenn alle dran waren. Die Masterfrage ist nie dieselbe wie eine der normalen Fragen. Der Gastgeber kann „Nicht warten“ tippen: Fehlende setzen dann den Mindesteinsatz, antworten nicht bzw. verteilen gleichmäßig. Im Stubenturnier als Etappe mit 4 Fragen + Masterfrage (ab 2, Mischungen Wissensabend und Gaudi; beim Thema Südtirol kommen Südtirol-Fragen und eine Südtirol-Masterfrage zuerst, beim Thema Welt keine).
- **Listen-Duell (zu zweit):** Thema mit fester Antwortliste (120 Themen, bewusst eher lange Listen, die keiner ganz kennt), abwechselnd eine Antwort nennen – wer patzt, wiederholt oder die Zeit überzieht, verliert die Runde. Sind alle Antworten gefunden, zählt die Runde nicht (sonst entschiede bei bekannten Listen nur, wer anfängt).
- **Weißt du’s? (zu zweit):** Der Antwortende schiebt dem Fragesteller eine von drei Kategorien zu (in der Lobby auch „1 vorgegeben“). Der tippt dazu eine Frage samt Antwort, die er selbst weiß, der andere aber vielleicht nicht; der andere beantwortet sie. Wird eine Antwort nicht erkannt, sieht der Antwortende die Lösung und kann „Weiter“ tippen oder Einspruch einlegen (dann entscheidet der Fragesteller). Passen und Beschwerde über unpassende Fragen möglich (zählt eine Runde nicht, fragt derselbe noch einmal). Hat einer die Zielpunkte, darf der andere noch seine Frage stellen, wenn er eine weniger gestellt hat und damit gleichziehen kann; steht es danach gleich, ist es ein geteilter Sieg (auch im Stubenturnier). 19 Kategorien (`data/frage-data.js`).
- **Wer bin ich? (ab 2):** Jeder bekommt geheim eine Person, reihum stellt man Ja/Nein-Fragen.
  - Inhalt: 600 Personen – Musik, Sport, Film und Fernsehen, Politik (international, Italien, Deutschland, Österreich, Südtirol), Geschichte, Wissenschaft, Kunst, Italien, Südtirol & Alpen, aktuelle Stars, Märchen-, Kinder- und Filmfiguren (`data/wer-data.js`). Leicht enthält unmarkierte Einträge, Normal zusätzlich `mittel`, Schwer auch `sch`. Das Stubenturnier nutzt dafür Leicht, Gemischt und Profi.
  - Alle anderen sehen die Person mit **Steckbrief** (Bereich, Mann/Frau, lebt/Alter bzw. gestorben, Herkunft mit Kontinent, Sprache, Beruf, Familie, Aussehen, bekannt für, bei Figuren Wesen, Kräfte und gut/böse, dazu ein Link zu Wikipedia), damit sie sicher antworten können; die Personen gehen nur privat an die jeweils anderen.
  - Fragen standardmäßig **laut** (Videoanruf oder am selben Tisch: die erste Antwort per Knopf öffnet die Frage, eigene Notizen auf dem Notizzettel, auch Raten geht laut), wahlweise eingetippt. Die anderen tippen Ja / Nein / Weiß nicht (Mehrheit zählt): bei Ja darf man weiterfragen, bei Nein ist der Nächste dran.
  - Kennt jemand seine Person vermutlich nicht, können die anderen ihm eine neue losen (solange er noch keine Frage gestellt hat). Raten statt fragen (nicht erkannte Namen prüfen die anderen), Aufgeben möglich, Notizzettel mit allen Antworten.
  - Einstellbar: laut fragen oder eintippen, Bekanntheit (Standard: Normal), Personen (gemischt, nur echte, Südtirol & Alpen, nur Figuren), Bereich verraten, Spielende nach der ersten erfolgreichen Runde (Standard) oder wenn alle fertig sind. Nach dem ersten Treffer erhalten alle, die in dieser Runde noch nicht dran waren, ihren regulären Zug. Weitere Treffer dieser Runde teilen Platz 1, auch im Stubenturnier. Personen wiederholen sich erst, wenn alle dran waren.
- **Stadt, Land, Fluss:** Der Buchstabe wird vor jeder Runde „gedreht“.
  - Kategorien: Jede Runde neu (6 aus 120 Kategorien mit unterschiedlichen Themen, im Stubenturnier ohne feste Klassiker), Klassisch, Gemischt, Spaß, Südtirol oder eigene – auf Wunsch jede Runde eine 🎁 Überraschungskategorie dazu. Buchstaben: alle (ohne C, J, Q, X, Y) oder nur leichte (A B D F G H K L M P R S T W).
  - 3/5/8 Runden, „Stopp!“ (erst wenn alle Felder ausgefüllt sind) mit 10 Sekunden Nachfrist oder feste Zeit; wissen alle nicht weiter, endet die Runde auf gemeinsamen Wunsch.
  - Punkte: 10 für eine eigene Antwort, 5 bei gleicher Antwort, 20 wenn nur einer etwas hat. Auswertung Kategorie für Kategorie: Stimmt die Mehrheit gegen eine Antwort (👎), zählt sie nicht; mit 👍 lässt die Mehrheit eine Antwort mit falschem Buchstaben doch gelten.

### Erdkunde

- **Wo liegt das?:** Ein Ort wird genannt, alle tippen gleichzeitig auf die Karte (Satellitenbild ohne Beschriftung). Je näher, desto mehr Punkte (bis 1000).
  - Regionen: Südtirol (104 Orte), Italien (93), Deutschland/Österreich/Schweiz (123), Europa (132), Welt (129). Schwierigkeit: Leicht (nur bekannte Orte), Gemischt oder Profi (nur schwere).
  - Orte wiederholen sich erst, wenn alle der Auswahl dran waren (gemerkt auf dem Gerät des Gastgebers). 5/10/15 Runden, 30 oder 60 Sekunden oder ohne Zeitlimit. Kartenbilder von Esri, Kartenbibliothek Leaflet.
- **Länder finden:** Ein Land wird genannt, alle tippen es auf einer Umrisskarte ohne Namen an. Richtig = 100 Punkte, die Schnellsten bekommen +30/+20/+10.
  - Karten: Europa, Afrika, Asien, Amerika, Welt sowie deutsche und österreichische Bundesländer, italienische Regionen und Schweizer Kantone. Kleinstaaten als Kreise. Grenzen: Natural Earth (gemeinfrei); die Kartendatei wird erst geladen, wenn das Spiel gewählt ist.
- **Umriss-Rätsel:** Land, Bundesland, Region oder Kanton am Umriss erkennen; richtig 2 Punkte, der Schnellste +1. Einspruch wie bei Hinweis für Hinweis; wird er anerkannt, kann der Schnelligkeitsbonus wechseln.
- **Von oben:** Wie „Wo liegt das?“, aber statt des Namens sieht man den Ort ganz nah im Satellitenbild (nur die Art wird verraten, z. B. „See“).
  - Alle 5 Sekunden zoomt das Bild heraus. Punkte mal Faktor: früh getippt ×1, dann ×0,85, ×0,7 … bis ×0,4.
  - Eigene feste Liste mit 55 Südtiroler Orten (Orte außerhalb Südtirols waren zu schwer): Städte und Dörfer, Berge und Pässe, Seen, Burgen und Klöster, die man von oben gut erkennt, z. B. Reschensee mit Kirchturm, Pragser Wildsee, Stilfser Joch, Festung Franzensfeste. Getippt wird auf der Südtirol-Karte. Neue Orte vorher im Satellitenbild (Zoomstufe 14) prüfen – nur aufnehmen, was man dort erkennen kann.

### Karten, Würfel & Taktik

- **Siebzehn und Vier:** Jeder gegen jeden – Karte ziehen oder aufhören, wer allein am nächsten an 21 liegt, gewinnt die Runde (zwei Asse = „Feuer“ schlagen alles, über 21 = raus, Gleichstand vorne zählt für keinen). Wer zuerst 3, 5 oder 7 Runden gewinnt, gewinnt das Spiel (im Stubenturnier 3, spätestens nach 8 Runden ist Schluss). Die eigenen Karten sieht nur man selbst.
  - Allein spielt man gegen die Bank: Sie zeigt eine Karte offen und zieht nach dir bis mindestens 17; wer näher an 21 liegt, holt die Runde, Gleichstand zählt für keinen – wer zuerst die eingestellte Zahl an Runden hat (du oder die Bank), gewinnt.
- **Busfahrt:** Alle fahren im selben Bus – pro Runde 5 Stationen, an jeder wird eine Karte für alle aufgedeckt: Figur oder Zahl (das Ass zählt als Figur), höher/tiefer, zwischen/außerhalb, Farbe genau, Wert genau – 1/1/2/10/30 Punkte; gleich hoch zählt bei 2 und 3 für den Spieler. Richtig = Punkte in den Rundentopf, falsch = Topf weg; ab Station 2 kann man aussteigen und den Topf sichern. 1, 3 oder 5 Runden.
- **Stichhaltig (ab 3 Spielern):** Stichspiel mit Ansage – Runde 1 eine Karte, Runde 2 zwei usw. (4, 6 oder 8 Runden); aufgedeckte Karte bestimmt Trumpf, alle sagen gleichzeitig geheim an, wie viele Stiche sie machen, dann wird reihum gespielt (Farbe bedienen, Trumpf sticht). Genau getroffen = 10 + 2 pro Stich, daneben = −2 pro Stich Abweichung.
- Siebzehn und Vier, Busfahrt und Stichhaltig haben eigene Kacheln und gibt es auch als Querbeet-Etappe; Watten und Schnapsen stehen unter „Klassiker zu zweit“.
- **Watten:** das Südtiroler Kartenspiel zu zweit, mit eigenem Kartenblatt (33 Karten inkl. Weli – in der Lobby wählbar als kleinste Schelle oder kleinster Trumpf).
  - Nicht-Geber sagt den Schlag (auch der Weli ist möglich), Geber den Trumpf – jeweils durch Tippen auf eine eigene Karte. Guter (Trumpf einen Rang über dem Schlag, beim Ass oder Weli die Sieben) vor Rechtem; Trumpf zugeben.
  - Bieten (+1, abgelehnt = bisheriger Wert); gestrichen 2 Punkte vor dem Ziel, „4 gehen“ bei mindestens 4 Punkten Rückstand (der Gestrichene muss vor seiner ersten Karte halten oder gehen – gehen = Gegner +2). Spiel bis 11, 15 oder 18. Die Hände werden nur an den jeweiligen Spieler geschickt.
- **Schnapsen (66):** zu zweit mit 20 Karten aus dem eigenen Blatt. Talon mit Trumpf, 20/40 ansagen, Trumpf-Unter tauschen, Zudrehen (danach Farb- und Stichzwang), Aus bei 66 Augen; 3/2/1 Punkte, 7 Punkte = Bummerl. Spielweise „Gemütlich“ (Augen werden angezeigt) oder „Klassisch“ (selbst mitzählen und „Aus!“ sagen).
- **Almsommer:** Roll & Write mit Südtirol-Bezug für 1–8 Spieler, alle gleichzeitig.
  - Alle spielen auf demselben Tal (11 × 8 Felder: Wiese, Wald, Fels, Bach, vier Hütten, zwei Gipfel) – drei Täler zur Wahl oder per Zufall: *Hochtal* (Bach mitten durchs Tal), *Bergsee* (See in der Mitte) und *Waldhang* (Wälder an den Seiten, Felsgrat mit zwei Gipfeln und Joch); per Simulation auf ähnliche Spielbarkeit abgestimmt.
  - Jede Woche fallen 3 Würfel für alle; jeder Würfel zeigt Gelände und Zahl – nimm einen und kreuze bis zu so viele Felder dieses Geländes an (zusammenhängend, angrenzend an Angekreuztes, Start am Hof). Was die anderen in einer Woche ankreuzen, sieht man erst nach dem eigenen Zug.
  - Fertige Flächen bringen die Punkte, die auf ihnen stehen (Hütte +2, Gipfel +5); wer eine Hütten- oder Gipfelfläche als Erster fertig hat, bekommt +2. Die Gipfel sind ein Langzeitziel: jede Gipfelfläche ist ein ganzes Felsmassiv (7–10 Felder) weit weg vom Hof – wer stur auf beide Gipfel geht, gewinnt nicht öfter als andere.
  - ⚡ = Gewitter, beim 5. ist der Sommer vorbei (sonst nach 14 Wochen); „Kurzer Sommer“: 8 Wochen ohne Gewitter. Länge, Gewitter und Erstbonus wurden per Simulation abgestimmt. Auch als Querbeet-Etappe (ganzer Sommer).
- **Auf der Jagd:** Taktik mit Südtirol-Bezug für 2–8 Spieler, frei nach „Schiffe versenken“.
  - Jeder versteckt sein Wild im eigenen Revier (9 × 9, Gelände für alle gleich; vier Jagdgebiete zur Wahl oder per Zufall: *Hochalm*, *Lärchenwald*, *Dolomitenkar*, *Bergwiesen* – per Simulation gleich schwer abgestimmt): Fuchs (1 Feld, überall), Hirschpaar (2, Wald), Gamsrudel (3, Fels), Murmeltier-Kolonie (4, Wiese) – freie, zusammenhängende Formen, verschiedene Tiere berühren sich nicht. Die Verstecke gehen nur an den jeweiligen Spieler (wie die Karten bei Watten).
  - Jeder jagt im Revier seines Nachbarn (im Kreis, zu zweit beim anderen); die Startperson wird ausgelost, danach wird reihum gespielt. Nach einem Teiltreffer darf man waagerecht oder senkrecht neben allen Treffern desselben Tiers nachschießen. Fehlschuss, Fuchsspur oder Erlegen beenden den Zug. Die Runde wartet auf alle aktiven Spieler. Das Ergebnis gibt es sofort und ist für alle sichtbar: Treffer, 🐾 Fuchsspur (nur der Fuchs hinterlässt Spuren, er steht direkt daneben) oder nichts. Einmal pro Partie der 🔭 Hochsitz (kostet keinen Schuss): 3 × 3 beobachten, nur man selbst sieht das Ergebnis.
  - Treffer +1, wer ein Tier fertig trifft, erlegt es (+2 bis +4). Ende nach 12 Runden (kurze Jagd), 20 Runden (lange Jagd) oder sobald jemand das Revier seines Nachbarn leergejagt hat (die ganze Jagd geht genau so lange); die meisten Punkte gewinnen. In der ganzen Jagd zeigt die Ansicht statt Punkten die getroffenen Tierfelder (von 10); danach richten sich auch die übrigen Plätze, der Sieger ist derselbe. Rundenzahl und Punkte per Simulation abgestimmt. Auch als Querbeet-Etappe (ganze Jagd ohne Rundengrenze, Gebiet ausgelost, ab 2 Spielern).
  - Ansicht: links die eigene Jagd (Punkte, Hochsitz, Kamera), in der Mitte das Revier zum Schießen mit der Zeile „wer ist dran“, rechts die Jagd des anderen (Punkte, darunter das eigene Revier, in dem er schießt). Ab drei Jägern steht rechts die Rangliste. Die Kamera sitzt fest im Layout und verdeckt nichts, auch am Tablet und am Handy.

### Gemeinsam spielen (Koop)

- **Seilschaft:** Koop-Jump'n'Run vom Tal bis zum Gipfelkreuz.
  - *Der Kraxler* (schwer, stark: schiebt Felsen, drückt rote Platten) und *die Gams* (leicht: Doppelsprung, schmale Spalten, dünnes Eis) helfen sich gegenseitig – Platten öffnen Gatter derselben Farbe (● öffnet, ⊘ schließt, zwei gleiche Platten = beide nötig), man kann auf dem Kopf des anderen stehen.
  - Die Spielerzahl wird erkannt: allein steuert man beide Figuren (Q oder ⇄ wechselt), zu zweit jeder eine, ab drei schauen die übrigen zu (Figuren in der Lobby tauschbar).
  - Tourenkarte mit 5 Welten × 3 Etappen und Hütten. Am PC und am Tablet quer als Panorama (die Welten nebeneinander, vom Tal links bis zum Gipfelkreuz rechts; auf der Karte nur die Nummern, Name beim gewählten Level und beim Darüberfahren), am Handy im Hochformat als hoher Berg. Beide passen ohne Scrollen auf den Bildschirm. Spielbar sind Welt 1 „Almwiese“ und Welt 2 „Bergwald & Bach“ – mit Fichten, die der Kraxler zu Brücken umdrückt, einem Bach, dessen Strömung die Gams mitreißt (huckepack wird sie getragen), Steg, Seilwinde und Zeit-Gatter; der Rest ist eingezeichnet und geplant.
  - Fällt einer ins Wasser, startet das Level für beide neu (R = Neustart, Esc = Karte). Pro Etappe bis 3 Sterne (geschafft, alle Edelweiß, Zielzeit); der Fortschritt wird beim Gastgeber pro Stube gespeichert (Stammstube = weiterspielen).
  - Technik: Jede Figur läuft auf dem Gerät ihres Spielers, Positionen gehen ca. 15× pro Sekunde über einen eigenen, verschlüsselten Live-Kanal der Stube; Level, Sammelsachen, Neustart und Sieg führt der Gastgeber.
- **Wie tickst du? (ab 2):** Reihum bekommt einer eine Skala zwischen zwei Gegensätzen (71 Skalen in `data/tick-data.js`, z. B. „Harmlos – Lebensgefährlich“) und heimlich eine Zahl von 1 bis 10. Er nennt etwas, das für ihn genau auf diese Zahl passt – laut (Standard) oder eingetippt; die Skala kann er vorher zweimal tauschen.
  - Die anderen tippen ohne Zeitdruck und verdeckt. Punkte: genau +3, eins daneben +2, zwei daneben +1; der Hinweisgeber bekommt den Durchschnitt der Ratenden. Jeder gibt 1, 2 oder 3 Hinweise.
  - Zu zweit spielt man als Team (Bewertung am Ende, wie ähnlich man tickt). Skalen wiederholen sich erst, wenn alle dran waren.
- **Gleiche Wellenlänge** (zurzeit in der Lobby ausgeblendet, der Code ist noch da): kooperativ. Alle schreiben geheim ein Wort zum Impuls. Bei gleichem Wort gibt es Teampunkte (10/8/6/4/2/1), sonst werden die Wörter zum neuen Impuls („Was verbindet … und …?“). Impuls-Pakete: Alltag, Essen & Trinken, Südtirol, Film & Musik, Albern oder alle gemischt.

## Extras

- **Pausieren:** In der Lobby kann sich jeder mit „⏸ Pause“ auf pausiert stellen (der Gastgeber auch andere). Pausierte bleiben in der Stube – Lobby, Kamera, Zuschauen –, werden aber bei den nächsten Spielen nicht eingeplant und bekommen in Querbeet keine Partypunkte. Wieder mitspielen: „▶ Mitspielen“ in der Lobby.
- **Kamera & Mikrofon:** Über 📷 und 🎤 kann jeder Kamera und Mikrofon getrennt einschalten (Bild-im-Bild, Ton der anderen mit 🔊/🔇 stummschaltbar; am besten mit Kopfhörern). Bild und Ton gehen per WebRTC verschlüsselt direkt von Gerät zu Gerät, der Verbindungsaufbau läuft über den verschlüsselten Kanal der Stube (STUN: Cloudflare/Google, kein eigener Server). In manchen Mobilfunk- oder Firmennetzen kommt keine direkte Verbindung zustande – dann erscheint ein Hinweis. Ein- und Ausschalten unterbricht die Verbindung nicht (nur die jeweilige Spur wird getauscht). Die Bildqualität richtet sich nach der Ansicht beim Empfänger: kleines Kamerafenster ca. 320×180, vergrößert 640×360, großes Anruf-Fenster in der Lobby 1280×720; ist das Fenster zugeklappt, pausiert das Bild. Das spart vor allem am Handy Upload.

- **Töne & Effekte:** Ein dezenter Hinweiston (und auf Android eine Vibration), wenn man dran ist oder entscheiden soll, Konfetti am Spielende. Ist der Tab im Hintergrund, zeigt der Titel „● Du bist dran!“. Der 🔊-Knopf oben schaltet den Ton stumm.
- **Fragen-Sets kombinieren:** In der Lobby wählt der Gastgeber per Häkchen beliebige Sets (Standard 345 – inklusive der Teile „Tiere & Natur“, „Geschichte“ und „Sprichwörter & Redensarten“ –, Südtirol 51, Wirtschaft 47, Emoji & Flaggen 45, Weihnachten & Winter 35, Film & Serien 39, Kindheit der 2000er 45 Karten – insgesamt 607) oder mit „Alle auswählen“ alles. Die Auswahl wird gemerkt. Gemischt wird pro Paket, nicht pro Karte: Standard kommt doppelt so oft wie jedes andere Paket, alle anderen gleich oft – unabhängig davon, wie viele Karten sie haben. Ist ein kleines Paket durchgespielt, pausiert es, bis alle gewählten Pakete durch sind.
- **Keine Wiederholungen:** Das Spiel merkt sich auf dem Gerät des Gastgebers, welche Karten schon gespielt wurden. Ungespielte Karten kommen zuerst. Sind alle Karten eines Sets durch, beginnt es von vorn. In der Lobby steht bei jedem Set, wie viele Karten noch neu sind. Mit „Gespielte Karten vergessen“ setzt man den Speicher zurück.
- **Einspruch:** Nach jedem Zug kann jeder Spieler „Zug zurücknehmen“ (z. B. bei einem Fehlklick) oder „Wertung umdrehen“ (richtig ↔ falsch) beantragen. Ein Mitspieler muss zustimmen.
- **KI-Inhaltsprüfung:** Nach der Auflösung öffnet „KI prüfen lassen“ die gewählte KI mit einem auf das Spiel zugeschnittenen Prüfauftrag und den bereits aufgedeckten Spieldaten. Bei automatisch wechselnden Fragen ist auch die letzte Auflösung prüfbar. Über den Pfeil neben dem KI-Knopf lässt sich ein optionaler Kommentar zur aktuellen Anfrage hinzufügen und die vollständige Anfrage vorab ansehen. Der Kommentar wird nicht in der Spielstube gespeichert. Die Anfrage wird zusätzlich kopiert (bei nicht unterstützter Vorbelegung selbst einfügen). Kartenbilder werden nicht übertragen. Die KI entscheidet nicht über die Spielwertung; bestehende Einsprüche bleiben unverändert. Es werden keine neuen Meldungen gesammelt. Alte Kartenmeldungen können weiterhin in der Lobby bzw. auf der Startseite kopiert oder gelöscht werden.

## Regeln (kurz)

Eine Karte hat 10 Antworten. Wer am Zug ist, beantwortet eine davon oder passt.
Eine richtige Antwort bringt +1 Punkt für die Runde. Bei einer falschen Antwort sind alle Punkte dieser Runde weg und man ist raus.
Wer passt, sichert seine Rundenpunkte. Gewonnen hat, wer zuerst die Zielpunktzahl erreicht.

## Inhalte pflegen

Manche Inhalte veralten von selbst. Einmal im Jahr (am besten im Herbst, nach Bundesliga-Start und neuen Einwohnerzahlen) und nach großen Ereignissen nachprüfen:

| Wo | Was | Wann |
|---|---|---|
| `data/duell-data.js` | Bundesliga-Vereine (Stand: Saison) | jede Saison |
| `data/duell-data.js` | Südtiroler Olympiasieger, Fußball-WM-Gastgeber, Olympia-Städte | nach Olympischen Spielen / WM (nächste: 2028, 2030) |
| `data/duell-data.js` | US-Präsidenten, Bundeskanzler, Bundespräsidenten, Ministerpräsidenten, Staatspräsidenten, Landeshauptleute | nach Wahlen und Regierungswechseln |
| `data/duell-data.js` | Länder mit dem Euro, größte Städte (Stand bei der Liste) | jährlich |
| `data/wer-data.js` | Ämter von Politikern | nach Wahlen |
| `data/quiz-data.js` (Schätzen) | Einwohner (Südtirol, Länder, Städte, Welt), Übernachtungen, Apfelernte, Seilbahnen, Bier/Nudeln pro Kopf, Louvre-Besucher, Länge der Tour de France | jährlich |
| `data/hl-data.js` | Marathon-Weltrekord, Einwohner der Südtiroler Gemeinden | jährlich |
| `data/kurios-data.js` | Mont-Blanc-Höhe (wird alle 2 Jahre neu gemessen), Rekorde | alle 2 Jahre |
| `data/fragen/wirtschaft.js` | Inflation, Haushalt, Mindestlohn | jährlich |
| `data/fragewand-data.js` | Sport- und Wirtschaftsfragen mit Jahreszahl oder Rekord | jährlich |

Grundsatz: Wo sich etwas ändern kann, steht der Stand (Jahr) dabei – entweder im Text (`note` bei Listen, „2025“ in der Frage) oder in der Erklärung.

## Eigene Fragen

Die Karten stehen in `data/fragen/`: `standard-*.js` für das Standard-Set, `<set>.js` (z. B. `suedtirol.js`) für die übrigen Sets. Mit `emoji: true` an einer Karte werden die Begriffe groß und mit Emoji-Schrift dargestellt (wichtig für Flaggen unter Windows). Jede Karte hat genau 10 Antworten. Es gibt sechs Typen:

| Typ | Spielweise | Antwort im Code |
|---|---|---|
| `tf` | Nur zutreffende Antworten antippen. Trifft eine nicht zu, ist man raus. | `true` / `false` |
| `num` | Zahl eingeben, sie muss exakt stimmen („drei“ und „42,195“ gehen auch). | Zahl |
| `rank` | Platz 1–10 per Knopf wählen. | 1–10 |
| `decade` | Jahrzehnt eingeben: „80er“, „1980er“, „1985“ oder „Achtziger“. | Startjahr, z. B. `1980` |
| `estimate` | Schätzen. Zählt, wenn höchstens `tol` daneben (Standard 10 %). „1,5 Mio“ wird verstanden. Derzeit gibt es keine Karte dieses Typs – Schätzfragen stehen im Spiel Schätzen. | Zahl |
| `choice` | Freitext. Das Spiel erkennt Tippfehler und Varianten. Erkennt es eine Antwort nicht, sieht der Antwortende die Lösung und tippt „Weiter“ (falsch) oder „Einspruch“ – dann entscheiden die Mitspieler. | Text |

Bei `choice` kann man als dritten Eintrag weitere Schreibweisen angeben, z. B. `["Mona Lisa", "Leonardo da Vinci", ["Leonardo", "da Vinci"]]`.
Mit `names: true` an der Karte reicht bei Personen der Nachname.
Allgemeine Varianten wie „USA“ und „Amerika“ stehen unten in `data/fragen/standard-1.js` unter `SCHLAU10_ALIASES`.

## Spielübergreifender Fragenabgleich

`node tests/questions-overlap.js` durchsucht die aktiven Wissensfragen, Listen, Hinweise und Zahlenwerte nach gleichen Fragetexten bzw. ähnlichen Begriffen bei gleicher Lösung. `--limit=100` zeigt mehr Treffer, `--json` den vollständigen Kandidatenbericht. Treffer sind redaktionell zu prüfen: gleiche Antwort oder gleiches Thema bedeutet nicht automatisch gleicher Wissensfakt. Umgekehrte Fragen, andere Formulierungen ohne gemeinsame Wörter, Zahlen in anderer Einheit und Fakten in Freitext können unentdeckt bleiben. Landkarten und selbst gestellte Fragen werden nicht abgeglichen.

Bestätigte Überschneidungen möglichst nur in einem Spiel behalten. Bei „Wer wagt, gewinnt“ alte Fragen ins Archiv verschieben; bei Fragewand `overlap: true` markieren (mindestens vier aktive je Kategorie und Stufe erhalten), bei Schätzen als fünften Eintrag `"overlap"` setzen. So bleiben Schlüssel und laufende Partien gültig. `node tests/questions-pools.js` prüft die Auswahl. Neue Inhalte vor dem Einspielen mit dem Abgleich prüfen.
