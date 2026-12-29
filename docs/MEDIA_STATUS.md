# Mediedelen: status og overdragelse

Opdateret 29. december 2026. Læs denne side, før du arbejder videre med medier, deling eller butiksteksterne. Den fulde historik står i Forges [faseplan](https://github.com/maans/huwiki-forge/blob/feat/media-integration-phases/docs/media-integration-plan.md).

**TiddlyDocks mediedel er ikke udgivet.** Den findes kun i testudgaven. Den offentlige TiddlyDock er uændret siden commit `f951b76`. De fem plugins på Forge er udgivet og virker uafhængigt af den.

## Hvor tingene ligger

| Sted | Indhold | Status |
| --- | --- | --- |
| TiddlyDock [PR #27](https://github.com/maans/TiddlyDock/pull/27), `feat/private-media-upload-prototype` | Test af medier, deling og store wikier i `experiments/`; ny tekst i Åbn-dokumentet | Kladde |
| Forge [PR #160](https://github.com/maans/huwiki-forge/pull/160), `feat/media-integration-phases` | Medievisning i TiddlyDock og faseplanen | Kladde |
| Forge [PR #161](https://github.com/maans/huwiki-forge/pull/161), `feat/lightbox` | Lightbox, Fotogalleri og File Uploads som almindelige plugins | Udgivet på Forge 29. december 2026 |

## Lavet i testudgaven

- TiddlyDocks egen knap har menupunkterne **Tilføj fil fra Drev** og **Upload fil**. Der er intet særskilt testpanel.
- Store filer sendes direkte til Drev og kan fortsætte efter en afbrydelse. En video på 65 MB er prøvet på rigtigt Drev.
- Billeder, lyd, video og PDF vises i deres egne tiddlere og med `[img[...]]`.
- Et tal på knappen viser, hvor mange filer man mangler at vælge i Googles vindue. Det gøres én gang pr. fil, og flere kan vælges samtidig.
- Den, der sætter en fil ind, får besked, hvis den ikke er delt med de andre, der har wikien.
- Adresserne er almindelige: `./navn` for filer i wikiens mappe, ellers Googles egen adresse. En hentet wiki virker uden TiddlyDock, når filerne ligger ved siden af.
- Wikier på mere end 40 MB kan åbnes og gemmes i en særskilt test. Det er ikke koblet på den almindelige åbningsside.

## Beslutninger, som ikke skal laves om

- Ingen nye Google-tilladelser (OAuth-scopes) og ingen automatisk deling.
- Man må vælge filer frit på sit Drev. TiddlyDock forklarer i stedet, at det er smart at dele en mappe.
- Google giver adgang pr. person og pr. fil. At vælge eller dele en mappe giver ikke appen adgang til filerne i den; det er målt med to konti.
- Den, der ikke har adgang, kan ikke give sig selv den. Teksterne siger "vælg filen" og "sig det til den, der har indsat den".
- TiddlyDock leverer ikke plugins til wikien. Det, en wiki kan, skal følge med, når den hentes.
- TiddlyDocks opstart, loadere, autogemning og TiddlyWikis almindelige Gem er uændrede.
- Ingen "restriktiv ramme" om delte wikier. At dele er at vise tillid.

## Mangler

- Prøve på iPad/Safari.
- File Uploads direkte mod Google uden TiddlyDock. Det kræver et klient-id, og det er ikke besluttet, hvilket Google-projekt der skal eje det.
- AudioSuite som et almindeligt wiki-plugin.
- Store wikier på den almindelige åbningsside.
- Udgivelse. Den kræver Måns' godkendelse.

## Butiks- og vejledningstekster

Teksterne om medier og deling må forberedes nu, men først offentliggøres sammen med den udgave, der har funktionerne. Grundlaget er [MEDIA_GUIDE.md](MEDIA_GUIDE.md). Den nævner ikke nogen størrelsesgrænse for video, og det skal butiksteksten heller ikke, før streaming er på plads (visningen kan højst åbne 128 MB).
