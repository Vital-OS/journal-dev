# Functions gehören zum gemeinsamen Backend

Kanonische Quellen: `~/dev/backend/functions/journal`.
Deployment-Owner: `~/dev/backend/firebase.json`, Codebase `journal`.

Die identischen JavaScript-Quellen und das Paket-Manifest wurden nach Prüfung ihrer vollständigen Übernahme aus diesem Frontend entfernt. Es gibt hier kein installierbares oder ausführbares Functions-Paket mehr. Neue Fachänderungen gehören ausschließlich zum gemeinsamen Backend.

Unbearbeitete Lockfiles, vorhandene lokale Deploy-Konfiguration und Installationsreste bleiben in diesem alten Ordner bis zum späteren Backend-Abschluss erhalten. Die Lockfiles liegen hier bytegleich als `package-lock.json.archived` und `pnpm-lock.yaml.archived`: der Dependency-Graph liest die Dateinamen `package-lock.json` und `pnpm-lock.yaml` als npm-Manifest, und ohne `package.json` enden die Security-Jobs mit `dependency_file_not_found`. Sie sind keine Frontend-Abhängigkeiten und werden von dessen CI/Workspace nicht installiert. Backups sind lokal und nicht versioniert. Kein Backend-Test und kein Deploy wurde ausgeführt.
