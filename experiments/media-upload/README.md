# Private media upload — isolated prototype

Not in the release build, no live deployment; no browser bridge or Picker wiring. This experiment reuses the existing TiddlyDock server helpers (`dockSessionFile_`, `dockMetadata_`, `dockDriveRequest_`, `dockHash_`, `dockSign_`, `dockUser_`) without changing OAuth, the original wiki saver, school's HUWiki or Apps Script manifests. Never deploy this file directly from the experiment folder.

The initial 4 MiB limit follows Google's small-file multipart guidance. Larger/resumable media and shared folders are separate future tasks. The server verifies that the current signed wiki session is editable and that the supplied folder is a writable, non-shared My Drive folder. Selection must be initiated explicitly by a Picker UI; API access is checked but is not cryptographic proof of a user's Picker gesture. No public links or changes to file permissions. Check folder and file metadata separately; Google authorization with existing drive.file still controls actual access. Real private/shared metadata behavior must be tested before release.

1. `dockMediaSelectFolderPrototype({session,folderId})` — verify selected folder and issue runtime-only signed destination token bound to user and wiki.
2. `dockMediaReservePrototype({session,destination,name,mime,size,revision})` — validate descriptor and reserve ID with Drive files.generateIds. Return signed reservation, expiring in one hour, bound to user/wiki/folder/bytes. No media file created at reservation time.
3. `dockMediaCommitPrototype({session,reservation,base64})` — recheck session, folder and exact bytes; create using reserved ID with multipart upload; confirm that resulting private file remains in expected folder; read back bytes and verify SHA-256. Repeating same reservation does not overwrite or create duplicate; after uncertain response retry same reservation. A browser session cache for outstanding reservations, recovery after expiry and orphan management are still TODO. Never save tokens or Base64 media in ordinary tiddlers. Raw Base64 is transport payload only.

The returned reference conforms to Forge Media Services staging contract. No public `_canonical_uri`, credentials or token lives inside the returned `reference`. The eventual `tiddlyDockMediaUpload` browser bridge must implement destination selection, retained reservation retry, resolver, and actual permission-aware state before Forge uploader can be enabled. It must coordinate with autosave and preserve the original source on cancellation or failure. Actual Drive, browser and TiddlyWiki tests remain outstanding.

## Verification

`node --test experiments/media-upload/MediaUpload.test.cjs`

Five simulated tests: exact private readback/idempotent retry, recovery after lost response, permission restrictions, tampering and wrong account/payload, readback failure. Uses fake server token and mock Drive API only; no real data, key or external request.

Google API: https://developers.google.com/workspace/drive/api/reference/rest/v3/files/generateIds (drive.file supported); https://developers.google.com/workspace/drive/api/guides/manage-uploads (multipart for small files, resumable for larger). No OAuth manifest changes.
