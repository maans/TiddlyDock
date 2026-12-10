# TiddlyDock – plan helt frem til færdig udgivelse

Opdateret 10. december 2026. Denne plan gennemfører de eksisterende krav i `REQUIREMENTS.md`; den ændrer ikke deres betydning. Målet er en almindeligt brugbar TiddlyDock med én fast indgang, understøttede wikier, lokal HTML-download, separat Drive-autogemning, Forge-oprettelse og versionsstyret udgivelse fra GitHub.

## Udgangspunkt og mangler

| Område | Verificeret status |
| --- | --- |
| Kilde og reference | Reference importeret, private målfil-ID'er maskeret; uændrede originaler bevaret separat |
| Lagringskerne | SHA-256 via Drive-metadata og uploadkvittering; fuld indholdskontrol som fallback |
| Lokale tests | 86 beståede regressionstests; nye ændringer kontrolleres også i GitHub CI |
| Rigtig Google-test | 1 MB: median 5,970 → 2,386 sekunder for servergemning; fem målinger af hver vej |
| Rigtig browsertest | Chrome/macOS, TW 5.4.1, ca. 2,57 MB: åbning, redigering, autogemning, lokal Gem, genåbning og forældet fane bestod |
| Brugerens oplevede tider | Ca. 12 sekunders åbning og 14–15 sekunders gemning på testwikien; platform og målingens startpunkt er ikke fastslået |
| Universel app | App-leveret controller og fil-/brugerbundne sessioner; rigtig Picker har åbnet to forskellige wikier |
| GitHub → Google | Verificeret Actions-udgivelse og rollback til samme testadresse; produktion endnu ikke frigivet |
| Fuld musik-wiki og iPad | Mangler praktisk afprøvning; musik-wikien er ca. 7,03 MB |
| Drift og Forge | Eksisterende produktionsudgivelse er endnu ikke opdateret; Forge-integrationen mangler |

Resultater: [server](GOOGLE_TEST_RESULT.md), [browser](BROWSER_TEST_RESULT.md), [ydelsesændring](PERFORMANCE_CHANGE.md).

## Arbejdspakker i gennemførelsesrækkefølge

| Nr. | Leverance | Færdig når |
| --- | --- | --- |
| 1 | Fast kilde, bygning og GitHub → testprojekt | En valgt GitHub-commit testes, bygges og sendes til det isolerede Apps Script-projekt fra GitHub Actions uden filkopiering eller lokal terminal |
| 2 | Universel TiddlyDock | Google Picker, direkte `fileId`-link og »Åbn en anden wiki« fungerer med flere forskellige wikier; hver fane gemmer til sin egen åbnede fil |
| 3 | Generel autosave-controller | Appen leverer controlleren i browsersessionen, så en almindelig wiki ikke skal have en særlig startup-tiddler på forhånd; eksisterende og nye controllere starter ikke dobbelt |
| 4 | Samlet hastighed | Kortere autosave-ventetid og målinger med både 2,57 og 7,03 MB; samme fil/enhed/konto sammenlignes med Tiddly Drive 2, og det aftalte mål om mindst tilsvarende load/save-hastighed er dokumenteret |
| 5 | Rettigheder, samtidighed og enheder | Privat konto, skolekonto, delt fil, læser, skriver, flere faner, afbrudt forbindelse, desktop og fysisk iPad/Safari er afprøvet med bevaret indhold |
| 6 | Google-indgang og distribution | Stabil webadresse, kontovalg, Picker og mobiladgang virker; nødvendige Cloud-, OAuth- og Drive-»Åbn med«-indstillinger er konfigureret og eventuel godkendelse afklaret |
| 7 | Første stabil kerneudgivelse fra GitHub | Den godkendte commit er frigivet til den eksisterende produktionsadresse; versionsdiagnose, brugerforløb og tilbageførsel er kontrolleret |
| 8 | Forge → ny wiki på Drive | Hver edition har »Gem til Drev« med mappevalg; den samlede HTML oprettes som en ny fil og åbnes i TiddlyDock uden at ændre demo/download |
| 9 | Samlet 1.0-frigivelse og overdragelse | En bruger kan gå fra Forge til Drive, redigere, autogemme, downloade og genåbne på begge enhedstyper; release, dokumentation og tilbagerulning er på plads |

Cloud-/OAuth-arbejdet i pakke 6 kan køre samtidig med 2–5. Forge-koden kan forberedes, men dens faktiske end-to-end-test kræver den testede kerneudgivelse. En ny test, alene, er ikke en færdig app.

## 1. GitHub som den faste udgivelsesvej

### Kilde og bygning

