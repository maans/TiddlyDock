# Første hastighedsforbedring: færre fulde Drive-overførsler

## Ændringen

`src/DriveStore.js` implementerer den nye gemmevej. SHA-256 kommer fra Drive-metadata, når Google leverer feltet. Uploadens svar anmoder også om SHA-256, så Google kan bekræfte indholdet uden en ekstra fuld download.

| Situation | Kald | Fuld læsning af wiki |
| --- | --- | --- |
| Reference, normal save | GET indhold → PATCH → GET indhold | To gange |
| Ny normal save med SHA-256 | GET metadata → PATCH med checksum i svar | Ingen |
| Uploadsvaret mangler checksum | GET metadata → PATCH → GET metadata | Ingen, hvis metadata har checksum |
| Drive mangler checksum overalt | GET metadata → GET indhold → PATCH → GET metadata → GET indhold | To gange |

Den sidste vej er fallback og bruger flere små kald end referencen. I [den isolerede Google-test](GOOGLE_TEST_RESULT.md) leverede Drive SHA-256 for den syntetiske testfil, og den optimerede vej bestod. Andre filer er endnu ikke liveverificeret. Der kopieres ingen 32-bit hash eller fejlhåndtering, som tillader skrivning efter en mislykket forkontrol, fra Tiddly Drive 2.

## Bevarede garantier og grænser

- Alle checksums er SHA-256. Manglende metadata-checksum medfører indholdskontrol.
- Serveren kræver `canEdit` og `canModifyContent` fra den aktuelle brugers Drive-metadata og kontrollerer fil-ID, HTML-type og papirkurv før skrivning.
- Konflikter og fejl i kontrollen stopper uploaden. Identiske retries kan bekræftes uden endnu en skrivning.
- Succes kræver Googles checksum af det gemte indhold; et HTTP-svar alene er utilstrækkeligt.
- Scriptlåsen og 9,5 MB-grænsen er bevaret. Eksterne skrivninger mellem forkontrol og PATCH er fortsat et kendt kapløb. Der er ikke indført en verificeret atomisk versionsbetingelse.
- Åbningens transport, browserens autogemningskontrakt, ventetid og lokale Gem-saver er bevaret. Direkte browser–Drive-overførsel er ikke del af denne ændring.

## Integration med den eksisterende wiki

`migration/` bevarer de eksisterende RPC-navne og åbningstokenet, som den nuværende browsercontroller forventer. De gamle navne er kun en kompatibilitetsgrænse; den nye lagringskerne er uafhængig af bestemte wikier.

Et fast fil-ID er ikke længere indbygget. Testprojektet skal have den private Script Property `TIDDLYDOCK_FILE_ID` sat til **en særskilt testkopi**. Adapteren afviser manglende konfiguration og lader ikke gamle klientkald skifte destination. Dette er fortsat den eksisterende apps model med én konfigureret wiki, ikke den færdige universelle filvælger.

Nye Picker-properties er `TIDDLYDOCK_GCP_PROJECT_NUMBER` og `TIDDLYDOCK_PICKER_API_KEY`. De tidligere property-navne accepteres i adapteren, så en migrering ikke nulstiller den eksisterende konfiguration. Ingen scopes er udvidet.

## Reproducerbar validering

```sh
npm test
npm run build:test
npm run measure:transfer
```

Deterministisk test med en syntetisk wiki på 1.000.000 bytes:

| Måling | Reference | Ny gemmevej |
| --- | ---: | ---: |
| Drive-kald | 3 | 2 |
| Fuldt indhold flyttet mellem Apps Script og Drive | 3.000.000 bytes | 1.000.000 bytes |
| Metadata i svar | 258 bytes | 516 bytes |

Det er **66,7 % mindre fuldt indhold** på den optimerede vej. Tallene er optalt i en simuleret Drive-tjeneste og dokumenterer ikke sekunder sparet på Google. Browser–Apps Script-overførslen indgår ikke i disse tal.

`metrics` i save-svaret angiver antal kald, fulde læsninger, uploadede bytes og serverens tid til forberedelse, låseventetid, forkontrol, upload, bekræftelse og hele kaldet. De indeholder ikke token, fil-ID eller e-mail. De måler ikke browserens serialization eller transport til/fra Apps Script.

## Afprøvning før frigivelse

`npm run build:test` samler seks validerede filer i `build/test`. Den kopierer ingen legitimationsoplysninger og udfører ingen push. Rodens `.claspignore` udelukker fortsat alt, så referencen ikke pushes ved en fejl.

Brug et særskilt Apps Script-testprojekt, der kører som den besøgende bruger, med testkopien og Picker-properties. Bekræft derefter:

1. Åbning og lokal HTML-download med aktuelle ændringer.
2. Drive-save og genåbning, herunder modtagne SHA-256-felter og `metrics`.
3. To faner med forskellig åbningsversion, en konto med læseadgang og afbrudt forbindelse.
4. Sammenlign faktisk load/save med samme wiki i Tiddly Drive 2 på desktop og iPad.

Ingen eksisterende Apps Script-filer eller live-deployments er ændret af denne udvikling. Det isolerede serverforsøg og en faktisk Chrome/macOS-test med en rigtig TiddlyWiki på cirka 2,57 MB er gennemført; se [Google-resultatet](GOOGLE_TEST_RESULT.md) og [browserresultatet](BROWSER_TEST_RESULT.md). Fuld musik-wiki, større filer, fysisk iPad, anden konto med læseadgang og sammenligningen med Tiddly Drive 2 skal fortsat verificeres før livefrigivelse.

## Google-dokumentation

- [Filmetadata: SHA-256 og brugerens capabilities](https://developers.google.com/workspace/drive/api/reference/rest/v3/files)
- [files.update returnerer en File-resource](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/update)
- [Begrænsede fields i svar](https://developers.google.com/workspace/drive/api/guides/fields-parameter)
