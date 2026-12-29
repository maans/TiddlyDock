# TiddlyDock with media (experimental)

The whole TiddlyDock app, assembled like a release, plus the media part. The opening page, its loader, recent files, creating and autosave are TiddlyDock's own unchanged code (`assemble.cjs` lists the few patches). Own address in the test project; only two accounts, compared by SHA-256, get in. Open documents are not created, because they would point at this temporary address.

Media lives in TiddlyDock's own menu (`../media-upload/DockMenu.js`): "Tilføj fil fra Drev", "Upload fil", and "… filer skal vælges" when this person has not selected files yet, with the number on the TiddlyDock button. Results show in a small message beside the button.

- The first time, a member selects the wiki in Google Picker. Later it opens straight away, also from the list of recent files.
- Uploads go to the wiki's own folder when the user's account can use it, otherwise to a folder chosen once and remembered for that wiki.
- The app never changes sharing. When the folder is shared, the menu and the result say so.

Check everything locally: `sh experiments/check.sh <forge> <media dir> [screenshots]`. `.github/workflows/shared-wiki.yml` publishes when `target.json` changes, then restores HEAD.
