# Game planning in Google

Journal-dev remains the editor and Firestore remains authoritative. No Google call is awaited by a map save. `PlanningGooglePanel` runs the background client while Game is mounted: after committed Firestore changes (2 s debounce), reconnect/visibility and every 60 seconds. Closing the app pauses Google delivery; reopening Game resumes from Firestore. This is not a server worker.

## Artifacts created by Journal-dev

- One ongoing Frame Map Doc, preserving the existing five Frame questions.
- One ongoing IPW Doc.
- One Freedom & Focus Doc per year, containing the annual goal and all four quarterly focus maps.
- One Monthly Missions spreadsheet per year. The app owns A1:O49 in the tab marked with `journalPlanning=missions-v1`; the separate `Freie Notizen` tab is never rewritten.
- The monthly `first_action` is an executable task in a dedicated Journal task list. Goals, outcomes and reflection prompts do not become tasks. Its completion checkbox is editable in Journal. Google completion is imported only if the local action and completion have not changed since the last sync. Title/mission edits in Journal win; editing the first action resets its completion. Clearing it removes only its marked Google task.

The existing Firestore paths (`frame`, `freedom`, `focus`) and Calendar/Fire behavior remain compatible. Quarterly Focus is stored in the existing `freedom/quarterly_*` records. The spreadsheet carries the domain's annual and quarterly context alongside each monthly mission. Historical years with saved maps get their own artifacts; the current year is also provisioned. No maps are migrated into calendar events.

## Preservation and recovery

Docs updates replace only a named range, guarded by `requiredRevisionId`. The free-notes section after the separator, content before the range and other tabs stay untouched. Missing/split ranges in nonblank documents pause delivery with an error; they never trigger a whole-document rewrite. Plan edits in Google Docs or the managed sheet grid are mirrors, not imports. Write personal notes in the free areas.

Files carry exact app/owner/artifact `appProperties`. Similar pre-existing files are not adopted. IDs and SHA-256 content checkpoints live in `journal/{uid}/googlePlanning/{artifact}`. The `state` record holds installation ID, last status and a renewable transaction lease to serialize devices/tabs. Incomplete initialization retries in the same file; lost create responses can be recovered by app properties. Missing/trashed files are recreated; 403 permission errors pause rather than create replacements. Files and tasks are not shared by this feature.

## Google configuration

The existing shared Google connection requests `drive.file` in addition to Calendar and Tasks permissions. This scope permits Docs/Sheets API access to files created by this app, without full-Drive access. Existing users need **Google neu verbinden** once to grant the new scope. Enable Google Drive API, Google Docs API and Google Sheets API in the OAuth client project (Tasks is already used by Door). The existing server OAuth flow in `nimmsel23/backend/functions/journal/google.js` accepts additional scopes and stores the returned refresh token and full scope string; no backend code change is required. Refresh-token storage remains server-only.

Errors and file links appear in **Google · Planungsbuch**. Firestore saves remain usable if Google is disconnected, offline, lacks permission, or an API is disabled. A deployment alone does not create files: Journal creates them when the signed-in user opens Game with the required Google consent.

## Verification

`node --test tests/planning-google.test.mjs` covers period/domain projection, free-note preservation, revision guards, moved/split/lost ranges, interrupted initialization, deleted-file recreation, independent artifact errors, task recovery/completion, identity cancellation, paginated ownership discovery, permission failures and literal Sheets values. Live OAuth/API behavior requires a configured Google account; no user Google files are created by these tests.

API references: [Docs named ranges](https://developers.google.com/workspace/docs/api/how-tos/named-ranges), [Drive files.create](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/create), [Sheets creation through Drive](https://developers.google.com/workspace/sheets/api/guides/create).
