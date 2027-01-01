# Privatliv · vurdering og forslag til tillæg

**Anbefaling til Måns.** Opdatér [privatlivssiden](https://xn--mns-ula.dk/tiddlydock/privacy.html) og [den engelske udgave](https://xn--mns-ula.dk/tiddlydock/en/privacy.html). Siderne beskriver HTML, seneste filer og kvitteringer for oprettelser. Mediedelen behandler også selve mediefilerne og husker valg pr. bruger og wiki. Den har egne regler for oprydning. Indsæt tillægget efter afsnittet om gemte oplysninger. Behold afsnittene om HTML, kontakt, adgang og sletning. Ret datoen ved offentliggørelse.

## Dansk tekst

### Mediefiler på Google Drev

Når du vælger et billede, en lydfil, en video eller en PDF, bliver filen på Drev. Når du uploader en fil, gemmes den i den valgte mappe. Nye filer kan arve mappens deling. TiddlyDock ændrer aldrig delingen og gør aldrig filer offentlige. Når det er muligt, sammenligner appen adgangen til wikien og dine filer for at advare dig, hvis andre mangler adgang.

Filer kan overføres direkte mellem din browser og Drev eller via TiddlyDocks tjeneste i Google Apps Script. Wikien gemmer en henvisning med titel, adresse, filtype, fil-id, størrelse og en kontrolsum, som bruges til at genkende filens indhold. Disse oplysninger følger med, når du deler eller henter wikien. Adgang til wikien giver ikke i sig selv adgang til filerne.

TiddlyDock husker din valgte uploadmappe for hver wiki i dine brugerindstillinger hos Google Apps Script. Her gemmer appen også filtypen og en beregnet kode for dit valg af en bestemt filversion i en bestemt wiki. Det gør, at du normalt kun skal vælge filen én gang. Der er ingen fast frist for automatisk sletning af disse valg.

Under upload gemmer appen oplysninger om filen og overførslen, så den kan fortsætte efter en afbrydelse og kontrollere resultatet. Uploadoplysningerne udløber efter 24 timer. Når overførslen er bekræftet, fjernes uploadadressen, og de resterende oplysninger om overførslen udløber efter ti minutter. Udløbne oplysninger ryddes op, næste gang du starter en upload.

Du kan slette mediefiler på Drev, hvis du har rettighederne til det. Fjerner du en henvisning fra wikien, bliver filen liggende på Drev. Kontakt Måns, hvis du vil have slettet appens gemte valg.

## English copy

### Media files on Google Drive

When you select an image, audio file, video or PDF, it stays on Drive. When you upload a file, it goes into the selected folder. New files can inherit the folder’s sharing settings. TiddlyDock never changes sharing settings or makes files public. Where possible, the app compares access to the wiki and your files so it can warn you if someone lacks access.

Files can travel directly between your browser and Drive or through TiddlyDock’s service on Google Apps Script. The wiki stores a reference with a title, address, file type, file ID, size and a checksum used to recognise the file’s contents. These details travel with the wiki when you share or download it. Access to the wiki alone doesn’t grant access to the files.

TiddlyDock remembers the upload folder you select for each wiki in your Google Apps Script user settings. It also stores the file type and a code calculated from your account, wiki and the specific file version you selected. This is why you usually only need to select a file once. These choices have no automatic expiry date.

During an upload, the app saves file and transfer details so it can resume an interrupted transfer and check the result. Upload records expire after 24 hours. Once the transfer is confirmed, the upload address is removed and the remaining transfer details expire after ten minutes. Expired records are cleared the next time you start an upload.

You can delete media files on Drive if you have permission. Removing a reference from the wiki leaves the file on Drive. Contact Måns to request deletion of the choices the app has stored for you.

## Grundlag for gennemgangen · kun til redaktionen

| Kilde på main | Hvad koden viser |
| --- | --- |
| [MediaUpload.js](../../src/media/server/MediaUpload.js) | Sidst valgte mappe-id pr. wiki i brugerens indstillinger. Et tidsbegrænset bevis for mappevalg er adskilt fra selve indstillingen. |
| [RangeRead.js](../../src/media/server/RangeRead.js) | Registrering efter upload eller valg. En nøgle beregnes ud fra wiki, bruger og filreference. Værdien er Drevs filtype. Delingskontrollen sammenligner rettigheds-id’er, hvor de kan læses, og returnerer placeringer i listen. Den gemmer ingen liste over deltagere. |
| [ResumableHost.js](../../src/media/server/ResumableHost.js) | Brugerens uploadpost indeholder handlings-id, wiki-, mappe- og fil-id, beregnet brugerkode, navn, type, størrelse, kontrolsum, oprindelse, udløb og en midlertidig uploadadresse. Se dockResumeStart, dockResumeConfirm og dockResumeSweep_. Udløb alene sletter ikke posten. |
| [media-reference.js](../../src/media/wiki/media-reference.js) | Tomt tekstfelt og en relativ adresse eller en Drev-adresse samt felter for identifikation og kontrol. Ingen loginoplysninger i mediehenvisningen. |
| [DirectDrive.js](../../src/media/page/DirectDrive.js) og [ResumableRpc.js](../../src/media/page/ResumableRpc.js) | Direkte overførsel og alternativ overførsel i dele via tjenesten. |

Inden offentliggørelse bør Måns kontrollere, at en anmodning om sletning også omfatter de tre typer medieoplysninger i brugerindstillingerne. Gennemgangen gælder appens kode og beskriver ikke Googles interne opbevaring.