- Saml den aktive appkode i en entydig produktionskilde. Bevar reference, fixtures, benchmarks og Google-testfunktioner særskilt.
- Gør bygningen reproducerbar, lås Node/clasp-afhængigheder og opret lockfile. Byg kun de godkendte produktionsfiler.
- Indbyg commit-SHA og versionsmærke i den læsefri diagnose. Fjern prøvebetegnelser fra den normale brugerflade ved frigivelse.
- Gem en filmanifest med checksums for den byggede app, så samme kode kan følges gennem test og produktion.
- Lad nuværende blokering i rodens `.claspignore` stå, indtil pipeline og fil-allowliste er testet. Push fra den afgrænsede byggemappe; arkiv, testkode, legitimationsoplysninger og den syntetiske testopretter må aldrig følge med.

### Engangsopsætning

| Placering | Indhold |
| --- | --- |
| GitHub environment `test` | Konfiguration for det isolerede Apps Script-projekt og dets testimplementering |
| GitHub environment `production` | Konfiguration for det eksisterende produktionsprojekt og det eksisterende deployment-ID |
| Beskyttede environment-secrets | Clasp-OAuth-legitimationsoplysninger og miljøernes private projektkonfiguration |
| Google Script Properties | Miljøets Picker-/Cloud-konfiguration og øvrige driftsværdier; ingen kodekopier eller tokens i repoet |
| Google Cloud / Apps Script | Apps Script API, ejerskab og den nødvendige adgang for den konto, der faktisk udgiver |

Brug Googles understøttede clasp-OAuth-model til CI. Kontroller de faktiske rettigheder; antag ikke, at en servicekonto uden videre kan eje og udgive webappen. Den første Google-godkendelse og overførsel af deploy-legitimationsoplysninger til GitHub kræver en konkret engangshandling fra ejeren. De skal ikke sendes i chat, kode, logs eller almindelige workflow-artifacts.

### Workflows

| Workflow | Udløses af | Resultat |
| --- | --- | --- |
| `check` | PR / push | Tests, parsing, bygning, kontrolliste over filer, ingen Google-legitimationsoplysninger til PR-kode |
| `deploy-test` | Manuel »Run workflow« med valgt commit | Tester og bygger committen, uploader til testprojektet, opretter Apps Script-version og opdaterer den eksisterende testudgivelse |
| `release` | Manuel »Run workflow« for godkendt commit fra hovedgrenen | Kontrollerer testkvittering, uploader samme bygning til produktionsprojektet og opdaterer det eksisterende deployment |
| `rollback` | Manuel valg af en kendt tidligere release | Peger den samme produktionsadresse tilbage på den registrerede tidligere Apps Script-version og kontrollerer diagnosen |

Serialisér alle operationer mod samme Apps Script-projekt, også på tværs af release/rollback. Afbryd ikke et igangværende push for at starte et nyere. Log sammenhængen GitHub-commit → build-checksums → miljø → Apps Script-version → deployment. Test- og produktionsprojekterne har forskellige versionsnumre; de må ikke forveksles.

### Hvad »Implementer« skal gøre

1. Hent præcis den valgte commit fra GitHub.
2. Kør tests og byg appen; kontrollér det forventede målprojekt og filerne, før Google ændres.
3. Dan midlertidig clasp-konfiguration fra miljøets beskyttede værdier, og kør `clasp push` fra byggemappen.
4. Opret en ny Apps Script-version og opdater det eksisterende deployment til netop dette versionsnummer. `push` alene ændrer projektkoden, ikke en versionsbundet offentlig udgivelse.
5. Kontrollér det faktiske `/exec`-svar og versionsmærket. Udgivelsen må først registreres som vellykket derefter.

Den eksisterende adresse bevares ved at opdatere dens deployment-ID. Et nyt link for hver udgivelse er ikke den planlagte drift. Indtil automatisk opdatering af deployment er bevist, kan et manuelt versionsskift i Google være en dokumenteret overgang; det er ikke det færdige slutmål.

### Tilbagerulning

Gem tidligere fungerende GitHub-commit og Apps Script-versionsnummer før hver frigivelse. Afprøv tilbageførsel på testprojektet. Ved en fejl sættes den eksisterende produktionsudgivelse tilbage til den kendte version, og diagnosen verificeres. Bring derefter projektets udviklingskode tilbage i overensstemmelse med GitHub, så et senere push ikke genindfører fejlen. Tilbagerulning af appkode må ikke gendanne eller overskrive brugerens wiki-data.

## 2–3. Den universelle app

