# Ausführliche Fragenprüfung – Fragewand (20.12.2026)

Zweite Etappe nach „Wer wagt, gewinnt“ (PR #25). Die Änderungen sind unabhängig von dessen Merge.

## Bestand und Spielgefühl

| | Vorher | Nachher |
|---|---:|---:|
| Aktive Fragen | 530 | 530 |
| Kategorien | 17 | 17 |
| Aktive Multiple-Choice-Fragen insgesamt | 109 | 0 |
| Davon 10-Punkte-Fragen | 102 | 0 |
| Kandidaten des spielübergreifenden Ähnlichkeits-Audits für Fragewand | 192 | 65 |

- Alle 530 aktiven Fragen redaktionell durchgesehen; 86 Einträge durch eigenständige bzw. korrigierte Fragen desselben Punktwerts ersetzt, 113 weitere inhaltlich oder bei Antwortvarianten/Einheiten angepasst (teilweise gleichzeitig von Multiple Choice auf offen umgestellt). 28 weitere nur von Auswahl- zu offenen Fragen umgestellt, 303 unverändert. Die Zahl aktiver Fragen pro Kategorie und Punktstufe bleibt gleich.
- Alle neuen Partien nutzen offene Eingabe auf **allen vier Punktestufen**. Bei den 10ern soll das Wissen allgemein zugänglich bleiben, aber nicht mehr durch die mitgelieferten Antworten erschlossen werden. 20er stellen öfter eine spezifischere Wissensfrage, 30/50 bleiben anspruchsvoller. Die Einstufung ist redaktionell, nicht empirisch kalibriert.
- Zuvor lagen bei 102 aktiven 10er-Auswahlfragen 37 korrekte Antworten auf Position 1, 38 auf Position 2, 19 auf Position 3 und nur 8 auf Position 4. Das positionsbezogene Metagaming entfällt mit der offenen Eingabe.
- Das ursprüngliche Array und die Schlüssel der Spielstände bleiben gültig: Ersetzte Fragen werden an ihrem ursprünglichen Index archiviert (`overlap: true`), neue Fragen am Ende derselben Stufe angefügt. Alte Auswahlantworten bleiben im Archiv spielbar.
- Die verbleibenden 65 Ähnlichkeitstreffer sind **Kandidaten, keine bestätigten Dubletten**. Gleiche Antworten können verschiedenen Fakten entsprechen (z. B. gelbes Führungstrikot in verschiedenen Sportarten, unterschiedliche Länderrekorde, unterschiedliche Filme derselben Schauspieler). Die Heuristik erkennt nicht jede semantische oder invers formulierte Dublette.

## Beispiele der inhaltlichen Korrekturen

- Ein Kuhmagen hat vier Abschnitte, nicht vier unabhängige Mägen; neue präzise Frage nach dem größten Abschnitt (der alte Zahlenfakt ist bereits in Siegesserie vorhanden).
- Ägypten liegt überwiegend in Afrika, hat aber mit der Sinaihalbinsel auch einen asiatischen Teil; Bern ist die Schweizer Bundesstadt.
- Tango ist eine gemeinsame kulturelle Tradition Argentiniens und Uruguays; beide Länder werden erfragt.
- Beim Parmigiano Reggiano umfasst die geschützte Produktionsregion Teile **zweier** italienischer Regionen; beide werden erfragt.
- Die pauschale Behauptung über das drittteuerste Gewürz wurde durch eine stabile Wissensfrage ersetzt. Veränderliche Rekorde möglichst zeitlich eingegrenzt oder durch beständige Fakten ersetzt.
- Die Blutgruppe 0 negativ gilt bei Erythrozytentransfusionen als Universalspender, nicht allgemein für sämtliche Blutprodukte. Die Vorzeichen werden bei dieser Frage exakt ausgewertet, damit 0+ nicht versehentlich als 0− gewertet wird.
- Zahlen nur als vollständige, eindeutige Eingabe mit passenden Einheiten (wo definiert); „5 oder 6“ und widersprüchliche Einheiten werden nicht automatisch als richtig gewertet. Eine manuelle Wertung per Einspruch bleibt möglich.
- Bei verwechslungsanfälligen Zahlen in Herrschernamen sind gültige Schreibweisen ausdrücklich hinterlegt (z. B. Nikolaus II. vs. Nikolaus I.); bedeutungstragende Sonderzeichen bleiben erhalten.

## Tests

- `node tests/questions-pools.js`: alle 530 aktiven Fragen einzeln auswählen und richtige Antwort eingeben; keine Optionen oder vorzeitige Lösung im öffentlichen Fragestatus; korrekte Punkte; alte archivierte Multiple-Choice-Frage; gültige Schreibvarianten, Einheiten, Blutgruppen, historische Jahreszahl und Negativfälle; Mindestbestand pro Stufe und Kategorie.
- `node tests/questions-overlap.js --json`: neuer Vergleich mit aktuellem main sowie mit dem Fragenpool aus PR #25.
- Syntaxprüfung beider geänderter JavaScript-Dateien.
- Kein manueller Browser-/Multiplayer-Test; die automatischen Tests verwenden die echte Spiellogik (Node). Die Schwierigkeit wurde nicht durch reale Spielstatistik gemessen.

## Quellen für gezielt nachrecherchierte Fakten

- [Südtirol: Autonomie und Region](https://leichte-sprache.provinz.bz.it/it/alto-adige-autonomia)
- [Traubenfest in Meran](https://www.trasparenza.meran.eu/wp-content/uploads/2015/05/Meran-Jahresbericht_DE.pdf#page=9)
- [Scheibenschlagen im Vinschgau](https://www.suedtirol.info/de/de/erlebnisse-und-events/events-suedtirol/pdp-event.34B677CEB6A44571AA9589A4698AB583.scheibenschlagen-in-prad-am-stilfserjoch.prad-am-stilfser-joch)
- [Zusslrennen: Winteraustreibung](https://www.suedtirol.info/de/de/erlebnisse-und-events/events-suedtirol/pdp-event.D3F5F7FCF9934560AD4DE77F142E9882.traditionelles-zusslrennen-am-unsinnigen-donnerstag.prad)
- [Schnappviecher in Tramin](https://www.schnappviecher.com/ueber_uns_v.php)
- [Zoggler Stausee bei Kuppelwies](https://www.suedtirol.info/de/de/erlebnisse-und-events/plp-erlebnisse/erlebnisse-suedtirol/pdp-erlebnisse.smgpoiec2bb9dad1820288c1c517d15d728578.kirche-kuppelwies.st--nikolaus-in-ulten)
- [Mornaysauce: Käse als Zutat](https://www.ciaconsulting.org/wp-content/uploads/2026/01/Culinary-Essentials-for-Industry-Prof.-CG-v.100-CG.pdf#page=73)
- [Sumach aus getrockneten Früchten](https://nmafpublic.s3.ca-central-1.amazonaws.com/entries/2026/03/entry_8945/ChatelaineWinter2026-1_compressed_7b9df455-dc72-41ce-be06-a0a918c03f5f.pdf#page=74)
- [Parmigiano Reggiano: Produktionsregionen (Provinzen)](https://www.parmigianoreggiano.com/product-art-of-making)
- [Parmigiano Reggiano: Konsortialstatut](https://www.parmigianoreggiano.com/it/consorzio-statuto)
- [Tequila und Blaue Weber-Agave](https://www.crt.org.mx/en/our-tequila/)
- [Spanische Kennzeichnung iberischer Produkte](https://www.comunidad.madrid/salud/productos-ibericos)
- [Soba aus Buchweizen](https://www.maff.go.jp/e/policies/market/k_ryouri/search_menu/6156/index.html)
- [Kaffee: USDA Marktbericht](https://apps.fas.usda.gov/psdonline/circulars/coffee.pdf?platform=hootsuite#page=1)
- [Lissabon am Tejo](https://www.visitportugal.com/en/NR/exeres/98BE771F-120C-4A83-A18B-DFC8C7907F5B)
- [Sitz von Regierung und Parlament der Niederlande](https://european-union.europa.eu/principles-countries-history/eu-countries/netherlands_en)
- [Bern als Bundesstadt](https://www.aboutswitzerland.eda.admin.ch/en/political-system)
- [UN-Bevölkerung 2024](https://data.un.org/Data.aspx?d=PopDiv&f=variableID%3A12%3BcrID%3A356%3BtimeID%3A75)
- [Berliner Luftbrücke](https://www.dhm.de/ausstellungen/dauerausstellung/deutschland-unter-alliierter-besatzung/)
- [Nationalversammlung 1848](https://www.bundestag.de/parlament/geschichte/paulskirche)
- [Tacitus: Annalen](https://www.iranicaonline.org/articles/tacitus/)
- [Pompeji: Gipsabgüsse](https://pompeiisites.org/en/pompeii-map/analysis/the-casts/)
- [Nickhaut](https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Bird)
- [Auftrieb durch die Schwimmblase](https://repository.library.noaa.gov/view/noaa/37757/noaa_37757_DS1.pdf#page=43)
- [Chitin, Insektenexoskelett](https://filestore.scouting.org/filestore/Merit_Badge_ReqandRes/Pamphlets/Insect%20Study.pdf#page=20)
- [Pansen als größter Magenabschnitt](https://www.ag.k-state.edu/ag-experiences/ffa/guidelines/dairy-cattle-evaluation-cde-dairy-cattle-nutrition.pdf#page=5)
- [Autotomie](https://www.spektrum.de/lexikon/psychologie/autotomie/1836)
- [Rotfuchs: Verbreitung](https://canids.org/canids/red-fox/)
- [Archimedisches Prinzip](https://www.deepspace.ucsb.edu/wp-content/uploads/2015/01/Chap-11-and-Intro-to-course.pdf#page=27)
- [Jupiter: kürzester Tag](https://science.nasa.gov/jupiter/jupiter-facts/?intent=121)
- [Totalreflexion](https://hyperphysics.phy-astr.gsu.edu/hbase/phyopt/totint.html)
- [Kaktus: Plural](https://www.duden.de/rechtschreibung/Kaktus)
- [Mandarin: Ethnologue](https://shop.ethnologue.com/products/2024-ethnologue-200)
- [Breaking: olympisches Programm 2024](https://stillmed.olympics.com/media/Document%20Library/OlympicOrg/IOC/Who-We-Are/Commissions/Olympic-Programme/EN-Paris-2024-Olympic-Programme-Commission-report.pdf#page=16)
- [Australian Open: Hartplatz](https://ausopen.com/visit/tournament-info/venue)
- [Kostner: WM 2012 in Nizza](https://www.isuresults.com/results/wc2012/wc2012_protocol.pdf#page=85)
- [Coppi: Giro und Tour 1949](https://www.sbs.com.au/language/italian/it/podcast-episode/70-years-ago-today-fausto-coppi-became-legend/v8lt4t30y)
- [WALL·E und EVE](https://www.pixar.com/wall-e/)
- [Kummer in der deutschen Fassung](https://www.disney.de/filme/alles-steht-kopf-2)
- [Korngold: Die tote Stadt](https://korngold-society.org/site/die-tote-stadt/)
- [Tango: Argentinien und Uruguay](https://ich.unesco.org/es/RL/el-tango-00258)
- [Klaviermechanik](https://www.yamaha.com/en/musical_instrument_guide/piano/selection/selection002.html?from=global_search)
- [Euribor: Definition](https://www.emmi-benchmarks.eu/benchmarks/euribor)
- [Universalspender für Erythrozyten](https://www.redcrossblood.org/donate-blood/blood-types/o-blood-type.html?os=..)
- [Blutvolumen bei 70 kg](https://pharma.me.uk/wp-content/uploads/2025/06/KSembulingam-_EssentialsofMedical_Physiology-6th-Edition.pdf#page=172)
- [Großer Gesäßmuskel](https://www.kenhub.com/en/library/anatomy/gluteal-muscles)
- [Melatonin: circadianer Rhythmus](https://www.ncbi.nlm.nih.gov/books/NBK568189/)
- [Bluey](https://www.bluey.tv/characters/bluey/)
- [Thomas: Nummer 1](https://www.youtube.com/watch?v=b5YRY7Mpdds)
- [Schöpfer von Pokémon](https://www.dpma.eu/english/our_office/publications/background/world-trade-marks/pokemon/index.html)
- [Mozilla Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox)
- [Hot Wheels, Mattel](https://shopping.mattel.com/it-it/products/macchinina-hot-wheels-05785-it-it)
- [eBay: AuctionWeb](https://www.ebayinc.com/company/our-history/)
- [Jony Ive, Apple](https://www.apple.com/it/newsroom/2019/06/jony-ive-to-form-independent-design-company-with-apple-as-client/)
- [IKEA: Älmhult](https://www.ikea.com/gb/en/newsroom/stories/ikea-80th-anniversary-pub8a3d67a0/)

Die Liste dokumentiert gezielte Faktenchecks, keine einzeln belegte Recherche aller 530 Fragen. Weitere Wissensspiele sind noch nicht Bestandteil dieser Etappe.
