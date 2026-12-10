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
