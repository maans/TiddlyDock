# Several people, one app and one wiki

## Saving queue

Google's script lock is shared by everybody who uses TiddlyDock. Until January 2027 it was held during the whole save, creation or Open document, so one person's upload held up everyone else's, in any wiki. `dockClaim_` in `src/DriveStore.js` now holds it only while a claim for one name (a file, a creation) is noted in the script cache. The calls to Drive happen outside the lock.

- Same file: still one writer at a time; the next waits up to 30 seconds and the page then retries.
- The SHA-256 check before writing is unchanged. A claim that has disappeared stops the save before anything is written.
- Cache entries can disappear early. Between that last check and the upload two simultaneous writers are then possible, as external changes always were. Drive's version history is the fallback.
- If the cache fails altogether, the script lock is held throughout as before.

## Who has the wiki open, and is there a newer version?

`src/Presence.js` notes open tabs in the script cache for 150 seconds and the last save for 6 hours. Nothing is stored in the wiki or on Drive. A visible tab asks every 30 seconds with others present, otherwise every minute; hidden tabs are silent unless something is being edited. A possible newer version is always confirmed with Drive's own checksum before a notice is shown.

No new OAuth scopes: the email comes from `userinfo.email`; the checksum and the user's own display name (`about.get`) come with `drive.file`. Both were already in use. Without a name the email is shown.

Names and email addresses are shown only between people who opened the file with edit access, and not for those who removed the tick (User Property `dock-presence-hidden`, `yes` = hidden). The public privacy text describes this; change them together.

## Merging

The browser keeps the version the page came from. Only when Drive holds another version is the newest file fetched (`dockReadLatest`, one Drive call) and compared per tiddler in `mergeVersion`. Nothing of this runs when opening or saving normally.

- Changed on one side only: that side wins, deletions included. Deleted on one side and changed on the other: the changed one is kept.
- Changed on both sides: joined only when one side changed nothing but tags and similar fields. Otherwise the version on Drive keeps the title, and the other is saved as “Title – name date”. Copies of system tiddlers lose their tags so that they take no effect. Of two plugin versions the newest is kept.
- A draft open while another version of its tiddler comes in is compared when it is finished (`settleDrafts`).
- Another TiddlyWiki version, an encrypted wiki, or a file where most tiddlers are gone is never merged; saving stops as before.

## Calls to Drive

| Action | Calls |
| --- | --- |
| Save | 2, as before |
| Save with merging, newer version already known | 3 |
| Save with merging, newer version not known | 4 |
| Who is here, same tiddler, newer version | 0 (script cache); one check when returning after 10 minutes, or every 30 minutes |
| Backup written / removed | 1 / 1, only after three failed saves or when merging is impossible |

## Backup

Unsaved changes are kept in the browser's own storage when the page closes, without any call. After repeated failures `dockSaveBackup` writes them as JSON to the user's My Drive, and the user property `dock-backup:<fileId>` points to the file. They are offered through TiddlyWiki's ordinary import.

## Tests

`tests/shared-editing.test.cjs` uses several accounts with one lock and one cache. `tests/media/together-check.cjs` runs the built release with two accounts in Chrome. `tests/media/merge-check.cjs` covers merging, the warning and the backup, and counts every call. They simulate Google's services.
