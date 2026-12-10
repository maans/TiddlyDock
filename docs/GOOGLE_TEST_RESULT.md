# Google-test 10. december 2026

**Bestået: Den nye gemmevej var cirka 60 % hurtigere på serversiden i denne test.**

Testen kørte i et særskilt Google Apps Script-projekt med rigtige Google Drive-kald og en ny syntetisk fil på 1.000.000 bytes. Den eksisterende wiki og live-deployment blev ikke ændret. Tidsrummet var 11.39.43–11.40.41 dansk tid.

## Gemmetider

Fem målinger pr. vej, skiftevis ny og gammel kode, med samme filstørrelse og en indholdsændring hver gang:

| Gemmevej | Median | Minimum | Maksimum |
| --- | ---: | ---: | ---: |
| Eksisterende referencekode | 5,970 sek. | 5,781 sek. | 6,135 sek. |
| Ny kode med Drive-SHA-256 | 2,386 sek. | 2,045 sek. | 2,517 sek. |

Forskellen mellem medianerne er 3,584 sekunder, svarende til 60,03 % kortere tid. Målingen omfatter det synkrone serverkald, herunder indholdsforberedelse, låseventetid, Drive-kald og bekræftelse. Browsertransport, browserens serialization og autosave-ventetiden indgår ikke.

Drive leverede faktisk SHA-256 for testfilen. Den nye normale vej udførte to Drive-kald og nul fulde kontrolhentninger i alle fem målinger. Første save blev bekræftet af checksum i uploadsvaret.

## Funktionskontrol

| Kontrol | Resultat |
| --- | --- |
| Ny gemning med bekræftet SHA-256 | Bestået |
| Forældet åbningsversion afvises | Bestået |
| Konfliktforsøget ændrer ikke den gemte fil | Bestået ved efterfølgende fuld læsning og SHA-256 |
| Gentaget gemning af samme indhold | Bestået uden ny upload |
| Fallback til fuld indholdskontrol | Bestået med rigtige Drive-kald; manglende metadata-checksum blev fremtvunget i testen |
| Endeligt indhold og størrelse | Bestået ved fuld læsning og SHA-256 |

## Praktisk rækkevidde

Dette bekræfter lagringskernen mod Google, ikke hele den færdige app. Samlet åbningstid, browserredigering, lokal HTML-download, iPad, større musik-wikier og en anden konto med læseadgang mangler stadig praktisk afprøvning. Tiddly Drive 2 er ikke målt her. Testen beviser heller ikke atomisk beskyttelse mod en ekstern ændring mellem forkontrol og PATCH.

De 43 lokale regressionstests og GitHub-kontrollen bestod før denne test. Ingen produktionsudgivelse er foretaget.

[Måledata uden private fil-ID'er](results/google-save-2026-12-10.json) · [Testfunktion](../tests/google/Runner.js) · [Den kørte kildeversion](https://github.com/maans/TiddlyDock/blob/afd1660dda93bb9501d423c1af24dec76e2d224f/tests/google/Bundle.gs)
