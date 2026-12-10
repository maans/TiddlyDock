# Universal wiki sessions and browser controller

The new opening path accepts a validated Drive file ID rather than using a shared mutable target. `?fileId=…` opens an authorized wiki directly; Drive's `state` open-with input is also understood. `?choose=1` shows the chooser. A legacy private default property is used only when the URL selects neither a file nor the chooser, so existing links continue to open the existing test wiki.

The chooser accepts Google Picker selections or a Drive link/ID. A successful opening updates the webapp URL through Google's documented `google.script.history.replace` API, so reloading keeps the selected file. The Picker API key and Cloud project number remain private deployment settings. No extra OAuth scopes were added. A direct link cannot grant `drive.file` access: a file that has not been granted to the app still requires Picker.

Every opening creates an HMAC-signed token containing the exact file ID, user hash, random nonce and 24-hour expiry. The signing key is generated once inside Script Properties under a lock. A save validates the token and uses its target, ignoring any substituted `fileId` in the request. Drive permissions and SHA-256 conflicts are still rechecked for every write. The session does not elevate a user's Drive permissions. Expired sessions keep local unsaved state and show an error; download a local copy before reopening.

The generic controller is injected as runtime JavaScript into the served document, not as a saved tiddler. It waits for the wiki and native saver to start, then observes actual content changes. It does not need a wiki-specific startup module. The known embedded legacy controller receives no legacy opening token and remains inactive. Native manual Save remains a full HTML download; Drive autosave uses the complete `$:/core/save/all` template. A read-only opening shows download mode and sends no autosave requests.

The initial idle delay is one second. Changes while an upload is in progress remain pending and follow the acknowledged upload; retries use the updated base SHA. Conflicts stop further uploads. Drafts and navigation state do not start autosave. The controller's status is available as `window.tiddlyDockState()` for diagnostics. A small **Åbn anden wiki** link returns to the chooser; ordinary unsaved-change protection still applies.

The release manifest is now schema 2 with nine application files (adding `App.js` and `Browser.js`). Current tooling still validates and rolls back the original schema-1 seven-file artifacts. Both allowlists are exact; a schema change cannot silently include credentials or test fixtures.

## Verification

71 local tests cover existing storage, per-file/per-user sessions, signature tampering/expiry, read-only handling, generic browser behavior, bootstrap escaping and old release compatibility. These tests use simulated Google/DOM services. Live Apps Script/browser checks now pass for direct opening, generic autosave without an embedded module, stale-tab conflicts and full standalone downloads. See [UNIVERSAL_TEST_RESULT.md](UNIVERSAL_TEST_RESULT.md). Actual Picker configuration and live multi-file/account checks remain open.

Primary API reference: [google.script.history](https://developers.google.com/apps-script/guides/html/reference/history).
