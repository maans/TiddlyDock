> **VIGTIGT — aftalte produktkrav:** Læs [REQUIREMENTS.md](REQUIREMENTS.md) **før** ændringer. TiddlyWikis egen **Gem** downloader altid en lokal HTML-kopi; TiddlyDocks automatiske Drive-gemning er en separat funktion. Ændr ikke denne adfærd uden udtrykkelig aftale.

# TiddlyDock

Google Apps Script-webapp til at åbne, vise og gemme TiddlyWiki-HTML på Google Drev.

## Kom i gang · Getting started

**Dansk.** [Åbn TiddlyDock i browseren](https://xn--mns-ula.dk/td/) eller brug linket i **Åbn**-dokumentet ved siden af din wiki på Drev. Ingen af delene kræver Marketplace-installation. [Installér TiddlyDock](https://workspace.google.com/marketplace/app/tiddlydock/1027909989129?hl=da) for at få **Åbn med → TiddlyDock** i Drev. Begge veje kræver Google-login og de nødvendige filtilladelser. Din organisation kan begrænse adgangen. [Dansk vejledning](https://xn--mns-ula.dk/tiddlydock/support.html#start).

**English.** [Open TiddlyDock in your browser](https://xn--mns-ula.dk/td/) or follow the link in the **Open** document next to your wiki in Drive. Neither route requires a Marketplace installation. [Install TiddlyDock](https://workspace.google.com/marketplace/app/tiddlydock/1027909989129?hl=en) to get **Open with → TiddlyDock** in Drive. Both routes require Google sign-in and the appropriate file permissions. Your organisation may restrict access. [English guide](https://xn--mns-ula.dk/tiddlydock/en/support.html#start).

### Link til en HTML-skabelon / Link to an HTML template

**Dansk.** Skriv adressen på en HTML-fil lige efter spørgsmålstegnet: `https://måns.dk/td/?tiddlywiki.com/empty.html`. `https://` kan udelades. Linket henter selv filen og går videre til mappevalget. Der oprettes først en kopi, når du vælger en mappe.

- **Google Drev.** Indsæt filens delingslink eller et `?fileId=`-link fra samme TiddlyDock-udgivelse. Google kan bede dig bekræfte kildefilen. Når du vælger en mappe, opretter og åbner TiddlyDock en kopi. Vælg en privat mappe til din personlige kopi. Filer i delte mapper kan arve mappens deling. Den valgte konto skal kunne kopiere filen og oprette filer i mappen.
- **Offentlig webadresse.** Filen skal kunne hentes uden login. Når du vælger en mappe, gemmes og åbnes kopien.

Kortformen findes kun på `måns.dk/td/`, som omsætter den til `importUrl`. Den fulde form er `https://måns.dk/td/?importUrl=` efterfulgt af en URL-kodet adresse. Brug den, hvis adressen selv indeholder specialtegn som `#`, eller hvis du linker direkte til Apps Script-adressen. Annullerer du mappevalget, gemmes der ikke noget. Kan filen ikke hentes, bliver adressen stående i feltet, så du kan rette den.

Et almindeligt Drev-link uden `importUrl` åbner fortsat den eksisterende fil. Forge bygger den valgte edition som hidtil. Brug kun filer, du har tillid til.

**English.** Put the address of an HTML file right after the question mark: `https://måns.dk/td/?tiddlywiki.com/empty.html`. You can leave out `https://`. The short form exists only on `måns.dk/td/`, which turns it into `importUrl`. The full form is `https://måns.dk/td/?importUrl=` followed by a URL-encoded address; use it when the address contains special characters such as `#`, or when linking directly to the Apps Script address. Cancelling the folder choice saves nothing, and an address that cannot be fetched stays in the field for correction. The link continues straight to the folder choice; nothing is saved before you choose a folder. Drive sharing links and file links from the same TiddlyDock deployment also work. Confirm the source in Google Picker if prompted. Choosing a folder creates and opens a separate copy. Shared folders can grant access to others. Both copy and destination permissions are required. Public web pages are fetched automatically and saved when you choose a folder. Direct file opening and Forge links remain unchanged. Only use trusted sources.

### Del et link til din wiki / Share a link to your wiki

**Dansk.** Tryk på TiddlyDock-knappen øverst til venstre i wikien og derefter **Kopiér link**. TiddlyWikis egne knapper **permalink** (én tiddler) og **permaview** (alle åbne tiddlere) kopierer også et link, der åbner i TiddlyDock. Uden for TiddlyDock virker de som altid; der gemmes ikke noget i wikien. Modtageren skal have adgang til filen på Drev.

**English.** Press the TiddlyDock button at the top left of the wiki and then **Copy link**. TiddlyWiki's own **permalink** (one tiddler) and **permaview** (all open tiddlers) buttons also copy a link that opens in TiddlyDock. Outside TiddlyDock they work as always; nothing is stored in the wiki. The recipient needs access to the file in Drive.

### Flere i samme wiki / Several people in one wiki

**Dansk.** TiddlyDock siger til, når en anden redigerer den wiki, du har åben, og når der er gemt en nyere udgave. Retter I i hver jeres tiddlere, bliver rettelserne flettet, når der gemmes. Åbner du en tiddler, som en anden allerede redigerer, bliver du advaret først. Retter I alligevel i den samme, gemmes begge udgaver ved siden af hinanden. Kan dine rettelser ikke gemmes, lægges de i en lille JSON-fil på dit eget Drev, og TiddlyDock tilbyder dem, næste gang du åbner wikien. Tallet på TiddlyDock-knappen viser, hvor mange andre personer der har wikien åben, plus dine egne andre faner og enheder. Andre med redigeringsadgang ser dit navn og din mail, så I kan aftale, hvem der redigerer. Fjern fluebenet ved **Vis mit navn og min mail for andre, der kan redigere wikien** i menuen, hvis du vil være anonym. Læsere ser hverken navn eller mail. Beskeden kan være op til et minut forsinket; kontrollen ved gemning forhindrer stadig, at en nyere udgave overskrives.

**English.** TiddlyDock tells you when somebody else is editing the wiki you have open, and when a newer version has been saved. Changes in different tiddlers are merged when saving. You are warned before editing a tiddler that somebody else already has open for editing. If you both change the same one anyway, both versions are kept side by side. If your changes cannot be saved, they are put in a small JSON file in your own Drive and offered the next time you open the wiki. The number on the TiddlyDock button shows how many other people have the wiki open, plus your own other tabs and devices. Others with edit access see your name and email, so that you can agree who edits. Untick **Show my name and email to others who can edit this wiki** in the menu to be anonymous. Readers see neither. The notice can be up to a minute late; the check when saving still prevents a newer version from being overwritten.

### Filer ved siden af wikien / Files beside the wiki

**Dansk.** Filer, som TiddlyDock selv lægger op (**Upload fil**, pluginet File Uploads og **Gem på Drev** i PDF Publisher og SitePublisher), skal i en mappe på **Mit drev**. TiddlyDock kan ikke lægge filer på et **fællesdrev**, heller ikke når wikien selv ligger der. Skal filen ligge på fællesdrevet, så læg den selv i mappen, og vælg den derefter med **Tilføj fil fra Drev**. Det gælder billeder, lyd, video og PDF.

**English.** Files that TiddlyDock uploads (**Upload file**, the File Uploads plugin, and **Save to Drive** in PDF Publisher and SitePublisher) must go to a folder in **My Drive**. TiddlyDock cannot put files on a **shared drive**, not even when the wiki itself is there. If the file should be on the shared drive, put it in the folder yourself, and then choose it with **Add file from Drive**. This works for pictures, sound, video and PDF.

### AniMus-pakker og dokumenter / AniMus packs and documents

**Dansk.** Har wikien pluginet AniMus-pakker fra Forge, kan en stor animation ligge i én JSON-fil på Drev. TiddlyDock læser den, når wikien åbnes, og skriver en ny udgave i den samme fil, når man gemmer ændringerne i pakken. Har en anden ændret filen imens, bliver intet overskrevet. Hver person skal vælge pakken én gang. Har wikien InstantWiki, kan et Google-dokument, Word, PDF eller regneark fra Drev laves om til tiddlere: **Lav tiddlere af et dokument**. Dokumentet selv ændres ikke.

**English.** If the wiki has the AniMus packs plugin from Forge, a large animation can be in one JSON file on Drive. TiddlyDock reads it when the wiki opens, and writes a new edition in the same file when the changes are saved in the pack. If somebody else has changed the file meanwhile, nothing is overwritten. Each person must select the pack once. If the wiki has InstantWiki, a Google document, Word, PDF or spreadsheet on Drive can be turned into tiddlers: **Make tiddlers from a document**. The document itself is not changed.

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
