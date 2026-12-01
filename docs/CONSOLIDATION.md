# Quellzuständigkeit seit 2026-11-06

`habits` gehört zu `journal-dev`. Live-Hosting kommt aus dem Journal-Hub
(`pnpm run deploy:v2:build` → `dist-v2/mini/habits/`, Default `#v2/habits`).
`habit-vos` leitet auf diese Mini-Route um. `apps/habits` bleibt als Legacy-Shell
im Tree (Quellen/Tests), ist aber seit 2026-11-13 weder Workspace-Paket noch
Dependabot-Ziel. Installationen und Dependency-Updates betreffen nur den
Journal-Root; das Root-Lockfile enthält keinen Legacy-Habits-Importer mehr.

Der Node-Backend-Quellstand liegt in `~/dev/backend/`: Hono-Server am Repo-Root, Cloud Functions unter `functions/fitness` und `functions/journal`, TaskChampion-CORS-Proxy unter `scripts/`. Der bisherige Hono-Startpfad bleibt bis zum gemeinsamen Backend-Release kompatibel. Functions-Quellen und Paket-Manifeste liegen ausschließlich im Backend; die alten Frontend-Ordner behalten nur unbearbeitete Konfigurations-/Lockfile-Reste. Neue Backend-Änderungen ausschließlich dort. Die Functions-Deployment-Blöcke wurden aus den Frontend-Manifesten entfernt.

Beim ursprünglichen Backend-Umzug wurden Lockfiles auf ausdrücklichen Nutzerwunsch nicht bearbeitet. Die damaligen Standalone-Workflows verwendeten deshalb `--no-frozen-lockfile`; die aktuelle Journal-CI verwendet `--frozen-lockfile`. Backend-Tests werden in diesem Schritt nicht ausgeführt. Die Frontend-CI führt nur Frontend-Tests aus; Functions-Testdateien gehören zum gemeinsamen Backend. Backend-CI folgt mit dessen Release.

Alte Learn-/Habits-Repos und Shell-Gitlinks bleiben bis zum expliziten Release erhalten. Die Entwicklung erfolgt nur noch im jeweiligen neuen Owner. Keine Services neu starten oder Produktionscheckouts direkt bearbeiten.

## Dependency-Entkopplung

`nodemon` gehört ausschließlich zum gemeinsamen Backend. Fitness delegiert den API-Dev-Start an dessen eigenes npm-Script. Die drei Journal-Functions-Testdateien liegen unter `~/dev/backend/tests/journal`; die Frontend-CI installiert keine Functions-Abhängigkeiten mehr. Die alten Functions-Verzeichnisse enthalten keine ausführbaren Quellen oder Paket-Manifeste mehr und sind nicht Teil der Frontend-Workspace-Installation oder Dependabot-Konfiguration. Lockfiles bleiben unverändert.

## 2026-12-01: Habits als Aktivitätsansicht

Habits v1 (`apps/habits/src`) bleibt die eingebettete Habit-Ansicht der privaten Shell; Journal v1 bleibt deren Journal-Einstieg. V2 und die Standalone-Mini-App nutzen dieselbe Projektion in `src/lib/habitEvidence.js`. Die Entwicklung benötigt keinen separaten habits-dev-Checkout. Der bereits importierte Habits-Quellverlauf bleibt im Journal-Git erhalten.

Firestore bleibt bei den vorhandenen Owner-Pfaden: `fitness/{uid}/sessions`, `nutrition/{uid}/logs`, `relax/{uid}/sessions`, `fitness/{uid}/journal` und `habitJournals`. Smart-Log und Relax schreiben beide Relax-Tagesdokumente mit `items`. Die Habit-Ansicht liest daraus Erledigungen mit Quelle/Record-ID; sie kopiert keine DONE-Records. Änderungen/Löschungen und accountgebundene Listener aktualisieren die Ansicht. Vergangene manuelle Häkchen werden bei einem aktivitätsgebundenen Habit nicht als Beleg gewertet; Originaldaten bleiben erhalten.

`activitySource` ist `manual`, `fitness`, `fuel`, `relax` oder `journal`. Exakte bekannte Alt-Namen (z. B. Meditation) erhalten eine Standardzuordnung; freie Namen oder Ziele mit Zusatzbedingungen werden nicht geraten. Die Quelle kann im Habit-Editor gewählt werden, auch explizit `manual`. Relax umfasst Meditation, Yoga, Qigong, Gebet sowie geschriebenes Journal/Memoirs. Fitness-Yoga zählt ebenfalls als Relax. Eine reine Notiz in einer ansonsten leeren Relax-Session und zukünftige/geplante Einheiten zählen nicht. Dauer-/Schrittziele werden hier nicht ausgewertet.

Der alte additive `syncTrackerHabits`-Mechanismus wurde entfernt. Bereits vorhandene versteckte System-Habits werden weder gelöscht noch als persönliche Habits gezählt. Smart-Log schreibt für verknüpfte Habits keine zweiten Habit-Records. Die Daily-Four-Ansicht projiziert verknüpfte Habits ebenfalls direkt aus Aktivitäten; manuelle eigene Habits bleiben erhalten.

Validierung: Root- und übernommene Habits-Tests, Journal-Firebase-Build; Shell-Integration separat im Meta-Repo prüfen. Keine echten Nutzerdaten für Tests schreiben. Veröffentlichung, Shell-Pin und praktische Account-Abnahme bleiben getrennte Schritte.
