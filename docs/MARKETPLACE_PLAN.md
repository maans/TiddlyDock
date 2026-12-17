# TiddlyDock – arbejdsplan for Google Workspace Marketplace

Dato: 11. december 2026  
Mål: En offentligt tilgængelig Google Drive-app i Google Workspace Marketplace.  
Status: Marketplace-opslaget er offentligt. En opdatering af beskrivelsen er indsendt til ny gennemgang.

Denne plan gælder Marketplace-udgivelsen. Den supplerer [den overordnede færdiggørelsesplan](COMPLETION_PLAN.md). Ældre statusafsnit dér er historiske og må ikke bruges som aktuel teststatus.

## Aktuel status – 18. december 2026

- [Det offentlige Marketplace-opslag](https://workspace.google.com/marketplace/app/tiddlydock/1027909989129) er live. TiddlyDock er installeret fra opslaget på en privat konto, hvor Drev-handlingen **Åbn med → TiddlyDock** er afprøvet. Der er ikke dermed bekræftet installation på skolens administrerede elevkonti.
- [Webappen](https://xn--mns-ula.dk/td/) og linket i wikiens **Åbn**-dokument kan bruges uden Marketplace-installation. Installationen giver genvejen **Åbn med → TiddlyDock** i Drev. Begge veje kræver Google-login og passende filtilladelser; organisationen kan begrænse adgangen.
- En præcisering af dette i opslagets danske og engelske beskrivelse er indsendt til Google. Den eksisterende butiksside er fortsat live under gennemgangen. Se [den offentlige vejledning](https://xn--mns-ula.dk/tiddlydock/support.html#start).

## Historisk status – 11. december 2026

- Marketplace-kladden er udfyldt med dansk og engelsk beskrivelse, gratis pris, Utilities, 32/128-pixel-ikoner, kortbanner, et 1280×800-skærmbillede og informationslinks. Offentlig Drive-app; individuel installation og administratorinstallation er valgt. Kladden er indsendt; konsollen bekræfter »Review submitted« og »The draft is in review and can't be edited«. Google oplyser, at godkendelse medfører automatisk publicering.
- Ejerens private Google-konto anvendes. Google Auth-publikationsstatus er efter ejerens udtrykkelige godkendelse ændret fra Testing til In production. Dette er ikke en Google-godkendelse af appen.
- Brandingkontrollen bestod, og den verificerede branding er publiceret. Domæne og links blev accepteret af Googles kontrol.
- Google Auth klassificerer `script.external_request` som følsomt og kræver scopebegrundelse samt demovideo. Begrundelsen og videolinket er gemt, og OAuth-verificeringen er indsendt. Konsollen bekræfter »Your app's data access is under review«.
- Runtime-manifestet bruger fire scopes (`userinfo.email`, `drive.file`, `drive.install`, `script.external_request`). Marketplace SDK tilføjer og bevarer også standardscopet `userinfo.profile`; de fem SDK-felter er gemt og kontrolleret. En tidligere beskrivelse af, at profile var fjernet, var forkert; Google genindsatte standardfeltet. Butikkens hjemmeside er sat til `https://måns.dk/tiddlydock/`.
- En engelsk Vids-film med avatarintro, optaget URL-import fra `https://tiddlywiki.com/empty.html`, mappevalg, ny wiki, notat, bekræftet autogemning, genåbning og lokal HTML-download er oprettet. Et separat optaget OAuth-forløb viser den samme app og dens præcise tilladelser på engelsk. Videoen er eksporteret til [YouTube](https://youtu.be/6XggfsxlgzU) som skjult og kontrolleret med læsbart notat og engelsk tilladelsesskærm. [Vids-projektet](https://docs.google.com/videos/d/1rTFkxh0VhDPUwq65hes_NXvlBo86jmFhuUAU00jV-zw/edit) kan redigeres på ejerens private konto.
- Ejerens eksisterende TiddlyDock-adgang blev efter udtrykkelig godkendelse tilbagekaldt og genoprettet til optagelsen. Appen åbnede efterfølgende igen med demoens gemte notat.
- Fysisk iPad/Safari privat: ejeren har bekræftet åbning (ca. 3 s), Drive-gemning (ca. 5 s), genåbning med ændringen bevaret samt lokal HTML-download med wikiens aktuelle titel. Downloadnavnet blev rettet i [PR #9](https://github.com/maans/TiddlyDock/pull/9), udgivet som Google-version 30 i [run 48662740489](https://github.com/maans/TiddlyDock/actions/runs/48662740489). Det er brugerens observationer, ikke en ny automatisk benchmark.

- Sprogvalget bevares nu i adressen ved åbning, oprettelse og retur til filvælgeren ([PR #10](https://github.com/maans/TiddlyDock/pull/10)). Google-version 31 blev udgivet og API-kontrolleret i [run 48669610872](https://github.com/maans/TiddlyDock/actions/runs/48669610872). Logget ind som ejeren er engelsk loader og bevaret `lang=en` ved genindlæsning bekræftet. Dansk browsersprog er stadig standard, når intet sprog er valgt; wikien har sit eget sprog.

**Næste trin:** Afvent og følg op på Googles to reviews; gennemfør derefter installation via det offentlige opslag med en ny ekstern bruger og afprøv Drive-»Åbn med«. Marketplace-klienten optræder særskilt fra Apps Script-klienten; dens installationsforløb er endnu ikke afprøvet via et offentliggjort opslag.

## 1. Udgangspunkt (historisk planbaseline)

| Område | Aktuel viden |
| --- | --- |
| Appkode | GitHub er den faste kilde. Senest afprøvede appændring: `bdd6fe7ee23d40d77442ebd3c4ab157469b6f7a2`. |
| Automatiske tests | 138 beståede tests ved seneste appændring. |
| Funktioner afprøvet i Chrome/macOS | Åbning fra Drev-link/fil-ID og Picker; import fra enhed, offentlig HTML-adresse og Forge; mappevalg; oprettelse og åbning af kopier. Tidligere dokumenteret autogemning, lokal download og læseadgang. |
| URL-import | `måns.dk/wiki/musik` er hentet uden protokol og index.html; en 7 MB kopi er gemt og åbnet på skolekontoen. |
| Store wikier | Twister-biblioteket på ca. 26 MB er oprettet og åbnet. 40 MB er den konfigurerede grænse; det er ikke ensbetydende med, at hele grænsen er praktisk afprøvet på alle enheder. |
| Flere Google-konti | Kontoskift skole → privat → skole er afprøvet efter rettelse af domænebundet returadresse. Googles separate multilogin-begrænsning består. |
| Udgivelse | Actions kan udgive en testet commit og kontrollere Google-versionen. De eksisterende genveje bruger en deployment, som pipeline-konfigurationen betegner som test. Den endelige produktionsopsætning skal verificeres. |
| Marketplace / OAuth | Ingen gennemført Marketplace-indsendelse eller offentlig Google-godkendelse er dokumenteret. Den aktuelle OAuth-status skal kontrolleres i konsollen. |
| Manglende praktisk prøve | Fysisk iPad/Safari, helt ny ekstern bruger, installation via Marketplace og rigtig Drive-»Åbn med« efter installation. |

## 2. Beslutninger før konfiguration

| Beslutning | Forslag | Skal afklares |
| --- | --- | --- |
| Ejer | Måns' private Google-konto | Bekræft ejerskab til både Apps Script og standard-Cloud-projekt. Viggo-developer-kontoen vælges kun, hvis den har den ønskede langsigtede ejerstruktur. |
| Appnavn | TiddlyDock | Samme navn i app, OAuth og butik. Kontroller også navnet i Marketplace. |
| Udgivernavn | Måns Mårtensson eller Måns' eget udviklernavn | Måns vælger den offentlige identitet og kontaktoplysninger. |
| Målgruppe | Offentlig Drive-app til private konti og Workspace-brugere | Individuel installation; administratorinstallation, hvis den understøttes og afprøves. |
| Pris | Forslag: gratis første udgave | Bekræft; butik og vilkår skal beskrive samme model. |
| Sprog | Dansk og engelsk | Engelsk som fælles beskrivelse, med dansk lokalisering. |
| EØS-udgiveroplysninger | Udfyldes efter den faktiske aktivitet | Måns fastlægger trader/non-trader-status og eventuelle krævede oplysninger i Google-formularen. |

Offentlig og privat Marketplace-synlighed er forskellige valg. Google beskriver synlighedsvalget som permanent efter lagring. Vi vælger derfor offentlig synlighed til dette mål, ikke en intern skoleudgivelse [1, 2].

## 3. Arbejdspakker i rækkefølge

| Nr. | Arbejde og leverance | Ansvar | Færdig når |
| --- | --- | --- | --- |
| A | Kortlæg ejerskab og test/produktion | Assistenten undersøger; Måns bekræfter ejer | Apps Script-projekt, deployment, Cloud-projekt, OAuth-klient, Picker og GitHub-miljø er entydigt knyttet til hinanden. |
| B | Klargør produktionsudgivelsen og Drive-integration | Assistenten | Den testede app kan udgives til den valgte produktionsadresse; Drive-»Åbn med« og installation virker. |
| C | Klargør OAuth og appidentitet | Assistenten; Måns udfører nødvendige ejerhandlinger | Offentlig brugergruppe, korrekte scopes, domæner og branding er konfigureret; relevant Google-verificering er gennemført. |
| D | Lav offentlige informationssider og butiksmateriale | Assistenten laver udkast; Måns kontrollerer fakta | Hjemmeside, privatliv, vilkår, support, beskrivelser, ikoner og billeder er klar og offentligt tilgængelige. |
| E | Gennemfør den afsluttende brugerprøve | Assistenten på desktop; Måns med fysisk iPad og evt. ekstern testbruger | De nedenstående brugerforløb består på den faktiske produktionsudgave. |
| F | Udfyld Marketplace-kladde og indsend | Assistenten forbereder; Måns gennemgår udgiveroplysninger og nødvendige erklæringer | Komplet kladde er gennemgået, derefter indsendt; kvittering og valgt appversion er registreret. |
| G | Håndter review og kontroller offentlig installation | Assistenten og Måns; Google træffer afgørelsen | Google har godkendt opslaget, og en ny bruger kan installere og bruge den offentlige app. |

B, C og D kan delvist udføres sideløbende efter A. E bruger den endelige konfiguration. Indsendelse er en milepæl; opgaven er først afsluttet efter G.

## A. Ejer og produktionsgrundlag

- [ ] Bekræft ejerkonto og udgivernavn.
- [ ] Kontroller de faktiske projekter i Apps Script og Google Cloud; genbrug det rigtige eksisterende Cloud-projekt frem for automatisk at oprette et nyt.
- [ ] Kortlæg test- og produktionsdeployment samt de GitHub-miljøer, der opdaterer dem. Kontroller at den nuværende testadgang ikke forveksles med færdig offentlig distribution.
- [ ] Kontroller hvem der kan vedligeholde projekterne, og hvordan ejeren kan genskabe adgang. Rettighedsændringer gennemgås konkret før de foretages.
- [ ] Bevar hemmeligheder i Googles/GitHubs beskyttede konfiguration og undlad dem i planen, repoets dokumentation og logs.

**Leverance:** En verificeret projektoversigt og et konkret valg af produktionsmål.

## B. Produktionsapp og integration med Google Drev

- [ ] Udpeg en gennemprøvet release og brug GitHub-pipelinen til at overføre det samme byggeartifact til produktion. Kontroller runtime-version og samme deployment-adresse efter opdatering [8].
- [ ] Kontroller Google Drive API, Google Picker og Apps Script API, hvor de anvendes.
- [ ] Konfigurer Drive UI-integration til de faktisk understøttede HTML-filformater: HTML/XHTML og relevante filendelser. Registrer ikke uvedkommende filtyper.
- [ ] Angiv produktionsappens Open URL og eventuel New URL.
- [ ] Afprøv en rigtig »Åbn med TiddlyDock« fra Drev, inklusive manglende tidligere filgodkendelse, delt fil og læseadgang.
- [ ] Afprøv identiteten i Drive-åbningskonteksten: filen må ikke lydløst åbnes med en anden Google-konto end den tilsigtede. Gennemgå håndteringen af `state` og eventuel brugeridentifikation [7].
- [ ] Bevar mappevalget for nye kopier og den klare forskel mellem Drive-autogemning og lokal HTML-download.
- [ ] Når produktionsmålet er accepteret: opdater måns.dk-genvejene, Olav-linket og Forge-linkkonfigurationen samlet. Bevar fil-ID'et til den delte MusikWiki.
- [ ] Bekræft at tilbageførsel af appkode ikke ruller brugerfiler tilbage.

**Leverance:** En stabil produktionsadresse med en gennemprøvet Drive-integration [3].

## C. OAuth og Google-verificering

- [ ] Kontroller appens aktuelle brugergruppe og publikationstilstand i Google Auth Platform. Den offentlige app skal kunne bruges af nye eksterne brugere uden en permanent testbrugerliste.
- [ ] Sammenhold scopes i Apps Script-manifest, OAuth-konfiguration og Marketplace SDK.
- [ ] Bevar mindst mulige adgang. Den nuværende kode bruger `drive.file`, `drive.install`, `script.external_request` og `userinfo.email`; kontroller at der ikke findes bredere eller gamle scopes i konsollen.
- [ ] Beskriv behovet for hvert scope: valgte/oprettede filer, Drive-installation, offentlige HTML-adresser og Google-identitet.
- [ ] Opsæt appnavn, ikon, supportkontakt, hjemmeside, privatlivsside og godkendte domæner. Bekræft domæneejerskab, når Google kræver det.
- [ ] Gennemfør den branding-/OAuth-verificering, som den faktiske konfiguration kræver. Skeln mellem branding, eventuel følsom scope-verificering og Marketplace-review.

Google klassificerer `drive.file` og `drive.install` som ikke-følsomme. Det er et godt udgangspunkt, men fjerner ikke behovet for korrekt branding og Marketplace-godkendelse. En særskilt vurdering af følsomme/restriktive scopes bliver kun en opgave, hvis sådanne scopes faktisk kræves [4, 5].

## D. Offentlige sider og butiksmateriale

Forslag til informationsside: `https://måns.dk/tiddlydock-info/`, med undersider til privatliv, vilkår og support. Det er foreslåede adresser, ikke allerede oprettede sider. De eksisterende korte app-redirects bevares.

- [ ] En offentlig produktside, der forklarer TiddlyDock uden at kræve Google-login.
- [ ] Privatlivstekst baseret på det faktiske dataflow: hvilke filoplysninger appen gemmer, hvordan HTML behandles i Apps Script, URL-import, Google Drev, Åbn-dokumenter, tekniske logs og kontakt/sletning.
- [ ] Beskriv korrekt forskellen mellem data på Drev og oplysninger i appens brugerindstillinger. Lov ikke, at al behandling udelukkende foregår i brugerens browser.
- [ ] Vilkår og prisoplysninger; supportside med korte vejledninger, kendte begrænsninger og kontaktvej.
- [ ] Forklar Googles multilogin-begrænsning og den afprøvede kontoskifter. Lov ikke, at Marketplace-installation løser alle Googles kontofejl.
- [ ] Kort og fuld butiksbeskrivelse på engelsk og dansk; kategori og udgiveroplysninger.
- [ ] Kontroller rettigheder til ikoner, indlejrede komponenter og det materiale, der vises i skærmbillederne. Brug egne/neutrale testwikier frem for andres sangtekster eller private oplysninger.
- [ ] Lav ikoner i 32×32 og 128×128; også 48×48 og 96×96 hvis webapp-integration vælges. Lav kortbanner i 220×140.
- [ ] Tag 3–5 rene skærmbilleder af den endelige brugerflade og Drive-integrationen. Google kræver mindst ét og anbefaler 1280×800; øvrige accepterede størrelser kan vælges efter formularen [6].

**Leverance:** Et komplet materiale, der kan kopieres direkte ind i Marketplace-kladden. Måns kontrollerer udgiver-, kontakt-, pris- og politikoplysninger før offentlig indsendelse.

## E. Afsluttende prøve på produktionsudgaven

| Brugerforløb | Godkendelseskriterium |
| --- | --- |
| Ny privat Google-bruger | Kan installere/godkende appen og åbne den uden at være oprettet som testbruger. |
| Workspace-bruger | Kan bruge appen, når organisationens administrator tillader den; administratorbegrænsninger forklares korrekt. |
| Kontoskift | Privat → skole → privat viser den rigtige konto. En kendt Google-fejl beskrives som en platformbegrænsning. |
| Drive-»Åbn med« | Det valgte HTML-dokument åbnes med korrekt konto og rettigheder. |
| Eksisterende Drev-link og fil-ID | Åbner samme fil; opretter ikke automatisk en dublet. |
| Fil fra enhed, webadresse og Forge | Opretter en ny kopi i valgt mappe. `måns.dk/wiki/musik` virker uden protokol og index.html. |
| TiddlyWiki | Redigering → autogemning → genåbning bevarer indholdet. |
| Almindelig HTML | Åbnes til visning med den forventede isolation; der loves ikke generel redigering/autogemning af enhver HTML-side. |
| Læser/skriver og samtidige faner | Læser kan ikke skrive; forældet fane giver konflikt; hver fane beholder sin fil. Beskriv ærligt grænsen ved samtidige eksterne skrivninger. |
| Lokal download | Downloadet wiki er selvstændig og kan åbnes igen. |
| Netfejl og mistet kvittering | Ingen falsk »gemt«-status; oprettelse kan genoptages uden utilsigtede dubletter. |
| Store filer | Kendte 7 MB og ca. 26 MB eksempler fungerer. Den offentliggjorte grænse og forventninger vælges efter praktiske prøver. |
| Fysisk iPad/Safari | Login, Picker, mappevalg, åbning, gemning og lokal download afprøves på en rigtig enhed. |
| Fjernelse af adgang | Tilbagekaldt adgang giver forståelig fejl; supportvej beskriver, hvordan adgang og appdata håndteres. |

**Leverance:** En kort dateret testprotokol med app-commit, deployment-version, enhed og konto-type. Fejl, der blokerer et annonceret kerneforløb, rettes før indsendelse.

## F–G. Indsendelse, Google-review og offentlig kontrol

- [ ] Aktiver og udfyld Marketplace SDK i det valgte Cloud-projekt. Vælg Drive app; tilføj kun webapp-integration, hvis appmenu-indgangen ønskes og er afprøvet.
- [ ] Vælg offentlig synlighed og de relevante installationsmuligheder. For et forsigtigt første forløb kan en offentlig, unlisted udgivelse overvejes; den gennemgår stadig offentlig review.
- [ ] Gennemgå hele kladden: appbeskrivelser, scopes, domæner, billeder, links, sprog, lande og udgiveroplysninger.
- [ ] Lav en kort reviewer-vejledning med neutrale prøvefiler, præcise installationstrin og forklaring af TiddlyWiki kontra almindelig HTML.
- [ ] Måns gennemgår det konkrete indsendelsesmateriale og udfører eventuelle nødvendige ejererklæringer/vilkårsaccept.
- [ ] Indsend og registrer kvittering, appversion og status.
- [ ] Følg Googles kommentarer, ret målrettet og genindsend efter behov.
- [ ] Efter godkendelse: installer fra den rigtige offentlige butiksside med en ny bruger og gentag kerneforløbet.
- [ ] Tilføj først derefter den verificerede installationsadresse til Forge og informationssiderne.

Google beskriver Marketplace-review som typisk flere dage, men den faktiske tid afhænger af kø og eventuelle rettelser. Der sættes ingen garanteret godkendelsesdato [1].

## 4. Næste konkrete arbejdstrin

1. **Start med A:** verificér projekt- og ejeroversigten og afgør den endelige produktionsadresse.
2. **Forbered D sideløbende:** udkast til informations-, privatlivs-, vilkårs- og supportsider samt engelsk/dansk butiksbeskrivelse.
3. **Udfør B og C:** Drive-integration, OAuth/branding og produktionsopsætning.
4. **Afslut med E, F og G:** brugerprøve, gennemgået indsendelse og faktisk offentlig installation.

Der loves ikke en dato for indsendelse, før ejer-/produktionsoversigten og de eksterne Google-krav er afklaret.

## 5. Kilder og eksisterende projektdokumentation

Kontrolleret mod Googles dokumentation 10. december 2026.

1. [Marketplace: reviewkrav og proces](https://developers.google.com/workspace/marketplace/about-app-review)
2. [Marketplace SDK: synlighed, integration og konfiguration](https://developers.google.com/workspace/marketplace/enable-configure-sdk)
3. [Google Drive UI-integration](https://developers.google.com/workspace/drive/api/guides/enable-sdk)
4. [Drive-scopes og adgangsklasser](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
5. [OAuth: brand-verificering](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification)
6. [Marketplace: butikstekst, grafik og supportlinks](https://developers.google.com/workspace/marketplace/create-listing)
7. [Drive-»Åbn med« og identitet ved flere konti](https://developers.google.com/workspace/drive/api/guides/integrate-open)
8. [Projektets GitHub → Apps Script-udgivelse](DEPLOYMENT.md)
9. [Projektets browserresultater og undersøgelse af kontoskift](UNIVERSAL_TEST_RESULT.md)
10. [Google: kendt multilogin-begrænsning](https://developers.google.com/apps-script/guides/support/troubleshooting#issues_with_multiple_google_accounts)
