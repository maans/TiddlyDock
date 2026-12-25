> **VIGTIGT — aftalte produktkrav:** Læs [REQUIREMENTS.md](REQUIREMENTS.md) **før** ændringer. TiddlyWikis egen **Gem** downloader altid en lokal HTML-kopi; TiddlyDocks automatiske Drive-gemning er en separat funktion. Ændr ikke denne adfærd uden udtrykkelig aftale.

# TiddlyDock

Google Apps Script-webapp til at åbne, vise og gemme TiddlyWiki-HTML på Google Drev.

## Kom i gang · Getting started

**Dansk.** [Åbn TiddlyDock i browseren](https://xn--mns-ula.dk/td/) eller brug linket i **Åbn**-dokumentet ved siden af din wiki på Drev. Ingen af delene kræver Marketplace-installation. [Installér TiddlyDock](https://workspace.google.com/marketplace/app/tiddlydock/1027909989129?hl=da) for at få **Åbn med → TiddlyDock** i Drev. Begge veje kræver Google-login og de nødvendige filtilladelser. Din organisation kan begrænse adgangen. [Dansk vejledning](https://xn--mns-ula.dk/tiddlydock/support.html#start).

**English.** [Open TiddlyDock in your browser](https://xn--mns-ula.dk/td/) or follow the link in the **Open** document next to your wiki in Drive. Neither route requires a Marketplace installation. [Install TiddlyDock](https://workspace.google.com/marketplace/app/tiddlydock/1027909989129?hl=en) to get **Open with → TiddlyDock** in Drive. Both routes require Google sign-in and the appropriate file permissions. Your organisation may restrict access. [English guide](https://xn--mns-ula.dk/tiddlydock/en/support.html#start).

### Link til en HTML-skabelon / Link to an HTML template

**Dansk.** Brug `?importUrl=` med en URL-kodet adresse til en HTML-fil. Linket henter selv filen og går videre til mappevalget. Der oprettes først en kopi, når du vælger en mappe.

- **Google Drev.** Indsæt filens delingslink eller et `?fileId=`-link fra samme TiddlyDock-udgivelse. Google kan bede dig bekræfte kildefilen. Når du vælger en mappe, opretter og åbner TiddlyDock en kopi. Vælg en privat mappe til din personlige kopi. Filer i delte mapper kan arve mappens deling. Den valgte konto skal kunne kopiere filen og oprette filer i mappen.
- **Offentlig webadresse.** Brug eksempelvis `?importUrl=https%3A%2F%2Ftiddlywiki.com%2Fempty.html`. Når du vælger en mappe, gemmes og åbnes kopien.

Et almindeligt Drev-link uden `importUrl` åbner fortsat den eksisterende fil. Forge bygger den valgte edition som hidtil. Brug kun filer, du har tillid til.

**English.** Append a URL-encoded HTML source as `?importUrl=`. The link continues straight to the folder choice; nothing is saved before you choose a folder. Drive sharing links and file links from the same TiddlyDock deployment also work. Confirm the source in Google Picker if prompted. Choosing a folder creates and opens a separate copy. Shared folders can grant access to others. Both copy and destination permissions are required. Public web pages are fetched automatically and saved when you choose a folder. Direct file opening and Forge links remain unchanged. Only use trusted sources.

## Udviklingshistorik
Dette repository er oprettet til versionsstyret udvikling af den eksisterende **VisTWSite**-app. Den fungerende Apps Script-implementering må ikke overskrives under migreringen.

**Kilde:** Apps Script-projekt `1FaNa4Z-kOElB2hpHhVk8BDuKpBt80uamA5u4TCSVlxptrp8FjvexF-fR`.

**Reference importeret:** De fem lokale eksportfiler er sammenlignet med den tidligere VisTWSite-kilde. En offentlig reference med maskeret Drive-fil-ID ligger i `reference/2026-12-09`; originalerne er bevaret separat. Den aktuelle liveversion er endnu ikke verificeret.

Se [kildegennemgang](docs/REFERENCE_AUDIT.md), [hastighedsbaseline](docs/PERFORMANCE.md) og [den første implementerede hastighedsforbedring](docs/PERFORMANCE_CHANGE.md).

Den nye lagringskerne i `src/DriveStore.js` bruger Drive-leveret SHA-256 til at undgå fulde kontrolhentninger, med indholdskontrol som fallback. `migration/` bevarer den eksisterende browserkontrakt. Kør `npm test`, `npm run build:test` og `npm run measure:transfer`. Rodens `.claspignore` blokerer fortsat push; ingen live-deployment er ændret.

**Google-test bestået:** På en syntetisk fil på 1 MB faldt medianen fra 5,970 til 2,386 sekunder for serverens gemmekald. Konflikt, identisk retry og fremtvunget checksum-fallback bestod. [Se resultater og afgrænsning](docs/GOOGLE_TEST_RESULT.md). Den efterfølgende browsertest er beskrevet nedenfor.

**Browsertest bestået:** En rigtig TiddlyWiki 5.4.1 på cirka 2,57 MB er afprøvet i Chrome/macOS gennem en privat testudgivelse. Redigering, Drive-autogemning, lokal Gem, genåbning og konflikt mellem to faner bestod. Den normale lokale download er byteidentisk med Drive-filen; konfliktudgaven kan reddes som sin egen lokale HTML. [Se browserresultatet](docs/BROWSER_TEST_RESULT.md). Fysisk iPad/Safari, fuld musik-wiki og en anden konto med læseadgang mangler stadig.

## Sikkerhed
Repositoryet er **offentligt**. Kontrollér kildekoden for fil-ID'er, tokens, nøgler, e-mailadresser og andre private værdier, før den importeres. `.clasp.json` og `.clasprc.json` må ikke committes. Apps Script Script Properties opbevares i Google Apps Script, ikke her.

## Planlagt udvikling

Den prioriterede plan frem til færdig udgivelse og GitHub → Apps Script-drift findes i [færdiggørelsesplanen](docs/COMPLETION_PLAN.md).

- Benchmark af indlæsning og gemning mod TiddlyDrive.
- Direkte Drive API-overførsel, hvor det er muligt, uden unødvendige Apps Script-rundture.
- Åbn enhver autoriseret TiddlyWiki ved fil-ID og respekter læse-/skriverettigheder.
- Google Picker til mappevalg ved »Gem til Drev« fra Forge.
- Google OAuth med mindst mulige tilladelser.

## Arbejdsgang
GitHub bliver kilde til kodeændringer, og Apps Script bliver deploy-mål. Push til Apps Script og ændringer af live-deployments sker først efter test.


## GitHub → Apps Script

Manual test/production publishing, exact version readback and rollback are implemented in [the deployment workflow](.github/workflows/deploy.yml). See [DEPLOYMENT.md](docs/DEPLOYMENT.md) for owner setup and first-run verification. The first real test publication and authenticated browser save/reload pass; see [the pipeline test result](docs/PIPELINE_TEST_RESULT.md).

The generic app now opens an authorized file by ID/link, binds saves to that file and supplies its own browser autosave controller. See [UNIVERSAL_SESSIONS.md](docs/UNIVERSAL_SESSIONS.md) and [live browser results](docs/UNIVERSAL_TEST_RESULT.md). Picker/Cloud setup and overall performance acceptance remain in progress.
