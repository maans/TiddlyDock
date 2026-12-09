> **VIGTIGT — aftalte produktkrav:** Læs [REQUIREMENTS.md](REQUIREMENTS.md) **før** ændringer. TiddlyWikis egen **Gem** downloader altid en lokal HTML-kopi; TiddlyDocks automatiske Drive-gemning er en separat funktion. Ændr ikke denne adfærd uden udtrykkelig aftale.\n\n# TiddlyDock

Universel Google Drive-visning og -gemning til TiddlyWiki og HTML-filer, udviklet som Google Apps Script-webapp.

## Status — udviklingsprototype

**Denne gren er endnu ikke klar til deployment.** `feature/universal-drive` indeholder en generisk Drive API-kerne, filvælger og en sikkerhedsisoleret HTML-forhåndsvisning. Den er hverken browser-testet eller koblet til TiddlyWikis fulde saver. Den fungerende Google Apps Script-udgivelse er **ikke ændret**.

Den oprindelige fungerende kode blev hentet med `clasp pull` 9. december 2026 fra Apps Script-projektet `1FaNa4Z-kOElB2hpHhVk8BDuKpBt80uamA5u4TCSVlxptrp8FjvexF-fR`. En urørt lokal ZIP-backup skal bevares uden for det offentlige repository. Denne gren bygger **ikke** på en fuldstændig import af kildekoden: Olav-/MusikWiki-specifikke dele er ikke kopieret med, da målet er en universel løsning.

## Kode

- `Kode.js` – generisk læsning og skrivning mod Google Drive REST API med fil-ID som funktionsparameter, SHA-256-konflikttjek og kontrol af faktiske Drive-rettigheder.
- `Filvalg.html` – Google Picker og isoleret HTML-forhåndsvisning; ingen save-knap.
- `appsscript.json` – minimal Drive-adgang (`drive.file`), uden profil-tilladelse.
- `.gitignore` – holder lokale clasp-konfigurationsfiler og hemmeligheder uden for Git.

## Konfiguration (testprojekt, ikke live)

Indstil de to Script Properties på **et særskilt testprojekt**, ikke ved at ændre det fungerende script:

- `TIDDLYDOCK_GCP_PROJECT_NUMBER` – nummeret på Google Cloud-projektet bag Picker.
- `TIDDLYDOCK_PICKER_API_KEY` – browsernøgle med relevante API-/origin-begrænsninger.

Brugeren skal selv godkende `drive.file`, og en delt fil skal normalt vælges i Picker, før appen har adgang. Et fil-ID i et link alene garanterer ikke adgang.

## Før frigivelse

1. Test Picker, login, flere Google-konti, en almindelig HTML-fil og en TiddlyWiki.
2. Test visning på Mac, Windows, iPhone og iPad; vær især opmærksom på begrænsninger ved isoleret iframe.
3. Byg en rigtig TiddlyWiki-saver med sikker konfliktbehandling, redaktør/læser-tilstand og bekræftet succes.
4. Test rigtige filrettigheder og konflikter med to samtidige brugere, store filer og langsomt net.
5. Mål end-to-end load/save for samme wiki med TiddlyDrive som reference.
6. Implementér opret fil + mappevalg til »Gem til Drev« fra Forge og efterfølgende åbningsdokumenter.
7. Kontroller OAuth-scopes, Google App Verification og Drive-integrationen »Åbn med« separat.

**Kør ikke `clasp push` fra denne gren mod produktion før disse trin er gennemført.** Originalen på Google er vores rollback.

## Arbejdsgang

GitHub er versionsstyring og fremtidig kilde; Apps Script er deployment-mål. Implementering sker først efter review og browser-tests.