- Ét almindeligt app-link åbner filvælgeren. `?fileId=...` og Drive-»Åbn med« åbner den angivne fil, når Google-adgangen er i orden.
- »Åbn en anden wiki« er synlig og virker uden at gå til Apps Script-editoren.
- Bind destination og åbningsversion til den enkelte fane/åbningskontekst. Undgå en fælles »aktiv fil« i globale Script/User Properties, som to faner kan ændre under hinanden.
- Kontrollér rettigheder server-side ved alle læsninger og skrivninger. Et direkte link er ikke en adgangsbevilling.
- Portér den nu verificerede controller til et generelt navn og en app-leveret browserintegration. Test både wikier med den gamle startup og almindelige, rene wikier. Den gamle bridge må ikke starte samtidig med den nye.
- TiddlyWikis egen Gem forbliver lokal HTML-download, også ved konflikt og manglende Drive-adgang. Drive-autogemning er separat. Visningsnavn holdes i sessionen efter det aftalte brugerforløb.

## 4. Hastighed med den rigtige datamængde

Brugerens oplevede 12 sekunders åbning og 14–15 sekunders gemning er udgangspunkt for den samlede oplevelse. Servermålingen på 1 MB må ikke erstatte den.

1. Tilføj separate målinger for login, Drive-læsning, Apps Script-transport, udpakning, wiki-opstart, ventetid før save, serialization, kompression, upload og kvittering.
2. Sænk den nuværende 8-sekunders inaktivitetsventetid; afprøv 0,8–1 sekund som første kandidat. Saml hurtige ændringer og behold én igangværende gemning ad gangen. Nye ændringer under upload skal følge efter med korrekt åbningsversion og status.
3. Importér den fulde musik-wiki til en separat testfil, og kontrollér noder/plugins, data og lokale downloads. Test også en anden almindelig wiki/edition.
4. Sammenlign samme wiki i TiddlyDock og Tiddly Drive 2, mindst fem forsøg pr. vej med første/varm åbning og enheder holdt adskilt.
5. Hvis Apps Script stadig er flaskehalsen for store filer, gennemfør en afgrænset sammenligning med direkte browser–Drive-overførsel. Vælg ud fra målingerne og færdiggør én transportvej med samme rettigheds- og konfliktkrav.
6. Fastlæg og test den reelle størrelsesgrænse. Den nuværende grænse på 9,5 MB skal enten begrundes og forklares i appen eller udvides efter verificerede transportgrænser.

Færdigkriteriet er det aftalte relative mål mod Tiddly Drive 2 på samme fil og forhold, sammen med dokumenteret samlet oplevelse. Der loves ikke et bestemt sekundtal uden måling.

## 5. Rettigheder og samtidighed

Afprøv opret/åbn/redigér/download/autogem/genåbn med privat konto, skolekonto, delt fil, læser og skriver. En læser skal afvises af serveren, også hvis klienten forsøger at kalde gemmefunktionen direkte. Test to forskellige filer i to faner samt to åbninger af samme fil, netudfald og retry efter mistet kvittering.

Afklar og integrationstest en faktisk understøttet betinget skrivning mod Google Drive, så en ændring efter forkontrollen kan afvises. Den nuværende SHA-test og scriptlås giver ikke en dokumenteret atomisk garanti mod eksterne skrivninger. Bevis den valgte models grænser med en fremtvunget ændring mellem kontrol og upload; lad ikke dette punkt forsvinde i en generel »tests bestået«-status.

Test samme brugerforløb på fysisk iPad/Safari, herunder lokal Gem og genåbning, og kontroller desktop igen efter de sidste ændringer. En smal Chrome-viewport tæller ikke som en fysisk iPad-test.

## 6. Google, kontovalg og mobilindgang

Bekræft det eksisterende standard-Cloud-projekt, appnavn, nødvendige API'er, Picker-konfiguration, OAuth-klient og samtykkeskærm. Behold `drive.file`, hvor det dækker funktionen; tilføj kun nødvendige scopes. Drive-»Åbn med« kræver sin særskilte UI-integration og `drive.install`.

Saml appbeskrivelse, support- og privatlivsside, ikon, domæne-/URL-ejerskab og scope-begrundelser. Afklar konkret, om OAuth-verificering og Marketplace-publicering er nødvendige for den ønskede distribution. En fungerende webapp, en Drive UI-integration og en Marketplace-listning er forskellige leverancer. Den eksisterende udviklerkonto kan kun genbruges efter kontrol af ejerskab og konfiguration; kontonavnet alene afgør det ikke.

På mobil/iPad skal et normalt app-link og en enkel genvej til hver wiki fungere. Vælg genvejens format efter faktisk test på iPad; bind ikke den færdige løsning til en uprøvet Google Docs-genvej. En eventuel ekstern Google-godkendelse er en reel afhængighed og skal følges til afgørelse, ikke markeres som gennemført ved indsendelse.

## 8. Forge-integration

- Tilføj »Gem til Drev« ved siden af »Åbn demo« og »Tilpas og hent« for hver edition.
- Brug den samme samlede HTML fra Forge-builderen, og lad brugeren vælge Drive-mappe.
- Opret en ny fil og åbn den i TiddlyDock med bekræftet adgang. Håndtér afbrudt login, manglende mappeadgang, fejlet upload og gentaget klik uden utilsigtede dubletter eller overskrivninger.
- Verificér at demo og lokal download fortsat har deres tidligere betydning.

