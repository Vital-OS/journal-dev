# Clarity Switch — Journal-Frontend und Weiterarbeit

Stand: 2026-11-28. Implementiert in d57016c, CI-grün nach master übernommen und
im Produkt-Meta ad3c6ea integriert. Ausführlicher Gesamtbericht:
~/vitalos/docs/ARBEITSSTAND-2026-11-28.md.

## Produktentscheidung und bestehende Daten

Observe verwendet Clarity Switch. Operate behält den strukturierten
Habits-/4B-/Journal-Einstieg mit dem Ziel eines anspruchsvolleren AlphaOS-Ablaufs.
Der vollständige AlphaOS-Abgleich ist nicht abgeschlossen.

JournalV2View akzeptiert claritySwitch, standardmäßig false. Damit bleiben
bestehende private Aufrufer und Operate im strukturierten Ablauf. Die Produkt-
Shell setzt die Zuordnung in prod/src/shell/JournalApp.jsx, nicht durch eine
zweite Kopie dieser View.

4B-Domänen (Body/Being/Balance/Business), Doing/Thinking/Feeling/Being als
früher beschriebene Tag-Konvention und Clarity-Reflexionsschritte sind
unterschiedliche Dinge. Historische Einträge werden nicht migriert oder gelöscht.

## Observe-Interaktion

1. Freitext schreiben; eine KI-Anfrage braucht eine ausdrückliche Analyseaktion.
2. Die API spiegelt Truth, Light und The Way und stellt höchstens eine Frage.
3. Leere Reflexionsbereiche werden nicht als Pflichtformular erzwungen.
4. Die Spiegelung lässt sich bei Bedarf korrigieren.
5. Hier weiterdenken ergänzt Originaltext, markierte Clarity-Frage und
   Antwortansatz im Entwurf; es startet keinen neuen Modellaufruf.
6. Im Journal festhalten übernimmt standardmäßig Journal und Spiegelung.
7. Tracker-Einträge zusätzlich übernehmen ist ein eigener, zunächst
   ausgeschalteter Opt-in; die Tracker-Prüfung ist einklappbar.

Ein Modellvorschlag allein ist keine bestätigte Absicht und kein erledigter
Tracker-Eintrag. Eine Folgeanalyse zählt gegen das vorhandene serverseitige
Tageskontingent; dies ist noch kein unbegrenzter Chat.

## Tägliche Leitfragen (2026-11-29)

Observe bietet über dem Composer täglich Leitfragen aus dem Buch an
(src/lib/clarityQuestions.js, Test tests/clarity-questions.test.mjs). Sie
funktionieren offline und ohne KI, „Ohne KI im Journal speichern“ reicht:

- morgens (4–11 Uhr) Contemplation: „Die Wahrheit für mich heute ist …“;
- tagsüber der Switch: die drei Einstiegsfragen (Kap. 5); die Vertiefung
  (Fragen 2–4 je Säule) stellt die KI-Rückfrage entlang des Katalogs;
- abends (ab 18 Uhr) Daily Examen (Kap. 7), auf vier Fragen verdichtet:
  Blick des inneren Königs auf den Tag, Dank, Licht/Schatten, ein Vorsatz für
  morgen. Mustersuche und tiefere Rückschau gehören nach Operate (AlphaOS).

„God / God's will“ aus dem Buch wird als innerer König bzw. dessen Führung
(Krönung) übersetzt, wie in AlphaOS (Owner 2026-11-29): Clarity Switch ist die
vereinfachte Stufe von AlphaOS, Observe führt nach Operate. „Ausrichtung“ wird
bewusst nicht verwendet (klingt nach momentanem Ego).

Ein Tipp hängt `Leitfrage: <Frage>` an den Entwurf; die Antwort steht darunter.
Der Backend-Prompt (~/dev/backend) spiegelt die Antwort, nicht die Leitfrage,
und wählt seine eine Vertiefungsfrage entlang der zwölf Switch-Fragen. Die
Spiegelung zeigt dieselben Leitfragen wie der Katalog.

## Datenweg

smartJournalLogger.js sendet nur bei aktiviertem Feature:

    framework: "clarity-switch-v1"

