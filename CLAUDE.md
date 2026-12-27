# Urtica OpenPouchDesigner

Mønstergenerator for lommebøker. `Urtica_OpenPouchDesigner.html` er både kildekode og ferdig app. `index.html` sender bare videre.

## Faste regler

- Én selvstendig HTML-fil som virker via `file://`. Ingen biblioteker, nettkall, `eval` eller `innerHTML`.
- Skriv norsk til brukeren. Bruk «lommebok», aldri «pung».
- All synlig tekst går gjennom `t()` med norsk tekst som nøkkel. Teksten i selve HTML-en og på mønsterarket mangler dette ennå.
- Mål er alltid mm internt. cm er standard på skjermen, og komma er desimaltegn.
- Nivået Nybegynner viser bare flate lommebøker (`trengerErfaren`), også den med glidelås langs overkanten. Dybde hører til Erfaren. Det skal også kantglidelås rundt to eller tre sider, når den kommer.
- Kontrollruten (50 × 50 mm, grå) skal ligge inne i en mønsterdel og ikke koste et ark. Eget ark er bare siste utvei (`finnKontrollplass`).
- Kode er GPL-3.0, mønstre er CC0.

## Oppbygning

- Mellom `/* KJERNE START */` og `/* KJERNE SLUTT */`: `FELT` (alle innstillinger, grenser og når de vises), én funksjon per base (`byggKlaff`, `byggKonvolutt`, `byggGlidelaas`, `byggKort`), `leggTilDetaljer` (lomme, stropp), `lagDel` (omriss, klippelinje, hakk) og eksporten fra OpenBagDesigner v0.6.38. Ingen DOM her.
- Etter kjernen: `FAGORDBOK` og skjermbildet. `docs/fagordbok.md` har samme ord, så endre begge.
- Omriss går med klokken, y peker ned. `lagOmriss` tar hjørner `[x, y, radius]`.
- En ny innstilling: legg den i `standardState()` og `FELT`. Skjema, lagring og kontroll av designfiler følger da med.
- En base melder kanter som sys sammen i `par`. Er de mer enn 0,5 mm ulike, får brukeren et varsel.

## Tester

`node --test tests/*.test.js`. Regneeksemplene i `docs/plan.md` er fasit.
