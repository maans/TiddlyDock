# TiddlyDock — aftalte krav og arbejdsgrundlag

**Status: Besluttet af projektets ejer.** Dokumentet er styrende for videreudvikling. Ændr ikke brugeradfærd, som er beskrevet her, uden en ny udtrykkelig aftale. Senest bekræftet 10. december 2026.

## 1. To uafhængige måder at gemme på — må IKKE sammenblandes

### A. TiddlyWikis egen **Gem**-knap (bevares fuldstændigt)

- TiddlyWikis **egen Gem-knap** skal virke som den plejer: **download en selvstændig kopi af den aktuelle wiki/HTML fra browseren til brugerens lokale disk**.
- Knapper, semantik og download-adfærd må **ikke** omprogrammeres til at gemme på Google Drev eller kalde TiddlyDocks Drive-saver.
- Den oprindelige TiddlyWiki-download skal også fungere, når wikien åbnes gennem TiddlyDock.
- Dette er et eksplicit krav, ikke en valgfri implementeringsdetalje.

### B. TiddlyDocks **automatiske gemning** til Google Drev (separat funktion)

- Ændringer i en åben, redigerbar wiki skal kunne gemmes **tilbage i den oprindelige fil på Google Drev**, uden at omdefinere TiddlyWikis egen Gem-knap.
- Drive-gemningen skal bruge **det aktuelt valgte fil-ID**, kontrollere faktiske Drive-skriverettigheder server-side og beskytte mod utilsigtet overskrivning ved samtidige ændringer.
- Vis en troværdig gemmestatus. Succes må først annonceres, når Google Drev har bekræftet gemningen.
- Åbning med læseadgang må ikke tillade Drive-overskrivning. UI-begrænsninger er ikke en erstatning for server-side kontrol.

## 2. Universel filhåndtering — ingen specialwiki

- Produktnavn: **TiddlyDock**. Google Apps Script-projektet er omdøbt til TiddlyDock.
- Ingen hardcodede fil-ID'er eller særbehandling af **MusikWiki**, **Olav** eller andre bestemte wikier i den **generelle programkode**.
- Fil vælges med Google Picker og/eller et direkte link med `?fileId=...`. Linket alene garanterer ikke OAuth-adgang: følg Googles faktiske adgangsregler.
- TiddlyDock skal kunne åbne en tilladt HTML-fil, vise en wiki og håndtere rettigheder efter den valgte bruger og fil.
- HTML-filnavn og Drive-fil-ID er forskellige ting; renaming må ikke bryde et fil-ID-baseret link.

## 3. Forge-integration

- I TiddlyWiki Forge skal hver edition have en særskilt **»Gem til Drev«**-funktion ved siden af **»Åbn demo«** og **»Tilpas og hent«**.
- Den nye funktion skal bygge på samme samlede HTML som Forge-demo/assembler og oprette en **ny** fil i en bruger-valgt Drive-mappe via TiddlyDock.
- Forge-demo, lokal download og Drive-gemning er **forskellige funktioner**. Eksisterende demo og download må ikke ændre betydning.
- Overvej en separat åbningsgenvej i samme mappe til mobil/iPad, når tilgang til Google Drive »Åbn med« ikke er mulig. Konkret Google Docs-implementering og OAuth-scopes skal verificeres før udvikling.

## 4. Versionsstyring, sikkerhed og deployment

- **GitHub er fremtidig source of truth**: `maans/TiddlyDock`.
- Importér og arkivér **den sidst fungerende VisTWSite/Apps Script-kildekode** før refaktorering; bevar en uændret referenceversion og mulighed for rollback.
- Den eksisterende Google Apps Script-webapp må **ikke** overskrives eller genimplementeres blindt fra en ufærdig prototype.
- Udvikl/test på egen branch og helst særskilt testdeployment. Review og test før `clasp push` og før ændringer af live-deployments.
- **Ingen** legitimationsoplysninger, OAuth-tokens, API-secrets eller private fil-identifikatorer i det offentlige repository. `.clasp.json` og `.clasprc.json` holdes lokalt. Brug de mindst nødvendige OAuth-scopes.
- Områderne filvalg, indlæsning, redigering, download, automatisk Drive-gemning og Forge-oprettelse skal testes separat.

## 5. Ydelse er et hovedmål

- TiddlyDock skal være **mindst lige så hurtig som TiddlyDrive** ved sammenlignelige filer og forhold — **både load og save**.
- Før optimering: mål ende-til-ende-latens og delmålinger for Google OAuth, hentning fra Drive, Apps Script-kald, HTML-overførsel, browser-rendering, serialization og Drive-skrivning.
- Brug samme testwiki og testforhold for sammenligningen. Store musik-wikier er relevante testdata, **ikke** specialcases i produktkoden.
- Overvej direkte browser↔Drive-overførsel og reduktion af unødige server-rundture; vælg løsning efter målinger.
- Eventuelle reduktioner af dobbeltindlæste biblioteker/HTML-størrelse må først foretages, når kompatibilitet og regressionstests er på plads.

## 6. Mennesker og platforme

- Skal fungere med de relevante Google-konti, delte Drive-filer, læserettigheder og skriveadgang.
- iPhone/iPad er vigtige målplatforme; mobil adgang og visning skal verificeres i praksis.
- Et redaktørnavn i TiddlyWiki må kunne være et bruger-valgt visningsnavn frem for nødvendigvis Google-profilnavnet; undgå at kræve unødvendige profil-OAuth-scopes.

## 7. Udviklingsstatus og næste arbejdsgang

- **Den eksisterende VisTWSite/TiddlyDock Apps Script-udgivelse er referenceversionen.**
- Grenen `feature/universal-drive` er en **ikke-testet prototype**, ikke en bevist funktionel erstatning. Dens isolerede HTML-forhåndsvisning er **ikke** dokumentation for fungerende TiddlyWiki-redigering eller download.
- Først: verificér/importér seneste fungerende kildekode, gennemgå dens faktiske load/save-adfærd og skriv regressionstests for begge gemmefunktioner.
- Dernæst: fjern wiki-specifikke bindinger **med bevaret funktionalitet**; kontrollér navn/fil-ID og adgang ved alle kald.
- Så: ydelsesbaseline, optimering, sammenligning med TiddlyDrive og tværplatformstest.
- Først derefter: testet deployment, og derefter Forge-integrationen.
- **Vigtigt:** Undlad at tilføje en ny »TiddlyWiki Gem → Google Drive«-integration. Brugeren har udtrykkeligt afvist ændringen. TiddlyWikis egen Gem er en lokal HTML-download; TiddlyDocks Drive-autosave er særskilt.

## Acceptkriterier før frigivelse

1. TiddlyWikis egen Gem-knap downloader en komplet, aktuel HTML-kopi lokalt som før.
2. Automatisk Drive-gemning opdaterer **kun** den valgte redigerbare Drive-fil og viser korrekt status.
3. En læser kan ikke få serveren til at overskrive en Drive-fil.
4. Filvalg og direkte links virker uden hardcoded wiki-ID eller wikispecifik logik.
5. Ingen funktioner fra den fungerende referenceversion er utilsigtet gået tabt.
6. Åbning og Drive-gemning er målt mod TiddlyDrive og opfylder det aftalte ydelsesmål.
7. iPad og desktop er testet.
8. Ingen live-implementering er ændret uden vellykket test.