Die Analyse besitzt dann clarity mit truth/light/way/question. Die clientseitige
Validierung prüft Strings, bekannte Felder und maximal 500 Zeichen pro Feld.
Der ursprüngliche Journaltext bleibt separat erhalten.

createSmartJournalApplier speichert die Spiegelung in smartLog.applied.clarity.
Retry-Payloads enthalten sie ebenfalls. Nach begonnener Übernahme wird Clarity
bei Wiederholungen zusammen mit den anderen gesperrten Daten verglichen.
Historische gespeicherte Spiegelungen werden lesend angezeigt.

clarityJournalOnly entfernt vor dem Apply die Tracker-Arrays und setzt Wasser
auf 0, wenn der zusätzliche Opt-in fehlt. Es verändert die ursprüngliche
Analyse nicht. Vorhandene Kontowechsel-/Generationsprüfungen bleiben aktiv.

Der Request-ID-Storage-Key erhält für Clarity einen eigenen Suffix. Die
Produkt-Shell remountet die View beim Moduswechsel: vorübergehende Vorschauen
werden getrennt, persistierte Entwürfe und gemeinsame Einträge bleiben bestehen.

## Quelldateien

| Datei | Aufgabe |
| --- | --- |
| src/views/v2/ClarityReflection.jsx | Kurze Spiegelung, optionale Korrektur und Vertiefungsaktion |
| src/views/v2/JournalV2View.jsx | Feature-Flag, Request, Vorschau, Opt-in und Speichern |
| src/views/v2/JournalV2Range.jsx | Vorhandene Deposit-Wochenspur für den strukturierten Modus |
| src/views/v2/journal-v2.css | Gemeinsame Clarity-Darstellung |
| src/lib/smartJournalLogger.js | Callable-Anfrage mit optionalem Framework |
| src/lib/smartJournalApplyCore.js | Validierung, Persistenz, Retry und Journal-only-Auswahl |
| tests/smart-journal-apply-core.test.mjs | Schema-/Apply-/Opt-in-Prüfungen |

Backend-Protokoll: ~/dev/backend/CLARITY-SWITCH.md.
Produktvertrag: ~/vitalos/prod/docs/CLARITY-SWITCH.md.

## Verifikation

- 30 gezielte Apply-/Request-/Fehlerprüfungen bestanden.
- Vollständiger lokaler Lauf: 199 Tests bestanden.
- Journal-Quellbuild bestanden.
- Check 46170790747 und master-Live-Deploy 46170868783 erfolgreich.
- Produktbuild/Firebase-Isolation und Produktdeploy 46171078677 erfolgreich.

Belege liegen unter /tmp/clarity-journal-tests.log,
 /tmp/clarity-journal-all-tests.log und /tmp/clarity-journal-build.log.
Sie sind temporär; wichtige Ergebnisse stehen zusätzlich im Gesamtbericht.

Keine echte KI-Antwort mit Konto, kein interaktiver Browserlauf und keine
physische Geräteabnahme der neuen Oberfläche wurden durchgeführt.
Ein Type-/Schema-Test ersetzt keine Inhaltsprüfung des Modells.

## Nächste Abnahme

Mit einem geeigneten Testkonto und synthetischen Texten prüfen:

- Bewertung vs. Beobachtung, ausdrücklich genanntes Gefühl und unbekanntes Bedürfnis;
- höchstens eine passende Frage und keine behaupteten inneren Zustände;
- Journal-only-Speichern ohne jegliche Tracker-Writes;
- bewusstes Opt-in und genau die geprüften Tracker-Daten;
- Teilfehler/Retry, Reload, Kontowechsel und Moduswechsel;
- laufender Entwurf beim Wechsel zwischen Observe und Operate;
- Verlauf/Originaltext und gespeicherte Spiegelung nach Reload;
- Follow-up nach ausgeschöpftem Tagesbudget;
- lange Texte beim Ergänzen einer Frage: MAX_INPUT beachten, nichts still kürzen.

Der letzte Punkt ist eine gezielte Kantenfallprüfung, kein bereits bestätigter
Datenverlust. Quelländerungen weiterhin auf dev; keine App-Kopien im Meta-Repo
pflegen.

Vorhandene fremde Hosting-/Deployment-/Portal-Änderungen im Arbeitsbaum wurden
in dieser Session erhalten und nicht in die Feature-Commits aufgenommen.
