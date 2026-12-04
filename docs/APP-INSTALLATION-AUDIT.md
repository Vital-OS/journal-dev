# App installation audit — 2026-12-04

## 2026-12-04 — Habits belongs to Journal

Owner exception: Habits needs no independent install identity/icon. Legacy site and `/habits`, `/mini/habits/` now target Journal `/#v2/habits`. No Habits flavor build. The previous worker URL serves a self-unregistering worker; it deletes no Auth/IndexedDB/cache data and does not navigate active editing windows. The broader Journal/Game workers exclude child-mini navigations, preventing their root manifest from replacing a child app shell. Live root → Habits reproduced the former collision. Root build and 222 existing tests plus 2 retirement tests passed. No publication in this audit.

Cross-repo findings: `/home/alpha/vitalos/docs/APP-INSTALLATION-AUDIT.md`.
