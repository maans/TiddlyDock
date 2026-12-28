# Large wikis (experimental)

TiddlyDock's released limit is 40 MB because the whole wiki passes through Apps Script when it is created, opened and autosaved. Here the browser moves the bytes and the server decides.

- **Create:** reserved Drive ID, upload session made by the server for this page's origin, all bytes but the last piece (at most 256 KB) sent directly.
- **Open:** the browser reads the file with the user's existing `drive.file` token, checks SHA-256 and valid UTF-8, runs TiddlyDock's own HTML checks and adds the save script.
- **Autosave:** as create, on the existing file. Drive stores nothing until the server sends the last piece. It does so under the script lock, straight after the same `baseSha` check as `dockSaveWiki`. A newer version on Drive gives the usual conflict and nothing is overwritten. As in the released app, a write by another program between that check and the last piece cannot be excluded.

Not part of any release. The build for the test project puts it on the Media Lab start page. Test limit: 150 MB.

    node experiments/media-lab/build.cjs <forge>
    node experiments/large-wiki/browser-check.cjs <forge> theseus-ship

Open before release: the token on the wiki page (same question as for media), Safari/iPad memory, `dockSaveWiki` and this path sharing one route, Forge's own 40 MB checks, and the amount uploaded per autosave.
