# TiddlyDock workspace and Forge entry — verified 2026-12-10

Current isolated test release: Google version **22**, commit `c7b685f180409e8fead680ae6c8fd6be992a5c14`.
[Publish and read-back run](https://github.com/maans/TiddlyDock/actions/runs/48605220079) passed both jobs, including 121 automated tests.
Production is unchanged. Google Auth remains External/Testing for the owner's private and school accounts.

## Public Forge entry

[Open TiddlyDock on Forge](https://forge.xn--mns-ula.dk/#TiddlyDock) is published.
[Forge PR 107](https://github.com/maans/huwiki-forge/pull/107) adds a dedicated bilingual tiddler, a visible homepage entry, an embedded app and an explicit new-tab button.
Live Chrome verification confirmed the homepage link, the rendered tiddler, the signed-in embedded app, and the new-tab button opening the actual file chooser.
Use the new-tab button for Google sign-in when embedding is restricted.
The Forge entry is public; application authorization remains restricted by Google's test-user list.

## Workspace, account and companion-document checks

[TiddlyDock PR 7](https://github.com/maans/TiddlyDock/pull/7) adds the redesigned workspace, icon, recent/created lists, account chooser and companion documents.

Verified in live Chrome:
- A Forge edition button assembled the selected edition; choosing a Drive folder created and opened the wiki and its companion document.
- Drive's actual **Open with → TiddlyDock** menu opened an ordinary HTML fixture and produced its native Google Doc named **Åbn [filename]**.
- The document displayed a readable clickable label. Clicking it reopened the same HTML; the existing companion document was reused.
- The ordinary HTML's source SHA-256 remained unchanged.
- The recent list included both HTML and the created wiki; the created filter showed the newly created wiki.
- Switching from the private account through Google's chooser to the school account showed the school's own list and account identity.
- Opening a read-only shared wiki as the school user created a companion in the school's private Drive root, without changing source-file sharing.
- The new icon was uploaded to Drive UI integration; secondary HTML MIME types and extensions were saved successfully.

Drive UI integration uses the current isolated test deployment. The additional drive.install consent was completed for both test accounts.
Local import previously passed disk → folder → Drive copy → edit/save/reload; see [LOCAL_IMPORT.md](LOCAL_IMPORT.md). The redesigned disk import and companion flow share the persistent-copy path, but a fresh complete native file-dialog run after PR 7 is still pending.

## Remaining acceptance

- Physical iPad/Safari testing, including Google authentication, file selection and following the companion link.
- Fresh responsive checks on an actual mobile browser; desktop viewport emulation did not provide reliable width measurements in this session.
- Reverse account switch from school to private, including domain-qualified Apps Script links.
- Public Google OAuth readiness and deliberate production promotion. Existing production was not modified.
- A browser extension remains an optional separate feature; none has been built.
- Forge's edition-creation buttons remain behind the existing docktest preview while OAuth is restricted to test users.

The Forge homepage browser suite passed for the entry branch. Existing unrelated Forge source-test failures were already reproduced on baseline main; they were not introduced or fixed by this entry.
