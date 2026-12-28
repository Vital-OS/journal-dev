## App und Einstieg

**Vital-OS/journal-dev** (`@vos/journal`, „VOS Journal“): eine React-/Vite-PWA, Daten in Firestore, Offline-First (`CLAUDE.md`, `README.md`).

**Lücken in den Vorgaben** (stand 2026-12-28):
- `repo/.dashboard/inventory.yml` fehlt. Die Einstiege habe ich deshalb selbst aus Navigation, Router und Build-Konfiguration ermittelt.
- `PRODUCT.md` (Wurzel) und `apps/*/PRODUCT.md` fehlen. Es gibt keine vom Owner bestätigte Produkt-Wahrheit zum Abgleichen. Ersatzweise habe ich `README.md`, `CLAUDE.md` und `JOURNAL-V2.md` als Selbstbeschreibung gelesen, diese aber nicht als bestätigt behandelt.
- Unter `src/views/**` liegt kein `AUDIT.md`.
- `state/inventory.md` existiert nicht, es gibt also keinen Verlauf. `state/inventory.meta.json` meldet für den Lauf vom 2026-12-21 `failed`.

**Einstiege**
- `src/main.jsx:42-177` rendert die App-Shell. Der Tab kommt aus dem URL-Hash über `useHashRoute()`. Tabs mit `bare: true` rendern ohne Shell-Header (`main.jsx:105`), alle anderen mit Header und Tab-Leiste (`main.jsx:140-157`).
- `src/routes.js:9-105` (`TAB_CONFIG`) definiert 8 Tabs. Jeder Tab wird nur gebaut, wenn `VITE_SOLO_TABS` leer oder der eigene Key ist. Die Flavor-Builds (Door, Voice, Game, Tent, Habits) sind Solo- oder Default-Tab-Varianten desselben Codes (`vite.config.cjs:37-45`).
- `src/lib/hashRoute.js:6-16` legt Aliase und Modi fest: `#v2` (tag, woche, monat, jahr, habits), `#door2` (potential, plan, production, profit), `#game2` (fire, focus, freedom, frame; Kurzform `#focus`), `#voice` (settings), `#tent2`. `journal`, `ai-log` und `door` haben keinen Alias und sind nur über den Tab-Key im Hash erreichbar (`#journal`, `#ai-log`, `#door`).
- Die Nav-Leiste (`main.jsx:141`) zeigt nur Nicht-bare-Tabs: Journal (v1), Smart Log und Door (v1). Die v2-Views sind **nur per Hash oder per Solo-Build** erreichbar, nicht über die Hub-Leiste.
- Eigenständiger Unterbau `apps/habits/` (`@vos/habits`): eigene `App.jsx` mit eigenem Hash-Parser (`apps/habits/src/App.jsx:8-22`). Sie bindet über `shell/JournalAppWrapper.jsx:2` die gesamte `TAB_CONFIG` ein. Das Deploy-Ziel „Habits“ ist laut `package.json:35,46` im Mini-Build `dist-v2/mini/habits` abgebildet.

## Funktionen nach View

Stand-Skala: Idee · Gerüst · halb fertig · benutzbar · verwaist. „benutzbar“ heißt hier: Einstieg, Datenanbindung und Schreibpfad sind im Code vorhanden. Ich habe weder ausgeführt noch getestet.

