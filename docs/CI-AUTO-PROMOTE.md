# Auto-Promote dev → master (stillgelegt 2026-11-30)

`master` ist der einzige Hauptbranch. Pull Requests gehen direkt gegen `master`, der Org-Bot mergt bei grünen Checks. `automerge.yml` und `automerge-pr.yml` liegen in `.github/workflows.disabled/`. Entscheid: `nimmsel23/vos` `org/DECISIONS/2026-11-30-trunk-based-dev-repos.md` (vos#187).

Vorher zog `.github/workflows/automerge.yml` nach grünem `Check (Journal)` `master` per Fast-Forward auf `dev` und startete den Live-Deploy. Diese Kette läuft nicht mehr.
