# Functions gehören zum gemeinsamen Backend

Kanonische Quellen: `~/dev/backend/functions/journal`.
Deployment-Owner: `~/dev/backend/firebase.json`, Codebase `journal`.

Die identischen JavaScript-Quellen und das Paket-Manifest wurden nach Prüfung ihrer vollständigen Übernahme aus diesem Frontend entfernt. Es gibt hier kein installierbares oder ausführbares Functions-Paket mehr. Neue Fachänderungen gehören ausschließlich zum gemeinsamen Backend.

Die verwaisten Lockfiles (`package-lock.json`, `pnpm-lock.yaml`) und `pnpm-workspace.yaml` sind am 2026-11-30 entfernt. Der Dependency Graph hat den Ordner weiter als npm-Manifest gemeldet; Dependabot-Security-Updates brachen mit `dependency_file_not_found` ab, weil `package.json` fehlt. `firebase.json` und die Workflows bauen `functions/` nicht. Hier bleiben `MIGRATED.md` und `.env.fitness-aos`. Kein Backend-Test und kein Deploy wurde ausgeführt.
