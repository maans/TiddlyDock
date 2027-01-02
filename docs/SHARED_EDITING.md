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

### Other people's changes are shown first

What somebody else saved is fetched and compared, and then only listed: number, edited, new, deleted, edited by both. Nothing in the open wiki is touched before “Fetch” (`mergeVersion(version, true)` returns `ask`, and the version waits in `held`). The choices are fetch, download a copy of the wiki as it stands in the browser, or not now.

- While a version waits, nothing is saved, as that would overwrite the other person's work. Own changes stay in the page and, after 30 seconds or “Not now”, in the ordinary backup on Drive. The status line says so and leads back to the question.
- “Not now” is not asked again for the same version, except once when something here is first ready to be saved.
- No question for one's own changes from another device, for changes that consist of messages or a chosen user name only, or where the presence part is not available.
- The list is made when asked for (“See changes”) or when something is to be saved or edited, never while polling. It takes the one call the fetch took before.

## Comments

One row in the menu, “Kommentarer / Comments”. It is the collaboration plugin from Forge (`plugins/collaboration` in huwiki-forge), fetched only when somebody with edit access adds it, and it does not depend on TiddlyDock.

| Choice | Who | What happens |
| --- | --- | --- |
| Hide | the person, this browser | CSS in the page; remembered in the browser; nothing is saved in the wiki |
| Disable | everyone | TiddlyWiki's own `$:/config/Plugins/Disabled/…`; messages stay |
| Uninstall | everyone | the plugin tiddler is deleted; messages stay as ordinary tiddlers with `role: comment` and return with the plugin |

Adding, disabling and uninstalling save the wiki and open it again. Readers can only hide. Messages are saved, merged and fetched like all other tiddlers.

New messages: a save tells the server which messages it adds (the random title, the name it is signed with and the tiddler it belongs to). The last ten lie with the note about the last save, 6 hours in the script cache, so others hear of a message before they fetch anything and without calls to Drive. “Show” fetches through the ordinary merge and sends the plugin `forge:open-message`. The plugin itself shows what is unread, also when the wiki is opened later, and remembers what has been read in the browser.

Who writes: TiddlyWiki keeps `$:/status/UserName` in the wiki, so in a shared wiki it would sign everybody's messages. A name chosen in TiddlyDock is therefore marked with `dock-user`, a signed code for that person and wiki, and counts for that person only. A name without a mark counts for the owner of the file. Otherwise the display name from Drive is used, unless the person has hidden it. The result is given to plugins in `$:/temp/Forge/UserName`, which is never saved. The email address is never used.

## Calls to Drive

| Action | Calls |
| --- | --- |
| Save | 2, as before |
| Save with merging, newer version already known | 3 |
| Save with merging, newer version not known | 4 |
| Who is here, same tiddler, newer version | 0 (script cache); one check when returning after 10 minutes, or every 30 minutes |
| Backup written / removed | 1 / 1, only after three failed saves, when merging is impossible, or when own changes wait for an answer |

## Backup

Unsaved changes are kept in the browser's own storage when the page closes, without any call. After repeated failures `dockSaveBackup` writes them as JSON to the user's My Drive, and the user property `dock-backup:<fileId>` points to the file. They are offered through TiddlyWiki's ordinary import.

## Tests

`tests/shared-editing.test.cjs` uses several accounts with one lock and one cache. `tests/media/together-check.cjs` runs the built release with two accounts in Chrome. `tests/media/merge-check.cjs` covers merging, the warning and the backup, and counts every call. `tests/media/comments-check.cjs` covers the comments row and the names. They simulate Google's services.
