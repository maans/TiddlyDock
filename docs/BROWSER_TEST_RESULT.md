# Browsertest 10. december 2026

**Bestået på Chrome/macOS:** åbning, redigering, Drive-autogemning, lokal HTML-download, genåbning og konflikt mellem to faner.

## Testgrundlag

Testen brugte et særskilt Apps Script-projekt og en ny, privat Drive-fil. Webappen kører som den besøgende bruger, og testudgivelsen har adgang **kun for ejeren**. Det eksisterende projekt og dets udgivelse blev ikke ændret.

Testwikien er officiel `https://tiddlywiki.com/empty.html` med TiddlyWiki **5.4.1**, en `BrowserTest`-tiddler og den uændrede autosave-startup fra den aktuelle referencewiki. Referencefilens lokale download blev SHA-256-sammenlignet med Drive før udtræk. Controlleren er arkiveret i `tests/fixtures/legacy-autosave.json`; private musikdata og Drive-fil-ID'er indgår ikke i den offentliggjorte testkode.

Den faktiske browserkode var [denne kildeversion](https://github.com/maans/TiddlyDock/blob/b352550bb8b806d6cca73c0fc9a1eed0f9b9663c/tests/google/BrowserBundle.gs) sammen med samme versions `migration/Filvalg.html`. `prepareTiddlyDockBrowserTest` oprettede testfilen på 2.567.293 bytes.

## Observerede resultater

| Kontrol | Resultat |
| --- | --- |
| Loader og fuld wiki-opstart i Apps Scripts iframe | Bestået; den rigtige TiddlyWiki og `BrowserTest` vises |
| Redigering med danske bogstaver, linjeskift og emoji | Bestået |
| Drive-autogemning | Status skiftede fra »Ændringer afventer gemning« til »Gemt på Drev ✓« |
| Genåbning i en ny fane | Den gemte tekst fra fane A blev indlæst fra Drive |
| TiddlyWikis egen Gem-knap | Åbnede browserens lokale gem-dialog og hentede fuld HTML |
| Indhold af normal lokal download | Den aktuelle tekst samt fuld core 5.4.1 er til stede; ingen indsprøjtet åbningsversion er gemt |
| Lokal download sammenlignet med Drive | Samme byteantal og samme SHA-256; byteidentisk |
| Ændring fra en forældet fane B | Synlig gemmekonflikt; ingen overskrivning af fane A |
| Lokal Gem i konfliktsituationen | Hentede fane B's egen HTML med den lokale konflikttekst |
| Drive efter konflikt og lokal redning | Beholdt fane A's indhold og checksum |
| Oprindelig musik-wiki | Checksum uændret efter testen |

Den normale lokale download og den autogemte Drive-fil er begge **2.567.672 bytes**, med SHA-256:

`555f1b8198d366a92a8bcf66e406418c852dd18d8e812fa1f1d3f1ca994173a4`

Den lokalt reddede konfliktudgave er **2.567.643 bytes**, med SHA-256:

`dedfd93c593add43c29cc2af7328dd40b5fdb234b3904d16e135173b695c18ca`

## Afgrænsning

Dette er en faktisk browser- og Google Drive-test af en rigtig TiddlyWiki på cirka 2,57 MB. Den er ikke en test af den fulde musik-wikis noder/plugins, fysisk iPad/Safari, en anden konto med læseadgang, offline-opstart af HTML-downloaden eller Tiddly Drive 2s hastighed. Det kendte kapløb med eksterne skrivninger mellem forkontrol og PATCH er fortsat ikke atomisk løst.

Testen ændrede ikke autosave-ventetiden. Der er ikke udledt en samlet åbningstid fra loaderens estimater. [Servermålingen på 1 MB](GOOGLE_TEST_RESULT.md) gælder fortsat kun serversiden.

## Næste praktiske kontrol

Åbn den private testudgave på en fysisk iPad med ejerens Google-konto og kontrollér redigering, Drive-status, lokal Gem og genåbning. Herefter mangler den fulde musik-wiki og læseadgang fra en anden konto før en produktionsfrigivelse. Den universelle filvælger er stadig senere arbejde; denne adapter bruger én privat konfigureret fil.
