# Optional Clarity Switch view

`JournalV2View` accepts `claritySwitch` (false by default). Product Observe enables
it; Operate and existing private callers retain their structured view. The new
Callable request asks for `framework: clarity-switch-v1`. The preview is a short
Truth / Light / The Way reflection plus at most one question. Tracker writes are
separately opt-in. Persisted `smartLog.applied.clarity` is shared historical data;
legacy deposits and original text remain intact. Retry validation locks Clarity
alongside tracker data after writes begin. A separate request-storage suffix avoids
reusing legacy preview requests for a different framework.

Implementation: `ClarityReflection.jsx`, `smartJournalLogger.js` and
`smartJournalApplyCore.js`. Backend protocol owner: `~/dev/backend`.
Product experience decision: `~/vitalos/prod/docs/CLARITY-SWITCH.md`.
