# UrticaOpenPouch

Gratis mønstergenerator for lommebøker, som én enkelt HTML-fil. Den virker uten nett, uten konto og uten eksterne biblioteker.

**Versjon v0.62.1, testversjon.** Mønstrene er regnet ut og kontrollert på skjerm, men ikke prøvesydd. Broderifilene er ikke prøvd i maskin. Sy en prøve i rimelig stoff først, og kontroller målene på utskriften. Prøv broderifiler på en stoffrest, og følg med på maskinen mens den syr.

## Kom i gang

1. Åpne [appen på nett](https://urticadesign.github.io/UrticaOpenPouch/), eller last ned `UrticaOpenPouch.html` og åpne filen i en nettleser.
2. Velg base og still inn målene. Under Eksport velger du printer, projektor, penplotter eller vinylkutter.
3. Skriv ut i 100 %, og mål kontrollruten (50 × 50 mm) før du klipper.

## Baser

- **Syskrin til trådrulle:** en stripe med klaff og to runde endestykker, med plass til nåleblad.
- **Brettet lommebok med klaff:** rett, avrundet, spiss eller skrå klaff, eller uten klaff. Den skrå klaffen har seks former, og kan formes ved å dra i punkter på mønsteret. Brettede lommer kan ligge på baksiden, forsiden, klaffen og sidene. Kan få dybde.
- **Konvolutt-lommebok:** alle fire hjørner brettes mot midten.
- **Lommebok med glidelås:** glidelåsen sitter midt på, forskjøvet, på skrå eller i overkanten. Sidene, bunnen og hjørnene formes hver for seg. I Erfaren kan den også gå rundt to eller tre sider.
- **Snorepose:** flat eller med bunn, med én eller to snorer.
- **Bøylelommebok:** tilpasset målene på bøylen din.
- **Boks med glidelås:** til pennal, toalettsaker eller sysaker, med fri lengde, høyde og dybde (Erfaren).
- **Komebukuro og shingen-bukuro:** japanske poser med hemper eller løpegang. Bunnen er kvadrat, rektangel, trekant til tolvkant eller sirkel, og hjørnene kan avrundes (Erfaren).
- **Kryssende klaffer:** flat lommebok med to skrå klaffer, hver med sin lukking (Erfaren).
- **Rund myntlommebok:** sirkel med smal klaff, og stropp med ring om du vil (Erfaren).
- **Hakoseko:** papirlommebok med papp i tre felt og et bånd rundt (Erfaren). Sukiyabukuro og tabako-ire er maler på lommeboken med klaff.
- **Etui til pass, notatbok og papirlommetørklær:** etter målene på boken eller pakken.
- **Rulleetui:** til verktøy, strikkepinner, blyanter, pensler, heklenåler og sysaker (hussif), med lommer, bånd eller begge deler.
- **Måneposen:** lommebok med klaff til bind og tamponger. Målene regnes ut av det som skal oppi (Erfaren).
- **Brettet kortlommebok:** én til fire kortlommer på hver side, med eller uten seddelrom.

Målene endres i verktøyboksene, i tabellen under mønsteret eller ved å dra i punktene på mønsteret, og 3D-modellen følger med. Bredde og høyde kan låses til hverandre.

Du kan også måle en gjenstand og få forslag til et etui som passer.

**Nybegynner** har bare de enkleste modellene: lommebok med klaff, flat snorepose, etui til papirlommetørklær, rulleetui med én rad lommer, og nålebok. Der er det ingen glidelås. **Erfaren** har alt: glidelås, dybde, bøyle, mange lommer, de japanske modellene og 3D-visning. Bytter du til Nybegynner, sier appen fra om det som tas bort, og du får det tilbake når du velger Erfaren igjen.

Alle baser får vrengeåpning, hakk på runde kanter, klipping av hjørner og stabilisator. Du kan også legge til lukking (trykknapp, knapp, magnetlås, knytebånd, strikk, hekter, spenne, vridelås, snøring, kohaze og flere), lommer på fôret og ytterstoffet (påsatte, brettede, passpolerte og kortlommer), skillevegger, stropp, sashiko, pyntesøm, broderimotiver, quilting og et felt til dekor. Appen finnes på norsk, dansk, svensk, tysk og engelsk. Hva som gjenstår, står i [planen](docs/plan.md). Faguttrykk på fem språk står i [fagordboken](docs/fagordbok.md).

## Tester

`node --test tests/*.test.js` (Node 20 eller nyere, ingen pakker).

## Lisens

Programmet er GPL-3.0, se [LICENSE](LICENSE). Eksport og pakking bygger på Urtica OpenBagDesigner. Mønstrene du lager, er CC0. Logoen tilhører Urtica Design.
