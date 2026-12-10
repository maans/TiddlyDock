# Universal controller: live Google/browser checks

2026-12-10, isolated private test deployment, Chrome/macOS.

[PR #2](https://github.com/maans/TiddlyDock/pull/2) introduced generic opening, signed file/user sessions and an app-delivered controller. [Run 48563805465](https://github.com/maans/TiddlyDock/actions/runs/48563805465) published Google version **8**, commit `63f96db9f8d3f781a76b07d67ddbaa89e46ffd6e`, after exact code readback and manifest verification. 71 tests pass locally and in GitHub CI.

## Observed behavior

- Opening an already authorized file through `fileId` succeeds. Successful selection rewrites the outer URL to retain the selected file on reload.
- Exactly one new status element is present; the legacy controller's status element is absent.
- A Danish/emoji content edit receives **Gemt på Drev ✓**, and survives a reload.
- The original embedded `$:/olav/autosave-google-drive.js` module was removed from the disposable test fixture through the normal wiki UI. The fixture was saved and reloaded. The app-delivered controller still starts and saves subsequent edits without any special startup tiddler in the wiki.
- Two tabs opened the same base. Tab A saved new text. Tab B's stale edit received **Gemmekonflikt**, retained its local text and did not overwrite A. Reloading A still showed A's text.
- Native Save downloaded a full HTML file for A and a separate local conflict copy for B. Both contain the TiddlyWiki core, their respective text and Unicode. Neither contains the old startup module, `__TIDDLYDOCK_CONTEXT__`, session signing code or runtime context.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| Normal standalone HTML | 2,553,144 | `65876acdc25560337a35886f42d0d2f19db6d7bbea5a7e230ffdadf36b435eb8` |
| Local conflict HTML | 2,553,093 | `80fef6a494b192d9b66d081d3a7e11f3bf28507c1ebf11bfed9e7b901a767a5e` |

Drive metadata independently returned the same size and SHA-256 as the normal standalone download. The conflict copy has its own different text and checksum.

## Preliminary timing

One automated open-to-ready observation was **12,558 ms**. Two edit-confirm-to-visible-ACK observations were **12,175 ms** and **11,627 ms**, including the one-second idle period and browser automation overhead. These are individual functional observations, not a paired benchmark or a median comparison. They do not establish that the overall performance target is met. Serialization, RPC overhead, compression and Drive timings still need to be separated and compared on the same files/device/account.

## Bootstrap issue caught in browser

Version 7 used a comment marker to inject the selected file into generated HTML. Apps Script's HTML processing removed that marker. Version 8 uses the supported HTML template mechanism instead; the release builders validate its client script with a placeholder bootstrap value. Direct-link opening and reload were repeated after the correction.

## Remaining verification

Google Picker is not yet operational in the test project. The project used an Apps Script default Cloud project. A dedicated Cloud project has been created; activating Picker/Drive and accepting the displayed Google APIs terms requires owner confirmation before proceeding. No Picker success is claimed here.

Actual multi-file Picker switching, another Google account/read-only sharing, a physical iPad, the full music wiki and the TiddlyDrive comparison are still outstanding. Two distinct file IDs and cross-user session rejection are covered by simulation, not yet by a live two-file/account experiment. Existing production remains unchanged.
