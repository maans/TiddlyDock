# TiddlyDrive: konfliktkontrol og hastighed

Undersøgt 10. december 2026. Dette er kildekodeanalyse og lokal simulering, ikke en måling af den publicerede app.

## To forskellige udgaver

| Udgave | Kontrol før skrivning | Efter skrivning |
| --- | --- | --- |
| Oprindelig TiddlyDrive | Ingen eksplicit sammenligning med åbningsversion i saveren; direkte PUT | API-svar behandles, ingen fuld genhentning |
| Tiddly Drive 2 | Henter fuldt indhold og metadata parallelt; sammenligner indholdshash med sidst indlæste/gemte udgave | Opdaterer lokal hash efter vellykket PATCH, ingen fuld genhentning |
| TiddlyDock lokal reference | Fuld GET og SHA-256 under scriptlås | PATCH og fuld GET til kontrol; eventuelt en ekstra GET |

Tiddly Drive 2 stopper ved forskellig hash og tilbyder »Save Anyway«, som omgår kontrollen. Den fletter ikke indhold. Hvis forkontrollen fejler, fortsætter koden til upload. Dens kø serialiserer gemninger i den aktuelle appinstans; den udgør ikke en fælles lås for andre faner eller brugere.

Uploadkoden angiver ingen `If-Match`-betingelse. Der er derfor et ubeskyttet interval mellem kontrol og skrivning: en anden klient kan ændre filen efter GET. Det er en slutning fra den separate kontrol og den ubetingede PATCH, ikke en observeret hændelse hos brugeren.

## Hastighedsrelevante forskelle

Drive 2 overfører indhold direkte mellem browser og Google Drive. Ved normal gemning er der én fuld læsning og én fuld skrivning plus metadata; TiddlyDocks reference bruger to fulde læsninger og én skrivning via Apps Script. Drive 2 venter 800 ms i sin autosave-kø, hvor TiddlyDocks eksisterende UI beskriver 8 sekunders inaktivitet. Faktisk ventetid i TiddlyDocks browsercontroller skal verificeres separat.

Drive 2 bruger direkte `fetch` til indholdslæsning og beregner normalt hash i en Web Worker. Hashfunktionen er en simpel 32-bit strenghash, ikke SHA-256; eksempelvis giver `Aa` og `BB` samme hash. Dette er demonstreret lokalt og betyder ikke, at en konflikt faktisk er overset i brugerens filer.

Metadata indeholder `version` og `modifiedTime`, men den undersøgte service bruger indholdshash til beslutningen. `modifiedTime` bruges til konfliktbeskeden.

## Kontrolleret lokalt

Den faktiske TypeScript-service er kørt med simulerede Drive-kald: normal save giver GET indhold + GET metadata + PATCH; ændret fjernhash blokerer PATCH; fejl i forkontrol tillader uploadforsøg. Hashkollisionen ovenfor er kørt med projektets faktiske hashfunktion. Disse checks måler ikke Google-latens.

## Betydning for TiddlyDock

Mål især direkte browseroverførsel, kortere ventetid og muligheden for at undgå den ekstra fulde kontrolhentning. Bevar SHA-256 og afbryd ved mislykket konfliktkontrol. Undersøg verificeret atomisk versionsbetingelse før en ny skrivemodel vælges. Bevar lokal Gem adskilt fra Drive-autogemning.

## Primærkilder

- [Oprindelig saver](https://github.com/tiddlydrive/tiddlydrive.github.io/blob/38ea4a1b9eb1dff1915438cae46223f6200090ae/rec/index.js)
- [Drive 2 service: load, kø og konfliktkontrol](https://github.com/aneuhold/tiddlydrive/blob/85194997aa2b9203bf82cd3058ec9fb6d1d01b20/app/src/lib/services/googleDriveService.ts)
- [Drive 2 HTTP-kald](https://github.com/aneuhold/tiddlydrive/blob/85194997aa2b9203bf82cd3058ec9fb6d1d01b20/app/src/lib/repositories/googleDriveRepository.ts)
- [Drive 2 hashfunktion](https://github.com/aneuhold/tiddlydrive/blob/85194997aa2b9203bf82cd3058ec9fb6d1d01b20/app/src/lib/utils/hashUtils.ts)
- [Drive 2 hash-worker-service](https://github.com/aneuhold/tiddlydrive/blob/85194997aa2b9203bf82cd3058ec9fb6d1d01b20/app/src/lib/services/hashService.ts)