## Den afsluttende prøve

En almindelig bruger starter på Forge, vælger edition og mappe, opretter en wiki, åbner den i TiddlyDock, redigerer, får en ægte Drive-kvittering, henter en selvstændig HTML-kopi og genåbner den gemte wiki. Forløbet gentages på iPad og med de relevante Google-konti. En samtidig gammel fane kan ikke lydløst overskrive nyere arbejde.

Samtidig skal en efterfølgende kodeændring kunne gå fra GitHub gennem test til den samme produktionsadresse og kunne rulles tilbage fra GitHub. Først når disse bruger- og udgivelsesforløb er dokumenteret, er arbejdet helt i mål.

## Kilder for udgivelsesvejen

- [Google: clasp og GitHub Actions](https://developers.google.com/apps-script/guides/clasp)
- [Google: versioner og deployments med bevaret adresse](https://developers.google.com/apps-script/concepts/deployments)
- [Google: Drive UI-integration og drive.install](https://developers.google.com/workspace/drive/api/guides/enable-sdk)

## Implementeringsstatus 10. december 2026

- **Pakke 1 bestået:** GitHub → Apps Script-udgivelse, genhentning/kontrol, samme webadresse og virkelig rollback version 6 → 4. [Resultat](PIPELINE_TEST_RESULT.md).
- **Pakke 2 i gang:** generelt fileId/link-input, URL-genåbning og bruger-/filbundet session er implementeret. Allerede godkendt fil er åbnet i browseren. Picker/Drive er nu aktiveret i det nye Cloud-projekt med ejerens godkendelse. Nøglen er gemt, runtime-login fornyet, og rigtig Picker har åbnet testwikien samt en anden almindelig wiki. To forskellige wikier har nu hver gemt en ændring i egne faner; genåbning og indholdsadskillelse er efterprøvet. Flere konti mangler endnu live test.
- **Pakke 3 bestået i Chrome/macOS:** appen leverer controlleren. Testwikiens gamle startup-modul er fjernet; genåbning, nye gemninger, konflikt og selvstændig lokal HTML er verificeret. [Resultat](UNIVERSAL_TEST_RESULT.md).
- **Pakke 4 i gang:** idle-ventetiden er ændret fra 8 til 1 sekund. Efter fjernelse af Byte[]-konverteringer er to gemninger af 2,55 MB målt til 8,8–8,9 sekunder; 7,03 MB-testkopien gemte på 16,8 sekunder. Version 14 måler loaderkald → klar til 3,4 sekunder (2,55 MB) og 7,1 sekunder (7,03 MB), eksklusive Google-startside/login; en ny gemning tog 7,4 sekunder. Sammenligningen med TiddlyDrive og ydelsesmålet er endnu ikke dokumenteret.
- **Pakke 5 delvist bestået:** privat ejer, skole-skriver og skole-læser er testet i Chrome/macOS. Fysisk iPad/Safari, reelt netudfald og ekstern atomisk skrivning mangler.
- **Pakke 6–9 åbne:** Google-distribution, produktion, Forge og samlet 1.0 mangler.

86 automatiserede tests består lokalt. Version 10 er browsertestet med virkelig Picker og detaljeret gemmemåling. Version 11 har verificerede hurtigere gemninger og en vellykket gemning af en separat 7 MB-musikkopi. Version 14 fjerner fulde byte-konverteringer ved åbning og måler load/RPC/boot separat. Ejeren har godkendt Google-login til testwebappen. Privat ejer, skolekonto som skriver på musik-testkopien og skolekonto som læser på den lille fixture er afprøvet. Læserens lokale HTML-kopi og uændret Drev-checksum er verificeret. OAuth forbliver i testtilstand; version 17 er udgivet. Eksisterende produktion er uændret.


### Supplerende krav: disk, almindelig HTML og tydelig genstart

Implementeret og live-testet i version 19: **Vælg HTML-fil fra disk**, filtype-genkendelse, almindelig HTML-visning, valgfri ny kopi i en valgt Drev-mappe, samt **Vælg en anden fil** og **Start forfra**. En lokal wiki kopieres til Drev og åbnes med autogemning; anden HTML vises uden wiki-controller. Filerne bevares ved genstart, og forsinkede svar ignoreres. Google Picker viser HTML-filer, da MIME-type alene ikke skelner wikier fra anden HTML.

108 automatiserede tests består. [Diskimportens konkrete browserresultater](LOCAL_IMPORT.md). Dette afslutter denne del; Forge-integrationen, den fysiske iPad-prøve, distribution og produktionsfrigivelse er fortsat åbne som beskrevet ovenfor.
