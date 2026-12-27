# Urtica OpenPouchDesigner

Gratis mønstergenerator for lommebøker, som én enkelt HTML-fil. Den virker uten nett, uten konto og uten eksterne biblioteker.

**Versjon v0.2.1, testversjon.** Mønstrene er regnet ut og kontrollert, men ikke prøvesydd. Sy en prøve i billig stoff først.

## Kom i gang

1. Last ned `Urtica_OpenPouchDesigner.html` og åpne filen i en nettleser.
2. Velg base, still inn målene og last ned PDF, SVG eller DXF.
3. Skriv ut i 100 %, og mål kontrollruten (50 × 50 mm) før du klipper.

## Baser

- **Brettet lommebok med klaff:** rett, avrundet, spiss eller skrå klaff, eller uten klaff. Kan få dybde.
- **Konvolutt-lommebok:** alle fire hjørner brettes mot midten.
- **Lommebok med glidelås:** flat, runde hjørner, innsydde hjørner eller tetraeder. Kan få endestykker.
- **Brettet kortlommebok:** én til fire kortlommer på hver side, med eller uten seddelrom.

Nivået Nybegynner viser de flate lommebøkene. Dybde og glidelås finner du under Erfaren.

Alle baser får vrengeåpning, hakk på runde kanter, klipping av hjørner og stabilisator. Du kan også legge til lukking, innerlomme, kortlommer, stropp, vattelinjer og et felt til dekor. 3D-visning og flere språk kommer senere, se [planen](docs/plan.md). Faguttrykk på fem språk står i [fagordboken](docs/fagordbok.md).

## Tester

`node --test tests/*.test.js` (Node 20 eller nyere, ingen pakker).

## Lisens

Programmet er GPL-3.0, se [LICENSE](LICENSE). Eksport og pakking bygger på Urtica OpenBagDesigner. Mønstrene du lager, er CC0. Logoen tilhører Urtica Design.
