# Åbn HTML eller TiddlyWiki fra disk

1. Åbn TiddlyDock, og vælg **Vælg HTML-fil fra disk**.
2. Vælg en HTML-fil fra din computer eller iPads Arkiver.
   En TiddlyWiki åbner importen med automatisk gemning. Almindelig HTML vises straks uden upload; vælg eventuelt **Opret kopi på Drev**.
3. Vælg filnavn og **Vælg mappe på Drev**.
4. Tryk **Opret fil på Drev**. Den nye fil åbnes, når Google har bekræftet indholdet.

Den lokale original bliver ikke ændret. TiddlyDock opretter en ny HTML-fil i den valgte mappe. Filer i delte mapper får mappens deling. Den almindelige TiddlyWiki Gem-knap henter fortsat en lokal HTML-kopi; efterfølgende autogemning opdaterer den nye Drev-fil.

En fil skal være gyldig UTF-8 og højst 9,5 MB. Filen skal indeholde en HTML-dokumentmarkør. Almindelig HTML behøver hverken wiki-store eller minimumsstørrelse. Kun en genkendt TiddlyWiki får autogemning og konfliktkontrol. HTML vises i en separat iframe med `sandbox="allow-scripts"`, uden samme origin eller Apps Script RPC. Google Picker viser HTML-filer, da MIME-type alene ikke kan skelne mellem wikier og anden HTML; typen bestemmes efter indlæsning. Mappevalg bruger den eksisterende Google Picker-opsætning og `drive.file`; der er ingen nye OAuth-scopes.

## Genoptagelse

Hvis oprettelsens kvittering går tabt, bruges **Genoptag oprettelsen** til at kontrollere den samme fil. Ved genindlæsning huskes oprettelsen i den aktuelle browsersession. Hvis dataoverførslen ikke nåede frem, vælges den oprindelige HTML-fil igen. Indhold, navn og mappe skal svare til den oprindelige oprettelse.

**Start forfra** vender tilbage til filvalg, også mens en import afventer svar. Et forsinket svar kan ikke åbne den fravalgte fil. En allerede oprettet fil på Drev bevares. **Vælg en anden fil** findes også under åbning, ved fejl og i HTML-visningen.

## Live-verifikation 10. december 2026

Google-testversion 19 (`25255b124d93ec3eb1aa82471ec3c6b4a3a1446f`), udgivet fra [GitHub Actions](https://github.com/maans/TiddlyDock/actions/runs/48593548213). 108 automatiserede tests består.

| Forløb i Chrome/macOS, privat konto | Resultat |
| --- | --- |
| Vælg lokal TiddlyWiki, navn og rigtig Picker-mappe | Ny privat Drev-fil, 2.553.143 bytes; åbner automatisk med controller |
| Redigér importeret wiki, autogem og genindlæs | Drev-kvittering og den nye tekst bekræftet efter genåbning |
| Lokal original | Uændret SHA-256 og størrelse efter import og redigering af kopien |
| Almindelig HTML fra disk | Vises uden upload; danske tegn, emoji, JavaScript og klik virker |
| Isoleret HTML | `google.script` er utilgængelig; adgang til forældresidens dokument afvist |
| Kopiér almindelig HTML til valgt mappe, genindlæs | Ny privat fil, 568 bytes; genkendes fortsat som HTML uden autogemning |
| Hent HTML-fil | Lokal download har præcis samme størrelse og SHA-256 som kilden og Drev-filen |
| Vælg en anden fil | Vender tilbage til filvalg og fjerner det tidligere fil-ID fra adressen |

Den første HTML-visning via `srcdoc` var tom i den rigtige Google-side. Version 19 bruger en Blob-URL i den samme isolerede ramme; både visning og interaktion er efterprøvet. HTML-filen bliver ikke omskrevet.

Genstart under igangværende RPC, forsinkede svar, fejl, genoptagelse og filtype-genkendelse er dækket af automatiserede klienttests. De er ikke alle fremtvunget i Google-browseren. Fysisk iPad/Safari er endnu ikke verificeret. Selvstændig HTML understøttes; lokale sidefiler ved siden af HTML-filen medfølger ikke, og den isolerede visning giver ikke siden adgang til den omgivende apps lager eller API.

## Implementation and verification

- `src/Create.js` is bundled into the existing `App.js` release file; the nine-file release allowlist and old rollback formats remain unchanged.
- The backend checks the selected folder's actual `canAddChildren` capability.
- A Drive `files.generateIds` ID is stored in per-user Script Properties before any content is submitted. Retries use the same ID. Drive's documented `409 Conflict` behavior prevents duplicate files, including after an uncertain network response.
- A new file needs a confirmed SHA-256, folder, MIME type and app-owned creation marker before the UI opens it. Metadata checksum omissions fall back to actual content bytes.
- Repeated requests never PATCH an existing file. Once creation has been confirmed, later user edits are preserved when reopening its receipt.
- Browser tests cover disk selection, folder requirement, double clicks, reload recovery and invalid/oversized/non-UTF-8 input. Server tests cover per-user records, folder denial, failed transfer, lost ACK, 409 recovery, checksum mismatch and changed retry arguments.
- Live Google/browser verification is recorded separately after deployment. A simulated test is not a physical iPad check.

Sources: [pre-generated Drive IDs and safe retries](https://developers.google.com/workspace/drive/api/guides/create-file#generate-ids), [selected parent folder](https://developers.google.com/workspace/drive/api/guides/folder), [folder selection](https://developers.google.com/workspace/drive/picker/reference/picker.docsview.setselectfolderenabled).
