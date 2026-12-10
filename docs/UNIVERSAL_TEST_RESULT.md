# Universal controller: live Google/browser checks

**Current test status:** version 17, 86 passing tests. Private owner, school writer and school reader are verified on Chrome/macOS. See the latest sections below for live access, standalone-copy and checksum evidence; earlier sections are historical measurements.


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

Google Picker is operational after the approved Cloud setup, manual key entry and renewed runtime consent. The dedicated project has Picker and Drive APIs enabled, a Picker-only key restricted to Apps Script web origins, and private/school test users in external testing mode.

[Run 48569860053](https://github.com/maans/TiddlyDock/actions/runs/48569860053) published and read back version **10**, commit `4bc43de2dfc072f2da87e98f4e51b1443b6ca7f6`. The live Picker exposed a leftover fixed-file guard in the client callback; this release removes it and adds three chooser regression tests (74 total at that commit). The real Picker then opened the disposable fixture, saved a Unicode edit with a verified Drive ACK, and the app's “Åbn anden wiki” link opened a second, ordinary empty TiddlyWiki with its own file ID and controller. The second wiki was only read; independent two-file writes are not yet claimed.

Another Google account/read-only sharing, a physical iPad, the full music wiki and the TiddlyDrive comparison are still outstanding. Cross-user session rejection is covered by simulation. Existing production remains unchanged.

## Timing instrumentation release

[Run 48567060903](https://github.com/maans/TiddlyDock/actions/runs/48567060903) publishes separate client serialization/compression/RPC timings and server session/Drive timings. They are intended to locate the remaining delay; no new speed claim is made before collecting actual measurements.


## First detailed save sample (version 10)

The 2.55 MB fixture reports the following client DOM timings after a real Unicode edit and verified ACK. This is one sample, not a median or a performance acceptance result.

| Phase | Milliseconds |
| --- | ---: |
| Idle | 1,008 |
| Client serialization | 106 |
| Client compression | 107 |
| RPC including server | 15,206 |
| Total | 16,427 |
| Server preparation | 3,898 |
| Server lock | 311 |
| Server metadata preflight | 169 |
| Server upload and response | 7,245 |
| Server verification after receipt | 0 |
| Server application | 11,776 |

A following optimization avoids materializing the full HTML as an Apps Script `Byte[]` on saves: SHA-256 uses an explicit UTF-8 string digest, the size limit uses UTF-8 byte counting, and UrlFetch receives the HTML string with an explicit UTF-8 content type. These are documented Google APIs ([Utilities](https://developers.google.com/apps-script/reference/utilities/utilities), [UrlFetchApp](https://developers.google.com/apps-script/reference/url-fetch/url-fetch-app)). Unicode and byte-limit semantics remain tested. Its live performance is pending deployment and measurement.


## Verified string-upload release (version 11)

[Run 48570847413](https://github.com/maans/TiddlyDock/actions/runs/48570847413) published and read back version **11**, commit `f03b3a7e4b27021d9444fd1aae90ff30888d9264` (75 passing tests). Two subsequent Unicode edits received verified Drive ACKs:

| Fixture | Client total incl. idle | RPC | Server preparation | Server upload | Server application |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2.55 MB, sample 1 | 8,843 ms | 7,669 ms | 883 ms | 3,057 ms | 4,299 ms |
| 2.55 MB, sample 2 | 8,942 ms | 7,816 ms | 882 ms | 3,317 ms | 4,555 ms |
| 7.03 MB music copy, sample 1 | 16,772 ms | 15,363 ms | 923 ms | 3,257 ms | 4,598 ms |

The large fixture is a separate copy; the original's 7,032,796 bytes and SHA-256 remained unchanged. Picker opened the music copy, the repertoire rendered, and a new Danish/emoji test tiddler saved successfully. Two different file sessions have now performed live writes. Independent metadata checks confirm distinct files; a reload/content-isolation check follows the next release.

The small fixture improves materially in these observations, but this is not yet a five-sample paired benchmark against TiddlyDrive. The large fixture shows substantial RPC overhead beyond server processing. Performance acceptance remains open. A following change reuses the already-read byte array during opening, eliminating two full byte conversions, and exposes load RPC/decode/boot/server timings as a DOM attribute. A UTF-8 byte-limit regression brings the local suite to 76 tests.


## Large standalone download and opening profile

The normal Save button downloaded the 7 MB music copy as complete standalone HTML: **7,033,055 bytes**, SHA-256 `323db57d5294791c701758c4d6cedc88294413054db6a43d8e75e9b4d12436c0`. Independent Drive metadata returned exactly the same bytes/hash. The HTML contains 90 tiddlers, the TiddlyWiki core and the Unicode test text; runtime context and session-signing code are absent.

Version 12 adds RPC-to-controller-ready timing (it excludes the initial Apps Script page request). One opening sample per fixture:

| Fixture | RPC | Server content/read | Server prepare | Server total | Wiki boot | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2.55 MB | 7,344 ms | 3,155 ms | 1,210 ms | 4,758 ms | 186 ms | 7,546 ms |
| 7.03 MB | 17,652 ms | 9,616 ms | 4,429 ms | 15,011 ms | 273 ms | 17,957 ms |

These profiles locate a further expensive full-byte conversion path. The following optimization keeps the HTTP response as a native Blob and hashes decoded UTF-8 directly. A matching raw Drive checksum proves the exact bytes without exporting a full Byte[]. Missing or stale metadata still hashes actual response bytes, and lossy UTF-8 input is rejected before creating an editable session. Three new regressions cover the fast path, fallback/race and invalid encoding (79 local tests). Live timing for that optimization is pending.

The ordinary app URL now opens the chooser even when a legacy private default-file property is retained for old RPC compatibility; explicit `fileId` and Drive open-state links still open their selected file.


## Version 14: verified native-Blob opening

[Run 48573068935](https://github.com/maans/TiddlyDock/actions/runs/48573068935) published and read back version **14**, commit `6e1af854673dd489532ec3817317de799ca7e7eb`. Both real files opened successfully with matching content checksums. The second test tiddler survived reload, and the first fixture retained its own distinct text. One measured opening per file, from the loader RPC to the controller ready state (excluding the initial Google page/login):

| Fixture | RPC | Server content/read | Server prepare | Server total | Wiki boot | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2.55 MB | 3,177 ms | 591 ms | 79 ms | 1,001 ms | 170 ms | 3,368 ms |
| 7.03 MB | 6,782 ms | 2,219 ms | 208 ms | 3,775 ms | 263 ms | 7,082 ms |

A further Unicode edit after the new opening path received **Gemt på Drev ✓** in **7,382 ms** including 1,002 ms idle. RPC was 6,210 ms, server application 3,205 ms, preparation 277 ms and upload 2,562 ms. No comparison to TiddlyDrive or full page-to-ready benchmark is inferred from these samples.

## Next access test, awaiting approval

The live test webapp remains **MYSELF**, executing as the accessing user. OAuth remains External/Testing with the private and school accounts configured as test users. School-account testing cannot proceed through an owner-only webapp.

The release tooling now supports an explicit test-environment variable `TEST_WEBAPP_ACCESS=ANYONE` for signed-in Google users, with owner-only as the default. It records the access setting in the release receipt and preserves the recorded setting during rollback. Anonymous access and invalid values are rejected. This configuration has **not** been activated. Approval is required before broadening the test webapp's access. The prepared change has 84 passing local tests, including access-policy and rollback regressions.


A second version-14 opening sample measured **4,052 ms** for the small fixture (server 2,119 ms, RPC 3,852 ms, boot 180 ms), and **5,983 ms** for the music copy (server 2,491 ms, RPC 5,731 ms, boot 215 ms). The final small-fixture edit survived another reload. These remain RPC-to-ready observations excluding the initial Google page/login. The 84-test suite also passed in GitHub CI for `f8c497d0f3cbe83d313e26d110727a137affb721`. Approval to enable signed-in test access is pending; the live Google deployment remains version 14 with owner-only access.


## Approved multi-account test access

The owner approved signed-in test access. The GitHub **test** environment variable `TEST_WEBAPP_ACCESS=ANYONE` is saved. [Run 48583258558](https://github.com/maans/TiddlyDock/actions/runs/48583258558) published and read back version **15**, commit `b2933817702c7e17cf0ac324c7412214bd0d91e0`. Google's Manage Deployments UI independently confirms **Anyone with a Google account** and **User accessing the webapp**. OAuth remains External/Testing. Production is unchanged.

The school account completed the expected email / `drive.file` / external-request consent and opened the separately copied music wiki through the real Picker. It edited the test tiddler and received **Gemt på Drev ✓**. Client timing was 18,256 ms including idle (16,965 ms RPC; server application 6,275 ms). Independent Drive metadata confirmed the new copy is 7,033,196 bytes, SHA-256 `2ff4a04c1223c37b05a1de2493917fbe68f58b4e790c48e7a4b0becc79ea1b3c`. The edit survived reload.

Multi-login initially routed the bare app URL to Google's unavailable-file page. Explicit account selection through `authuser` reached the school account correctly. Version **16**, [run 48585052886](https://github.com/maans/TiddlyDock/actions/runs/48585052886), commit `fc0b5543706326766653896c56d522784678618d`, retains that account in the file URL/history and “Åbn anden wiki” navigation, and displays the account in the chooser. Navigation was repeated successfully without returning to the wrong account. The linked-file Picker authorization flow is covered by regression tests; its argument was corrected to Google's documented string format in the following commit. The suite now contains 86 passing tests.

The disposable small fixture was shared read-only with the owner's school identity without email notification. Google Drive placed this newly shared test file in the recipient's Spam; its known contents and owner were verified directly, and it was marked Not spam. Drive confirmed it moved to Shared with me. The application cannot override Drive permissions or Spam filtering. The live read-only editing/download check follows the corrected Picker release; no live read-only pass is claimed yet.


## Live reader result and version 17

The read-only fixture became visible in the school account's real Picker after removal from Spam. It opened with **Læseadgang · Gem henter en lokal kopi**. A local Danish/emoji edit was confirmed through the normal wiki editor. The status remained read-only; normal Save downloaded a full standalone HTML file containing that local edit.

| Item | Bytes | SHA-256 |
| --- | ---: | --- |
| Remote fixture, unchanged before/after reader edit | 2,553,218 | `d0110618b601bd96d76c1722e790c1bd27d5fae381c6eb79853841b1f94a7776` |
| Reader's local HTML, containing its own edit | 2,553,143 | `89d2b4131b9b257b2ec9ff320f06af1f42de26111525eb5720573b97527f6c2c` |

The local copy contains 12 tiddlers, the TiddlyWiki core and the reader's exact Unicode text. It contains neither runtime/load context nor the school account email. Independent Drive metadata confirmed that the remote checksum stayed unchanged. Subsequent clean opens from the school reader account and the private owner account both showed the original remote text. The server-side rejection of forged reader writes is covered by regression tests; this live check verifies normal browser behavior and unchanged remote content.

[Run 48585960891](https://github.com/maans/TiddlyDock/actions/runs/48585960891) published and read back version **17**, commit `9faccc3aeda29d532bd815c4cee717ba6dc68d9f`, retaining signed-in test access. 86 tests pass locally and in CI. Version 17 was opened successfully as the school reader and private owner. The original music wiki still has its original 7,032,796 bytes and SHA-256 `99121a3e29963dc3f11c6114c84e40bc4e0dc0b8d14924deda2a2db26d129e90`.

### Multi-login limitation

Google's account routing can still show its unavailable-file page for a non-default account when several accounts share a browser profile. The school account succeeded after explicit `authuser` selection; the private account succeeded in its own browser profile. Account retention in app navigation is verified, but a general Google multi-login fix is not claimed. Use the corresponding browser profile when Google's account selection fails; OAuth remains in testing mode.

Remaining acceptance: physical iPad/Safari, connection-loss behavior on actual devices, a paired TiddlyDrive benchmark, external-writer atomic conflict behavior, distribution/production and the Forge create/open integration. These results establish the private/school reader/writer desktop flows, not completion of the entire 1.0 plan.


## 2026-12-10: account routing investigation and targeted switch fix

Google documents that simultaneous Google account sign-ins are not fully supported by Apps Script web apps: https://developers.google.com/apps-script/guides/support/troubleshooting#issues_with_multiple_google_accounts

This investigation separated two observed behaviors in the same Chrome profile with a private and a school account:

| Check | Observed result |
| --- | --- |
| Neutral deployment URL, diagnostic and normal chooser | Started successfully on the private account |
| Previously observed numeric account route `/macros/u/1/s/…/exec?diagnostic=1` | Google displayed its unavailable-file page instead of the diagnostic page |
| School-domain deployment route, diagnostic and normal chooser | Started the same application commit successfully |
| Before the fix: school → account chooser → private | Returned to the school-domain URL and still showed the school account |
| After the fix: school → private → school | Each step showed the selected account in the application's account header |

The application-level defect was the account switch continuation: ScriptApp.getService().getUrl() can include the current Workspace domain. Keeping that domain in the chooser's return URL can force the old Workspace account even after another account is selected.

Commit `bdd6fe7ee23d40d77442ebd3c4ab157469b6f7a2` canonicalizes only that continuation to the deployment's neutral `/macros/s/…/exec` URL. Current-session navigation keeps its account-specific route and email hint. File, Edition, language and chooser intent continue through the existing resume parameters. The fix passed all 138 automated tests, then [release run 48643590671](https://github.com/maans/TiddlyDock/actions/runs/48643590671) and the authenticated two-way account-switch check above.

This is a verified fix for the reproduced application defect, not a general resolution of Google's multi-login limitations. The numeric-route failure occurs before TiddlyDock's diagnostic handler returns; application code cannot render recovery UI on that Google error page. Do not promise that Marketplace approval will eliminate the platform behavior. Google's documented fallback is a session with only the intended Google account.
