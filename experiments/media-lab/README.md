# Media Lab: isolated test host

Not in `src/`, not in the release allowlist, never deployed by a workflow. The builder joins the current TiddlyDock server and browser code with the media prototypes and a separate TiddlyWiki. Access is restricted three ways: `webapp.access` is `MYSELF`, every entry point checks the owner, and the server only accepts the one wiki and folder that the lab created itself.

## Build

    LAB_OWNER=<owner's Google address> LAB_KEY=<16 hex characters> \
      node experiments/media-lab/build.cjs <path to huwiki-forge>

Needs `esbuild` and `hash.js` (1.1.7), found normally or through `NODE_PATH`. Output is `build/media-lab/Lab.js` and `appsscript.json`, ignored by Git. The same `LAB_KEY` reopens the same test wiki; a new one creates a new private folder and wiki. Never commit the owner address, script ID or `.clasp.json`. `LAB_FIXTURES=<dir>` embeds small test files as buttons, for browsers where automation cannot use the native file chooser.

## Check locally before every upload to Google

    node experiments/media-lab/browser-check.cjs <dir with .png .wav .mp4 .pdf> [screenshot dir]

Runs the built `Lab.js` unchanged in Node with an in-memory Drive (`local-host.cjs`) and the real TiddlyWiki in Chrome. Needs `playwright`; set `CHROME` if Chrome is elsewhere. No Google requests. It does not prove Picker, OAuth, Google quotas, real transfer speed or Safari.

## Use in Google: from GitHub

`.github/workflows/media-lab.yml` runs when `target.json` changes on `feat/private-media-upload-prototype`:

- `"action": "lab"` builds the lab from this commit and the pinned `forgeCommit`, and puts it in HEAD of the test project.
- `"action": "restore"` puts back the version that the test deployment serves.

The build has no access to credentials. The second job uses the existing `test` environment, accepts only the one project whose fingerprint is in `target.json`, first reads the served version to prove that restoring works, compares HEAD byte for byte after the push, and never creates a version or changes a deployment. Production is not reachable from this workflow. `labKey` is a label for the test folder and wiki, not a secret; the owner is stored as a SHA-256 value.

HEAD may only hold the lab while the owner is the only person with access. "Publish Apps Script" for `test` also replaces HEAD.
