# GitHub → Apps Script: first real verification

**Current test status:** isolated Google version 22 is published and read back from GitHub; 121 automated tests pass. The redesigned workspace, companion Google Docs, Drive Open with, account chooser and permanent Forge entry are available in the test deployment. Production is unchanged. See [current workspace results](WORKSPACE_TEST_RESULT.md) for verified paths and remaining acceptance.


Date: 2026-12-10. Environment: isolated private test project, Chrome/macOS, existing 2.57 MB TiddlyWiki fixture.

## First successful publication

[Workflow run 48559112770](https://github.com/maans/TiddlyDock/actions/runs/48559112770) passed prepare and publish. It built commit `3c7ddc57bd780b82787d819d4fbf80490fc00074`, uploaded only the seven app files, created Google version **4**, read the immutable version back and verified application bytes and manifest settings before updating the existing deployment.

The authenticated `/exec?diagnostic=1` page displayed `git:3c7ddc57bd780b82787d819d4fbf80490fc00074`. The existing test URL was retained.

In the actual wiki, a test tiddler was edited with Danish characters, emoji and the text `GitHub → Google, version 4`. The UI acknowledged **Gemt på Drev ✓**. Reloading through the published URL showed the changed text and **Ingen ændringer at gemme**. This verifies the newly published server's load/save path with the existing controller. Native local download and stale-tab conflict were previously verified separately; they were not repeated in this first publication check.

## Issues caught before publication

The initial workflow definition used a runner context where GitHub did not accept it. Workspace paths fixed workflow validation. Two initial Google attempts stopped before updating the deployment because the returned manifest differed. JSON formatting is now compared semantically while all keys, values and array contents remain checked. The build had also unnecessarily changed the reference timezone from Europe/Berlin to Europe/Copenhagen; Google returned Europe/Berlin. Preserving the original manifest timezone resolved the mismatch. Application JavaScript and HTML retained strict byte comparisons throughout.

57 automated tests pass locally and in GitHub CI after these corrections. An offline check with the actual clasp 3.4.1 also verifies the seven selected files.

## Limits and remaining acceptance

This establishes the GitHub-to-Google connection and an authenticated basic browser save/reload. It does not establish a speed improvement from the pipeline itself. The application still has its original eight-second autosave delay and a fixed privately configured wiki target. Full performance comparison, universal selection, physical iPad/Safari and other-account access remain open in [COMPLETION_PLAN.md](COMPLETION_PLAN.md).

## Live rollback and delayed deployment confirmation

A second release exposed a delayed deployment listing after a successful update. The original immediate confirmation correctly refused to report success, although Google had accepted the update. Confirmation now retries **reads only**, bounded to five delays of 1, 2, 4, 8 and 15 seconds. It never repeats the update mutation. Observed version numbers are recorded; a persistently different version still fails. Two additional regression tests cover both outcomes.

[Release run 48560355846](https://github.com/maans/TiddlyDock/actions/runs/48560355846) successfully published Google version **6**, built from commit `a62a1a7acc9c18e9761340630da283a40704b402`. The authenticated diagnostic page displayed this newer commit.

[Rollback run 48560690017](https://github.com/maans/TiddlyDock/actions/runs/48560690017) selected the retained artifact and receipt from run 48559112770. It verified the old Google version, restored project HEAD and repointed the same deployment from **6 → 4**, without creating a new version. Both workflow jobs passed. The authenticated diagnostic page, opened with a fresh check query to avoid a cached page, displayed `git:3c7ddc57bd780b82787d819d4fbf80490fc00074` again. The wiki reloaded with the saved Danish/emoji test text intact.

The rollback experiment left the test environment on verified version 4 at that point; later releases supersede it as documented below. Main contains the newer deployment tooling. Future application releases use the manual workflow as usual. Production remains disabled and unchanged.


## Current test deployment: signed-in multi-account checks

The earlier version-4 state above records the rollback experiment, not the current deployment. Subsequent verified releases are documented in [UNIVERSAL_TEST_RESULT.md](UNIVERSAL_TEST_RESULT.md).

After explicit owner approval, the test environment now sets `TEST_WEBAPP_ACCESS=ANYONE` (signed-in Google users, not anonymous), while Google Auth remains External/Testing. [Run 48585960891](https://github.com/maans/TiddlyDock/actions/runs/48585960891) published and read back **version 17**, commit `9faccc3aeda29d532bd815c4cee717ba6dc68d9f`. Google's deployment UI independently confirmed the accessing-user execution model and Google-account access. The workflow retains the existing test URL. Access policy is stored in the receipt and preserved on rollback.

86 automated tests pass. Live Chrome checks now include the private owner, school writer on a separate music copy, school reader on the small fixture, unchanged remote checksum after a reader edit, and a distinct standalone local HTML download. Google multi-login routing can require using the appropriate browser profile. Existing production remains disabled and unchanged.


## HTML, diskimport og genstart – version 19

[Udgivelse 48593548213](https://github.com/maans/TiddlyDock/actions/runs/48593548213) har testet, bygget, publiceret og genhentet Google-version 19 for commit `25255b124d93ec3eb1aa82471ec3c6b4a3a1446f`. 108 tests består. Den eksisterende isolerede testadresse er bevaret.

Efterfølgende browserkontrol bestod: lokal wiki → rigtig mappevælger → ny Drev-fil → automatisk åbning → redigering → autogemning → genåbning. Almindelig HTML fra disk og Drev blev vist med fungerende JavaScript og uden wiki-controller; lokal HTML-download var byte-identisk. [Detaljer](LOCAL_IMPORT.md). Produktion er endnu ikke opdateret.
