# Mediedelen: hvad den er til

Læs denne side, før du skriver om mediedelen eller ændrer den. Den forklarer formålet. Brugervejledningen er [MEDIA_GUIDE.md](MEDIA_GUIDE.md).

## Status

29. december 2026: Koden er på `main` og ligger som version 56 i testprojektet (commit `4570e74`). Åbning, valg af filer i Googles vindue og visning er set virke dér på rigtigt Drev. **Den er ikke udgivet til brugerne endnu.** Denne linje rettes, når den er. Åbning af wikier over 40 MB er en særskilt test og ikke med. Tidligere forsøg og historik: grenen `feat/private-media-upload-prototype` og Forges [faseplan](https://github.com/maans/huwiki-forge/blob/feat/media-integration-phases/docs/media-integration-plan.md).

## Kort fortalt

En TiddlyWiki er én HTML-fil. Lægger man billeder, lyd og noder ind i den, bliver filen stor, langsom at åbne og langsom at gemme. Mediedelen lader filerne blive på Google Drev og viser dem alligevel i wikien, som om de lå i den.

Den er især lavet til wikier, som flere er fælles om: et band med noder og lydoptagelser, en klasse med billeder og PDF'er, kolleger med fælles materiale.

## Problemet den løser

En browser må ikke selv hente private filer fra Drev ind i en wiki, der er åben i TiddlyDock. Før kunne man derfor kun:

- lægge filen inde i wikien, som så blev tung, eller
- gøre filen offentlig på nettet.

Nu kan private filer blive private og stadig ses i wikien af dem, der har adgang til dem.

## Hvad brugeren får

| Fordel | Hvordan det opleves |
| --- | --- |
| Lettere wikier | Wikien indeholder kun en henvisning til filen. Den åbner og gemmer hurtigere. |
| Private filer i wikien | Billeder, lyd, video og PDF vises direkte i tiddlerne uden at blive offentlige. |
| Filer på Drev kan genbruges | **Tilføj fil fra Drev** kopierer ikke noget. Filen bliver, hvor den er. |
| Nemt at lægge nye filer op | **Upload fil** lægger filen i wikiens mappe. Med pluginet File Uploads kan man også trække filen ind. |
| Overblik ved deling | Et tal på TiddlyDock-knappen viser, hvor mange filer man mangler at vælge. Den, der indsætter en fil, får besked, hvis de andre ikke kan se den. |
| Man er ikke låst til TiddlyDock | En hentet wiki viser sine filer fra samme mappe på computeren, også uden internet. |

## Sådan hænger deling sammen

Der er to forskellige ting, og de bliver let forvekslet:

1. **Deling på Drev** afgør, hvem der må se filen. Den styrer ejeren på Drev. TiddlyDock ændrer den aldrig.
2. **Valg i Googles vindue** giver TiddlyDock lov til at vise en fil for netop den person. Google kræver det én gang pr. person og pr. fil, også når filen allerede er delt. Man kan markere mange filer på én gang.

Derfor er det smart at dele en mappe med wikien og filerne i: Så er punkt 1 klaret for alle filer i den. Punkt 2 gør hver person selv, når tallet på knappen viser, at der er nye filer.

**Eksempel.** Anna har en wiki med bandets noder i en mappe, som hun har delt med Bo. Anna uploader en ny PDF. Næste gang Bo åbner wikien, står der 1 på TiddlyDock-knappen. Han klikker, markerer filen i Googles vindue og kan nu se noden. Bo indsætter en lydfil, der ligger et andet sted på hans eget Drev. TiddlyDock siger til Bo, at de andre ikke kan se den. Han flytter den til mappen.

## Det er let at misforstå

- Tallet på knappen betyder ikke, at noget er gået galt, eller at filen ikke er delt. Det betyder oftest bare, at man skal vælge den første gang.
- Den, der mangler adgang til en fil, kan ikke give sig selv den. Er filen ikke på listen i Googles vindue, skal ejeren dele den.
- At vælge eller dele en mappe giver ikke automatisk TiddlyDock adgang til filerne i den. Det er Googles regel, og den er målt med to konti.
- Man behøver ikke lægge filer i wikiens mappe. De kan vælges frit på hele Drevet. Mappen er et råd, ikke et krav.
- TiddlyDock har ikke adgang til hele brugerens Drev, kun til filer, man selv har valgt eller lagt op med TiddlyDock.
- TiddlyWikis egen **Gem** henter stadig en lokal kopi. TiddlyDocks automatiske gemning på Drev er noget andet. Mediedelen ændrer ingen af dem.
- Klik for at forstørre billeder og gallerier kommer fra plugins i wikien (Lightbox på Forge), ikke fra TiddlyDock.
- Wikier uden filer på Drev virker præcis som før.

## Grænser

- Lyd og video over 128 MB kan lægges op, men ikke vises i wikien endnu.
- Grænsen på 40 MB for selve wikien er uændret.
- Medier er afprøvet i Chrome på computer. iPad og Safari er ikke afprøvet endnu, så lov det ikke.
- Billeder uden for wikiens mappe vises uden for TiddlyDock via Googles egen adresse. Det kræver, at man er logget ind og har adgang.

## For udviklere

- Server: `src/media/server/`. Siden: `src/media/page/` og `src/media/wiki/`, pakket til `src/MediaPage.js` med `scripts/media/build.cjs`.
- **Afbryder:** Sæt Script Property `TIDDLYDOCK_MEDIA` til `off` i Apps Script-projektet. Wikier, der åbnes derefter, er som før mediedelen. Det kræver ingen ny udgivelse. Fjern den igen for at slå til.
- Samme fire Google-tilladelser som før. Ingen offentlige links, nøgler eller login gemmes i wikien.
- En medie-tiddler har `type`, tom tekst, en almindelig `_canonical_uri` og felterne `drive-file-id`, `drive-file-size` og `drive-file-sha256`.
- PDF.js hentes først, når nogen åbner en PDF.
- Tjek: `npm test` og `sh tests/media/check.sh`.