| Bereich | Einstieg / Nutzeraufgabe | Stand | Was fehlt | Beleg |
|---|---|---|---|---|
| Journal v2 · Tag | `#v2` (Standard-Tab der kanonischen App). Einträge pro Tag anlegen, bearbeiten und löschen; Uhrzeit setzen und per Drag verschieben; Tags. | benutzbar | Keine Lücke belegt. Keine Tests geprüft. | `src/routes.js:22-33`, `src/views/v2/JournalV2View.jsx:18,550`, `TimelineDrag.jsx` |
| Journal v2 · Woche / Monat / Jahr | `#v2/woche`, `#v2/monat`, `#v2/jahr`. Bereichsübersicht mit Einträgen, Habits und Kalendertreffern; Klick springt zum Tag. | benutzbar | – | `JournalV2View.jsx:540,542,543`, `JournalV2Range.jsx` |
| Journal v2 · Suche | Modus `suche`. Volltextsuche über die Historie. | halb fertig | `suche` steht **nicht** in der Modusliste von `hashRoute.js:7`. Per URL ist der Modus nicht erreichbar, und der Hash fällt auf den Standard zurück. Der Einstieg läuft nur über einen UI-Pfad in der View, den ich nicht abschließend verfolgt habe. | `JournalV2View.jsx:489,544`, `JournalV2Search.jsx:11-12`, `src/lib/hashRoute.js:7` |
| Journal v2 · Habits | `#v2/habits`. Habits anlegen, abhaken, ändern, archivieren; Häufigkeit und Statistik. Der Habits-Flavor öffnet es als Start. | benutzbar | – | `JournalV2View.jsx:28,541`, `JournalV2Habits.jsx:3`, `habitsDb.js`, `src/lib/useHashRoute.js:12-14` |
| Smart Log (KI-Freihand-Logging) | Tab `ai-log` und Overlay in Journal v2. Freitext wird per Cloud-Funktion analysiert, danach Review, Deposits und Übernahme ins Journal; Retry und Quota. Optional „Clarity Switch“-Reflexion. | halb fertig | Clarity Switch wirft den Fehler „serverseitig noch nicht verfügbar“, wenn die Funktion das Feld nicht liefert. Im Store-Build ist Smart Log standardmäßig aus. Die Server-Gegenseite (`functions/`) habe ich nicht geprüft. | `src/routes.js:83-92`, `src/views/AiLogVosView.jsx:3-15`, `JournalV2View.jsx:23,108,303,664`, `src/lib/storeEdition.js:5-6` |
| Journal v2 · Google-Kalender | Termine im Tag/Woche/Monat anzeigen; „+termin“, dann Rückblick pro Termin. | benutzbar (nicht im Store-Build) | – | `JournalV2View.jsx:33-34,227-228,755`, `src/views/v2/gcal.js` |
| Journal v2 → Voice | Button „Rückblick“ am Eintrag startet eine Voice-Session mit Eintragskontext. | benutzbar | – | `JournalV2View.jsx:649`, `src/main.jsx:87-101`, `src/views/voice/voiceContext.js` |
| Journal v1 (Timeline) | Tab `journal` (Hash `#journal`, Nav-Leiste). Tageseinträge, Kalender, Daily Prompts, Medien-Anhänge, Push, Crossover-Buttons, Einstellungen. | benutzbar (laut `CLAUDE.md` eingefroren, „v1 bleibt unverändert“) | – | `src/routes.js:11-20`, `src/views/JournalVosView.jsx:29-30`, `src/components/Journal/JournalTimeline.jsx:79,88`, `JournalSettings.jsx:28` |
| Door v2 | `#door2/<potential\|plan\|production\|profit>`. Vier Phasen mit Drag-and-drop; War-Stack-Wizard (4 Hits); Datenquelle wählbar (Backend, Google Tasks, Taskwarrior); Push-Erinnerung an offene Daily Hits; Profit aus Journal. | benutzbar | – | `src/routes.js:35-45`, `src/lib/hashRoute.js:11`, `src/views/door/v2/DoorV2View.jsx:6-10,16-17`, `DoorV2Panels.jsx:4,7,10-13,286`, `src/lib/door/source.js:16-20` |
| Door v1 | Tab `door` (`#door`, Nav-Leiste). Dieselben vier Phasen, nur Google Tasks. | halb fertig | Der Tab bekommt nie `subTab`/`onSubTab` (`getProps: () => ({})`), die Phase lässt sich also nicht per Hash steuern. Ohne Google-Verbindung zeigt die View keine Daten. Es ist eine Parallelversion zu Door v2. | `src/routes.js:94-103`, `src/views/door/DoorView.jsx:6-9,100-104,148-171` |
| Game v2 (Frame / Freedom / Focus / Fire) | `#game2` bzw. `#frame`, `#freedom`, `#focus`, `#fire`. Je Map Planung: Frame-Fragen (ehrlicher Standort), Fire-Wochenaktionen aus Taskwarrior (TaskChampion) und Google-Kalender, Fire-Domänen, Map-Dokumente, Autosave-Textfelder; Planning-Google-Panel. Zusätzlich Mini-Apps je Map (`VITE_GAME_SOLO`). | benutzbar | Der Taskwarrior-Teil braucht eine lokal eingerichtete TaskChampion-Verbindung (`TcSetup`). Ob die Maps Freedom und Focus ebenso tief ausgebaut sind wie Fire, habe ich nicht Zeile für Zeile verglichen. | `src/routes.js:47-57`, `src/lib/hashRoute.js:12`, `src/views/game/GameV2View.jsx:11-13,37-60`, `GameMapPanel.jsx:11-21`, `frameDb.js`, `mapDb.js` |
| Voice (Session) | `#voice`. Geführte Session „Stop · Submit · Struggle · Strike“. Antworten werden als Journal-Eintrag gespeichert, und es lässt sich ein Kalendertermin anlegen. Dazu ein VOICE-GPT-Thread (Spiegelfrage, Stack) und Auto-Reflexionen. | benutzbar | Der GPT-Teil hängt von einer Cloud-Funktion ab (`src/lib/voiceAgent.js`, nicht geprüft). | `src/routes.js:59-69`, `src/views/voice/VoiceV2View.jsx:30`, `VoicePanel.jsx:6-14,131,226`, `VoiceAgent.jsx:5-8,53`, `voiceData.js:3` |
| Voice · Einstellungen | `#voice/settings` (bewusst verstecktes Ziel). Eigener Gemini-API-Key (BYOK), der in `journal/{uid}/settings/ai` liegt. | benutzbar (versteckt) | Kein sichtbarer Link aus der UI gefunden. | `src/lib/hashRoute.js:13`, `src/views/voice/VoiceSettings.jsx:1-5,44` |
| Tent v2 (General's Tent) | `#tent2[/Datum]`. Wöchentlicher „Return and Report“: erledigte Habits und Doors der Woche (Firestore plus Taskwarrior), Wochenbericht wird als Journal-Eintrag mit Tag `tent` gespeichert; sonntägliche Push-Erinnerung (Standard 14:00). | benutzbar | – | `src/routes.js:71-81`, `src/lib/hashRoute.js:14`, `src/views/tent/TentV2View.jsx:10,14,33,64,105,131-147`, `README.md:21-26` |
| Habits-Unterapp | `apps/habits` (Flavor „Habits“, Mini-App `…/mini/habits/`). Eigene Shell mit Auth, Habit-Formular, Core4 und Daily-Four-Layouts, Push-Einstellungen, Journal-Modal; bettet über `JournalAppWrapper` alle Journal-Tabs ein. | benutzbar | Er hat einen eigenen Hash-Parser und eigene Habit-Modelle neben `src/views/v2/habitsModel.js`. Doppelte Pflege ist möglich. Das habe ich nicht im Detail verglichen. | `apps/habits/src/App.jsx:8-22`, `shell/JournalAppWrapper.jsx:2-9`, `apps/habits/src/views/Habits/index.jsx`, `package.json:35-46` |
| Shell-Querschnitt | Auth-Login/Logout (nur Cloud-Host), PWA-Installationshinweis, Update-Manager, Offline-Sync (Firestore-Pending-Writes, Taskwarrior-Outbox), Sync-Badge. | benutzbar | – | `src/main.jsx:23-27,60,69-85,111-112,183`, `src/components/SyncBadge.jsx`, `UpdateManager.jsx` |

## Nicht erreichbare oder unklare Views

| Datei | Befund | Beleg |
|---|---|---|
| `src/views/HabitVosView.jsx` | **verwaist.** Kein Import und kein Eintrag in `TAB_CONFIG`; die Habits-Funktion läuft über `#v2/habits`. | `grep` über `src`, `apps/habits/src`, `vite.config.cjs`, `package.json`, `knip.json`: einziger Treffer ist die Datei selbst. `src/views/HabitVosView.jsx:2,18` |
| `src/views/Journal/index.jsx` | Wird in diesem Repo von nichts importiert. Es ist ein Einstieg für das Host-Repo fitness-dev (Verzeichnis-Symlink). Ob dieser Host aktuell noch existiert, ist hier nicht belegbar. | `src/views/Journal/index.jsx:1-10` |
| `voice-v2`-Modus `settings` | Erreichbar, aber ohne sichtbaren Link (bewusst versteckt). | `src/lib/hashRoute.js:13` |
| Journal-v2-Modus `suche` | Siehe Tabelle oben: nicht in der Hash-Modusliste. Eine Verlinkung aus der Oberfläche habe ich nicht abschließend verfolgt. | `src/lib/hashRoute.js:7`, `JournalV2View.jsx:489,544` |
| Tabs `journal-v2`, `door-v2`, `game-v2`, `voice-v2`, `tent-v2` im Hub | Haben `bare: true` und stehen nicht in der Nav-Leiste. Nur per Hash oder als Flavor-Build erreichbar. | `src/routes.js:22-81`, `src/main.jsx:105,141` |
| `src/views/door/DoorView.jsx` + `Plan/Potential/Production/ProfitView.jsx` (Door v1) | Erreichbar über Nav und `#door`. Funktional aber von Door v2 überlagert, mit schmalerem Funktionsumfang und ohne Steuerung der Phase von außen. Kandidat für eine Produkt-Entscheidung des Owners. | `src/routes.js:94-103`, `DoorView.jsx:100` |
| `README.md` / `CLAUDE.md` (Doku-Abweichung) | `README.md` nennt sechs Builds und ein Dashboard unter `docs/journal-dev-dashboard.html`; die Datei habe ich nicht geprüft. Die in `README.md` verlinkte `RESULTS.md` fehlt im Repo-Wurzelverzeichnis. | `README.md:44-48` (Dateiliste per `ls repo` geprüft) |

## Änderungen seit letzter Inventur

Entfällt: `state/inventory.md` existiert nicht (letzter Versuch laut `state/inventory.meta.json` am 2026-12-21, Status `failed`). Dies ist die erste belastbare Inventur.
