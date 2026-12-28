# Shared wiki test (experimental)

One wiki on Drive, edited by exactly two accounts, with media in a shared folder. Own address in the test project; the server compares hashed addresses and refuses everybody else. The owner creates the wiki and shares its folder by hand on Drive. The app never changes sharing. Sharing or moving an uploaded file no longer makes it unreadable: the ID, type, size, SHA-256 and the reader's own Drive access decide.

    LAB_USERS='["<sha256 owner>","<sha256 member>"]' LAB_KEY=<16 hex> node experiments/media-lab/build.cjs <forge>
    node experiments/shared-wiki/browser-check.cjs <dir with .png and .wav>

The check needs a build for `owner@example.org` and `member@example.org`. `.github/workflows/shared-wiki.yml` publishes when `target.json` changes, then restores HEAD.
