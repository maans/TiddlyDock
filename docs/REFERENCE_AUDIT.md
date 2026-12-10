# Importeret reference og næste arbejde

## Kildens identitet

De fem lokale Apps Script-filer fra TiddlyDock-eksporten den 9. december er byte-identiske med den tidligere lokale VisTWSite-kilde. Originalerne er bevaret separat. SHA-256 før og efter offentliggørelse findes i `reference/2026-12-09/provenance.json`.

Den offentlige reference har præcis én redigering: det faste private Drive-fil-ID er erstattet af `REDACTED_REFERENCE_FILE_ID`. Derfor er den en **redigeret reference**, ikke en direkte deploybar rollbackpakke. Navne og øvrig wiki-specifik logik bevares her alene for at dokumentere udgangspunktet. De skal fjernes fra den kommende generelle programkode.

Denne sammenligning bekræfter lokale kildekopier. Den bekræfter ikke, at et aktuelt `/exec` kører netop denne version. Testprojekt/deployment skal verificeres før ændringer i Google. `.claspignore` udelukker alle filer for at forhindre et utilsigtet push af arkivet.

## Fund

- **Hastighed:** En normal gemning læser hele filen, skriver den og læser den igen. Se `PERFORMANCE.md`.
- **Afhængighed uden for eksporten:** Serveren leverer `olavAutosaveSave`, og statuspanelet forventer `window.olavAutosaveState`. De fem filer definerer ikke browserens autosave-controller. Controlleren er nu fundet i den aktuelle referencewikis startup-tiddler og bevaret i `tests/fixtures/legacy-autosave.json`. Den uændrede controller er verificeret mod kandidatens RPC-kontrakt i den faktiske [browsertest](BROWSER_TEST_RESULT.md).
- **Lokal Gem:** Eksporten registrerer ikke en ny TiddlyWiki-saver. Den efterfølgende [browsertest](BROWSER_TEST_RESULT.md) har verificeret aktuel HTML-download både under normal brug og efter en gemmekonflikt.
- **Universel åbning:** Fil-ID, indholdsvalidering, filnavn, Picker og UI er bundet til én bestemt wiki. En ændring af filnavnet alene er utilstrækkelig.
- **Adgang:** Drive-kald bruger den aktuelle brugers OAuth-token. Ingen særskilt metadataforespørgsel kontrollerer `canEdit`; Drive afviser en ulovlig PATCH. Tests dokumenterer fejlbehandlingen, ikke adgangsmodellen i live-Google.
- **Konflikter:** SHA og scriptlås beskytter mod kendte ændringer og interne samtidige skrivninger. Kilden dokumenterer selv et kapløb med eksterne ændringer mellem GET og PATCH. En efterfølgende hashkontrol kan opdage en afvigelse, men forhindrer ikke en allerede udført overskrivning.
- **Størrelse:** 9,5 MB-grænsen kan blokere større musik-wikier. Den skal vurderes sammen med aktuelle transportgrænser og målinger.

## Teststatus

`npm test` afprøver parsing, gzip/plain-load, ingen skrivning ved åbning, korrekt save-bekræftelse, antal Drive-kald, identiske retries, SHA-konflikt, afvist skrivning, manglende adgang, ugyldigt indhold/hash, låsetimeout og referenceintegritet.

Testene simulerer Google-tjenester. De erstatter ikke live-OAuth, TiddlyWiki-redigering, lokal HTML-download, iPad-test eller hastighedssammenligning. Der er endnu ikke et målt hastighedsløft.

## Næste konkrete rækkefølge

1. Verificér browserens autosave-controller og begge gemmeveje med den aktuelle wiki.
2. Etablér de faktiske hastighedsmålinger på en særskilt testdeployment.
3. Fjern wiki-bindinger, og giv alle load/save-kald et valideret valgt fil-ID med verificerede brugerrettigheder.
4. Optimér efter delmålingerne og gentag konflikt-, download- og rettighedstest.
5. Sammenlign med TiddlyDrive på desktop og iPad før frigivelse.
