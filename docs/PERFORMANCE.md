# Hastigheder: baseline før optimering

## Hvad vi ved, og hvad der endnu ikke er målt

Målet er mindst samme hastighed som TiddlyDrive for både åbning og gemning af samme fil under sammenlignelige forhold.

Den tidligere lokale VisTWSite-vejledning angiver cirka **20 sekunder til åbning**, **8 sekunders inaktivitet før autogemning** og cirka **60 sekunder til selve gemningen**. Det er historiske angivelser, ikke nye målinger. Loaderens 20 sekunder og statuspanelets 60 sekunder er også startskøn i koden; en nedtælling dokumenterer ikke faktisk hastighed.

De automatiske tests bruger en lokal simuleret Drive-tjeneste. Testtiderne er ikke mål for Google Drev eller TiddlyDrive.

## Dokumenteret overførselsarbejde i referencekoden

| Handling | Drive REST-kald | Fuld HTML-overførsel mellem Apps Script og Drive |
| --- | --- | --- |
| Åbning | GET | En læsning |
| Gemning med ændringer | GET, PATCH, GET | To læsninger og én skrivning |
| Gemning, hvis kontrolhash først afviger | GET, PATCH, GET, GET | Tre læsninger og én skrivning |
| Gentaget gemning af allerede identisk indhold | GET | En læsning, ingen skrivning |
| Konflikt før skrivning | GET | En læsning, ingen skrivning |

Ved en wiki på N bytes flytter en normal gemning altså cirka **3 × N bytes** mellem Apps Script og Drive, foruden browseroverførslen. En wiki på 10 MB kræver cirka 30 MB til disse tre trin. Det er en størrelsesberegning, ikke en målt netværksmængde eller en forudsigelse af sekunder. Referencens gemmegrænse er 9,5 MB, så en fil på 10 MB bliver faktisk afvist før skrivning.

Gzip hjælper mellem browser og Apps Script. Referencen sender fortsat ukomprimeret HTML til Drive og henter fuld HTML ved kontrol. Hele sekvensen ligger under en fælles scriptlås, som også kan få andre brugeres gemninger til at vente.

## Næste optimering skal afgøres af målinger

1. Mål browserens samlede åbning frem til den første brugbare wiki, samt gemning fra afsluttet redigering til bekræftet Drive-skrivning. Registrer de 8 sekunders ventetid separat.
2. Opdel åbning i login/Picker, Drive GET, hash/injektion, gzip, Apps Script-transport, udpakning og wiki-opstart.
3. Opdel gemning i serialization, gzip, browsertransport, låseventetid, GET før skrivning, hash, PATCH og GET efter skrivning.
4. Sammenlign samme wiki i TiddlyDrive og TiddlyDock: mindst fem gentagelser, opvarmet og første åbning adskilt, samme konto/net/enhed. Registrer filstørrelse, median og spændvidde.
5. Prioritér de målte flaskehalse. Undersøg metadata/versionskontrol og direkte browser–Drive-overførsel. Verificér Googles faktiske understøttelse af betingede skrivninger før ændring af konfliktkontrollen; en metadataforespørgsel alene løser ikke et kapløb.

Ingen eksisterende kontrol må blot fjernes for at nå et bedre tidsestimat. TiddlyWikis lokale Gem er fortsat uafhængig af Drive-autogemningen.

## Måleskema

| Enhed / app / fil / bytes / forsøg | Første eller varm | Åbning til brugbar wiki (ms) | Idle før save (ms) | Aktiv save til Drive-bekræftelse (ms) | Resultat |
| --- | --- | --- | --- | --- | --- |
| Afventer livebaseline | | | | | |
