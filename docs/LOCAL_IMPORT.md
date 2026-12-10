# Vælg en wiki fra disk

1. Åbn TiddlyDock, og vælg **Vælg wiki fra disk**.
2. Vælg en komplet TiddlyWiki HTML-fil fra din computer eller iPads Arkiver.
3. Vælg filnavn og **Vælg mappe på Drev**.
4. Tryk **Opret wiki på Drev**. Den nye fil åbnes, når Google har bekræftet indholdet.

Den lokale original bliver ikke ændret. TiddlyDock opretter en ny HTML-fil i den valgte mappe. Filer i delte mapper får mappens deling. Den almindelige TiddlyWiki Gem-knap henter fortsat en lokal HTML-kopi; efterfølgende autogemning opdaterer den nye Drev-fil.

En fil skal være gyldig UTF-8 og højst 9,5 MB. Ugyldig eller ufuldstændig HTML bliver afvist før oprettelse. Mappevalg bruger den eksisterende Google Picker-opsætning og `drive.file`; der er ingen nye OAuth-scopes.

## Genoptagelse

Hvis oprettelsens kvittering går tabt, bruges **Genoptag oprettelsen** til at kontrollere den samme fil. Ved genindlæsning huskes oprettelsen i den aktuelle browsersession. Hvis dataoverførslen ikke nåede frem, vælges den oprindelige HTML-fil igen. Indhold, navn og mappe skal svare til den oprindelige oprettelse.

## Implementation and verification

- `src/Create.js` is bundled into the existing `App.js` release file; the nine-file release allowlist and old rollback formats remain unchanged.
- The backend checks the selected folder's actual `canAddChildren` capability.
- A Drive `files.generateIds` ID is stored in per-user Script Properties before any content is submitted. Retries use the same ID. Drive's documented `409 Conflict` behavior prevents duplicate files, including after an uncertain network response.
- A new file needs a confirmed SHA-256, folder, MIME type and app-owned creation marker before the UI opens it. Metadata checksum omissions fall back to actual content bytes.
- Repeated requests never PATCH an existing file. Once creation has been confirmed, later user edits are preserved when reopening its receipt.
- Browser tests cover disk selection, folder requirement, double clicks, reload recovery and invalid/oversized/non-UTF-8 input. Server tests cover per-user records, folder denial, failed transfer, lost ACK, 409 recovery, checksum mismatch and changed retry arguments.
- Live Google/browser verification is recorded separately after deployment. A simulated test is not a physical iPad check.

Sources: [pre-generated Drive IDs and safe retries](https://developers.google.com/workspace/drive/api/guides/create-file#generate-ids), [selected parent folder](https://developers.google.com/workspace/drive/api/guides/folder), [folder selection](https://developers.google.com/workspace/drive/picker/reference/picker.docsview.setselectfolderenabled).
