> **VIGTIGT — aftalte produktkrav:** Læs [REQUIREMENTS.md](REQUIREMENTS.md) **før** ændringer. TiddlyWikis egen **Gem** downloader altid en lokal HTML-kopi; TiddlyDocks automatiske Drive-gemning er en separat funktion. Ændr ikke denne adfærd uden udtrykkelig aftale.

# TiddlyDock

Google Apps Script-webapp til at åbne, vise og gemme TiddlyWiki-HTML på Google Drev.

## Projektstatus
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
- »Åbn med« fra Drive samt et mobilvenligt åbningsdokument per wiki.
- Google OAuth med mindst mulige tilladelser.

## Arbejdsgang
GitHub bliver kilde til kodeændringer, og Apps Script bliver deploy-mål. Push til Apps Script og ændringer af live-deployments sker først efter test.


## GitHub → Apps Script

Manual test/production publishing, exact version readback and rollback are implemented in [the deployment workflow](.github/workflows/deploy.yml). See [DEPLOYMENT.md](docs/DEPLOYMENT.md) for owner setup and first-run verification. The first real test publication and authenticated browser save/reload pass; see [the pipeline test result](docs/PIPELINE_TEST_RESULT.md). Production is still disabled.

The generic app now opens an authorized file by ID/link, binds saves to that file and supplies its own browser autosave controller. See [UNIVERSAL_SESSIONS.md](docs/UNIVERSAL_SESSIONS.md) and [live browser results](docs/UNIVERSAL_TEST_RESULT.md). Picker/Cloud setup and overall performance acceptance remain in progress.
