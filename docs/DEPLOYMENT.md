# GitHub → Google Apps Script

All application changes start in GitHub. `Publish Apps Script` is a manual workflow on `main`; merging code runs tests but never publishes a Google webapp automatically.

> **Warning: `test` is public.** The public address `https://måns.dk/td/`, Forge, existing Open documents and **Open with → TiddlyDock** in Drive all lead to the deployment of the environment called `test` (seen 2026-12-29: files registered in the test project are known there). Publishing to `test` therefore reaches users at once. The environment `production` is a second project with its own deployment; which address uses it has not been established. Both need the same release, and script properties such as `TIDDLYDOCK_MEDIA` must be set in both. Try unreleased code in a separate deployment, as the `shared-wiki` workflow on the experiment branch does, until the addresses are sorted out.

## Current verification

The release builder, deployment sequencing and failure/rollback paths are covered by automated tests. The installed clasp 3.4.1 has also selected the seven intended files in an offline check. The first real GitHub-to-Google run and authenticated browser save/reload now pass: see [PIPELINE_TEST_RESULT.md](PIPELINE_TEST_RESULT.md). Mock deployment tests remain separate from these live checks.

## One-time owner setup

Create two GitHub repository **Environments** named `test` and `production`. Configure each environment with its own secrets:

| Secret | Value |
| --- | --- |
| `APPS_SCRIPT_ID` | The existing Apps Script project ID for this environment |
| `APPS_SCRIPT_DEPLOYMENT_ID` | Its existing versioned webapp deployment ID, beginning `AKfy` |
| `CLASPRC_JSON` | The full JSON credential file from a clasp login by the account allowed to update that project |

Use the isolated private test project for `test`. Keep its existing webapp deployment so its `/exec` URL stays the same. Script Properties, including `TIDDLYDOCK_FILE_ID`, stay in Google and are not part of the code upload. The build contains no test fixture creation functions; it replaces the test harness with the application code.

The owner must transfer credentials directly to GitHub's encrypted secret form, never into source, an issue, a log, or chat. These credentials authorize clasp API access as the Google account. Use a dedicated account where practical; revoke/rotate the credential when access changes. Apps Script API must be enabled for that account. A fresh clasp login may be needed if the existing credentials have expired or have insufficient scopes.

Leave the production environment variable `ALLOW_PRODUCTION_RELEASE` unset until acceptance is complete. Production publishing and rollback require its explicit value `true`; production deployment also requires a different project from test, a successful test artifact and the browser confirmation checkbox. GitHub environment protection can add an owner review if available for the repository/account.

## Publish to test

1. Open Actions → **Publish Apps Script** → **Run workflow** on `main`.
2. Select environment `test`, operation `deploy`. Leave the source run ID empty.
3. The workflow tests and builds that exact main commit, uploads the seven files, creates an immutable Google version, downloads it again and compares application files byte for byte and manifest JSON semantically before changing the existing webapp deployment.
4. Check the run summary and `tiddlydock-deployment` artifact. `published-api-verified` means the code and deployment version were checked through the API. It does **not** mean the private browser page was opened successfully.
5. Open the private test URL while signed in. Verify opening, edit/autosave/reload, stale-tab conflict recovery, native local HTML download and the diagnostic Git commit. Record actual opening and saving times separately from idle delay.

The workflow refuses a missing target deployment, unexpected files, changed readback bytes or a deployment version that changed during preparation. It does not create a replacement URL or silently publish to another project. It restores neither Drive wiki contents nor Script Properties during rollback.

## Promote the tested build

Run the workflow with environment `production`, operation `deploy`, and the numeric run ID of a successful **test release**. Check `browser_tested` only after that release passes authenticated browser checks. The workflow downloads the exact saved artifact from that run, validates its receipt and checksums, and applies production access settings (`USER_ACCESSING` / `ANYONE`). It does not rebuild application code from a newer commit. Test access is `USER_ACCESSING` / `MYSELF`.

Promotion verifies Google content and the deployment version in the same way. An authenticated production browser check remains required. An anonymous curl check cannot establish private webapp health, so no such check is reported as successful.

## Roll back

Run the same workflow with the affected environment, operation `rollback`, and a successful **prior run for that same environment and project**. It verifies the old immutable Google version against the retained artifact before changing anything, restores project HEAD to that code and repoints the existing deployment to the old version. No new URL or new Google version is created. The receipt records the replaced version so a later recovery can be traced.

Artifacts are retained for 90 days. Download release artifacts and receipts for releases that must remain recoverable beyond that window; the workflow deliberately refuses unavailable or mismatched artifacts. The initial pre-pipeline Google version has no matching receipt and cannot be selected through this automated rollback path. Keep that version and the existing reference export for first-run recovery.

## Implementation boundaries

The release contains only `DriveStore.js`, `Filvalg.html`, `Kode.js`, `LegacyApi.js`, `LegacyStatus.js`, generated `ReleaseInfo.js`, and `appsscript.json`. Reference exports, fixtures, test runners, local credentials and the artifact manifest are excluded. The root `.claspignore` continues to deny accidental direct pushes.

Each build embeds its full Git commit in `TIDDLYDOCK_BUILD` and `dockReleaseInfo()`. A manifest hashes all seven files; the uploaded environment-specific manifest hash is recorded separately. Product code has no npm dependencies and builds with Node 22 built-ins. The deployment CLI is pinned directly to clasp 3.4.1; its npm transitive dependencies are not vendored or lockfile-pinned. Credentials exist only in a private temporary directory and are deleted on normal completion or handled failure. Deployment artifacts contain hashes and version numbers, not credentials or private project/deployment IDs.

This pipeline does not by itself complete universal file selection, improve the eight-second autosave delay, make Drive writes atomic against external clients, or validate school/iPad access. Those remain tracked in [COMPLETION_PLAN.md](COMPLETION_PLAN.md).

Google reformats `appsscript.json` when storing a version. Readback therefore compares the complete parsed JSON with sorted object keys; array values, scopes and access settings must still match exactly. JavaScript and HTML retain byte-for-byte comparisons.

The deployment API listing can lag behind a successful update. Final confirmation retries reads with bounded delays, and records the observed versions; an unconfirmed outcome remains failed. The first live publication, subsequent version and rollback to the first version now pass. See [PIPELINE_TEST_RESULT.md](PIPELINE_TEST_RESULT.md).

## Release format with the media part

Schema-3 artifacts contain eleven application files, adding `Media.js` and the generated `MediaPage.js`. Schema 1 and 2 are still accepted for rollback. The media part can also be switched off without a release; see [MEDIA.md](MEDIA.md).

## Generic-app release format

Schema-2 artifacts contain nine application files, adding `App.js` and `Browser.js` to the original seven. The builder includes only this exact allowlist. The current deployment tooling also accepts the original schema-1 seven-file artifacts for rollback; each schema has a separate exact allowlist. Generic browser and session checks are documented in [UNIVERSAL_TEST_RESULT.md](UNIVERSAL_TEST_RESULT.md).


### Signed-in test accounts

The test webapp defaults to `MYSELF`. After explicit owner approval, set the **test environment variable** `TEST_WEBAPP_ACCESS=ANYONE` and run the test deployment workflow. This permits signed-in Google users at the webapp layer; Google Auth must remain in Testing with the intended test accounts configured. This is separate from sharing each Drive file. Do not select anonymous access. The release receipt records `webappAccess`; rollback restores that recorded policy, falling back to the original owner-only policy for older test receipts. Leaving the variable unset preserves owner-only access. Production access settings are unaffected by this test variable.
