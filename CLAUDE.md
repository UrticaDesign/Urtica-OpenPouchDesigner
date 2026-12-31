# UrticaOpenPouch

Mønstergenerator for lommebøker. `UrticaOpenPouch.html` er både kildekode og ferdig app. `index.html` sender bare videre.

## Faste regler

- Én selvstendig HTML-fil som virker via `file://`. Ingen biblioteker, nettkall, `eval` eller `innerHTML`.
- Skriv norsk til brukeren. Bruk «lommebok», aldri «pung».
- All synlig tekst går gjennom `t()` med norsk tekst som nøkkel. Oversettelsene (da, sv, de, en) ligger i `ORDLISTER`: tall i nøkkelen er `#`, og ord som byttes inn, er `{}`. En ny tekst må inn i alle fire, ellers feiler språktestene (`tests/sprak-felles.js`, én fil per språk). Komma er desimaltegn på alle språk.
- Appen heter «UrticaOpenPouch» overalt, skrevet i ett ord. Navnet oversettes ikke. Det står i `APPNAVN`, og adressen i `APPADRESSE`.
- Appen het Urtica OpenPouchDesigner til og med v0.54.0. `APP_ID` og nøklene i localStorage har fortsatt det gamle navnet og må ikke endres, ellers åpnes ikke gamle design. `Urtica_OpenPouchDesigner.html` sender til `UrticaOpenPouch.html` i samme mappe. Den gamle nettadressen sendes ikke videre (brukerens valg). Lag aldri et repo med det gamle navnet, for da slutter GitHubs videresending.
- En D-ring sitter alltid i en stropp på lommeboken, aldri på hanken eller remmen.
- Mål er alltid mm internt. cm er standard på skjermen, mm kan velges, tommer finnes ikke som enhet (bare i arknavnet 12 × 12 inch), og komma er desimaltegn.
- Nivået Nybegynner har bare de enkleste modellene og ingen glidelås noe sted: klaff (flat), flat snorepose, lommetørkleetui, rulleetui med én rad lommer, og nålebok, og høyst én enkel lomme. `forNybegynner` gir endringene som trengs, og `ERFARENVALG` valgene som skjules. Japanske modeller finnes bare i Erfaren.
- Kontrollruten (50 × 50 mm, grå) skal ligge ved siden av delene når det er plass på et ark som skrives ut uansett, ellers inne i en mønsterdel. Den skal ikke koste et ark. Eget ark er bare siste utvei (`finnKontrollplass`).
- Det heter vinylkutter på norsk og vinylcutter på dansk, aldri «skjæremaskin».
- Fjellbrett er strek og prikk, dalbrett er lange streker (`dal()` i `brett`), sett fra retten av ytterstoffet.
- Kode er GPL-3.0, mønstre er CC0.

## Oppbygning

- Mellom `/* KJERNE START */` og `/* KJERNE SLUTT */`: `FELT` (alle innstillinger, grenser og når de vises), én funksjon per base (`byggKlaff`, `byggKonvolutt`, `byggGlidelaas`, `byggRundt` for glidelås rundt kanten, `byggKort`, `byggSnorepose`, `byggBoeyle`, `byggRull`, `byggBoks`, `byggKome`, `byggOmslag`, `byggSkrin`, `byggAzuma`, `byggHakoseko`, `byggKryss`, `byggRund`), `leggTilDetaljer` (lommer, stropp), `lagDel` (omriss, klippelinje, hakk) og eksporten fra OpenBagDesigner v0.6.38. Ingen DOM her.
- Etter kjernen: `FAGORDBOK` og skjermbildet. `docs/fagordbok.md` har samme ord, så endre begge.
- Omriss går med klokken, y peker ned. `lagOmriss` tar hjørner `[x, y, radius]`. `klippekant` lager klippelinjen og fjerner sløyfene i hjørner som går innover (`tests/klippelinje.test.js`), så bruk den og ikke `utvid` til klippelinjer.
- En ny innstilling: legg den i `standardState()` og `FELT`. Skjema, lagring og kontroll av designfiler følger da med.
- Glidelåsbasen: `lagKropp` former fire kanter hver for seg, og `glidelaasMaal` gir målene som mønster, figur og tekst deler.
- Sashiko: `SASHIKO` har motivene, og hver del melder `flater` (forside, bakside, klaff) med `snu` når de står på hodet på mønsteret. `details.metode` er symetoden.
- `linjer` (`frieLinjer`, `LINJEFERDIG`) og `hitomezashi` (`hitoSting`, `HITOFERDIG`) har egne innstillinger i `details.sashiko.linjer` og `.hito`. I hitomezashi er hver linje ett sting på én rute, så stingene regnes ikke ut på nytt for hånd. Tilfeldig avstand bruker `froe`, så designet blir likt hver gang. Felt i `FELT` med `bilde` vises som bildeknapper, og typen `rekke` er tolv av/på-knapper.
- Hver symetode har egen sashiko: `haandSting` (mellomrom der linjer krysser), `maskinLoep` (få, sammenhengende løp) og `broderiLoep`. `sashikoEtter` sier om den sys gjennom alle lag etter vending, og `sashikoSteg` gir teksten.
- Sashikoens utstrekning: `sashikoForbi` gir hvor langt den går forbi sømlinjen (0 når den må stoppe før), og `holdSashikoUnna` klipper den rundt knapper, hull og glidelås. Sashikoarket: `sashikoDeler`, `sashikoTegning` (`kunSting` i `byggTegning`) og `sashikoPlan`.
- `details.fester` er stroppene på lommeboken (og ringen i dem), `details.stropp` er hank eller rem. `stroppSteg` gir teksten.
- Verktøyene i mønstervinduet ligger i `state.ui` (rutenett, `vislag`, `linjestyrke`, `stil`, `linjemaal`) og teller ikke som endring av designet.
- Avdelingene i Base står i `AVDELINGER`. En modell er en base (`type`) eller en mal (`mal`), og kan stå flere steder.
- `samleArk` flytter arkene mot hverandre etter pakkingen, bare med hele ark.
- Startmål: `BASEMAAL`. Bytt alltid modell med `byttBase`, så den ikke starter med varsler. `rettForslag` finner minste mål som passer.
- Snorepose: `kanalMaal` plasserer kanaler og bånd. `poseLoep` gir løpegangen (`loep`: `under`, `baand`, `topp`, `kanal` og seks til, se `LOEP`), `snorpunkter` plassene til hemper og hull, og `posebue` buen, tegnet i laget `layer-casing`. `poseFigur` er figuren.
- Navn: `autoNavn` følger basen eller malen (`navnFra`) til brukeren skriver et eget (`egetNavn`). `nyttDesign` kalles når modellen byttes.
- Versjon og dato: `sjekkVersjon` øker nummeret når designet er endret etter en nedlasting, `merkVersjon` kalles ved nedlasting, og `filstamme` lager filnavnet. Skjermen sender inn dagens dato.
- Pyntesømmer: `PYNT` har mønstrene som tråder av `[x, v]` (v er 0 innerst og 1 ytterst), og `pyntLangs` legger hele rapporter mellom hjørnene. Hver tråd begynner og slutter i samme høyde, så den blir ett løp. `figur` strekkes ikke, `hel` på en linje betyr at hvert punkt er et stikk (satengsøm, `broderiHele`), og `fast` at rekkefølgen beholdes. `velgPynt` setter startbredden. `pyntPlass` er plassen den tar.
- Motivbiblioteket `MOTIVBIBLIOTEK` er laget data (hele tall): rett aldri tallene for hånd. `bibliotekLinjer` gir `loep` til alt, og `strek` til vinylkutter. `versal` er tillegget for ring og tødler, og `tydeligFra` gir rådet om minste høyde.
- Felt med `velger` vises som en knapp som åpner en liste med bilder. `gruppe` gir overskriftene, og lange lister får søk. `varsel` er et råd under feltet.
- Pyntesøm og broderimotiver: `pyntLinjer` og `MOTIV`. `leggTilMotiv` kjøres etter at delene er laget, finner plass på flaten og fjerner sashiko og quilting under motivet.
- Egen tegning: `lesSVG` leser bare streker, `hentTegning` lagrer dem som hele tall i `details.tegning`, og `rensTegning` kontrollerer designfiler. `TEGNGREP` er endringene brukeren kan gjøre, og `egen` sier at de er gjort. Rekkefølgen i `strek` er syrekkefølgen. `motivForm` dreier og speiler alle motiver, `motivTilKutter` tar bare lukkede former, og `somLinje` må brukes når linjer kopieres, ellers mistes stingtypen.
- Skrå klaff: `settSkraaForm` og `skraaForm` er de ferdige formene (snarveier til samme innstillinger), `settSkraaSide` tar mål i mm, `skraaLukkX` plasserer lukkingen. `klaffHaandtak` og `draKlaff` er punktene brukeren drar i. Felt i `FELT` med `les` og `skriv` lagres ikke. `klaffPunkter` gir hjørnene, `klaffTopp` avrundingen. Buer er hjørner med stor radius, og de som går innover er merket med `true` til slutt.
- `stoffliste` gir minste stoffstykke per del. Skjermen og syveiledningen bruker samme liste.
- `biteRutenett` gir radene og skjøtene (`oppsett`, `stoffer`), og `sashikoVedSkjoet` klipper sashikoen til en stripe over dem. `leggTilApplikasjon` lager deler av de lukkede formene i motivet (`motivFormer`), og kjøres etter bitene. `overraskDesign` er knappen «Overrask meg».
- `delIBiter` kjøres sist i `bygg` og deler ytterstoffet i et rutenett (`klippPoly` tåler innbuktede former). Hele delen blir stående til fôr og tilklipping, med `delt`, `biter` og `skjoeter`. Egne mønstre til bitene har `bit: true`.
- Deling: `lagKode` og `lesKode` pakker hele designet i en kode (`UPD1-`), og `lesKode` går alltid gjennom `lesDesignfil`. Gamle koder skal alltid kunne åpnes (se `GAMMEL` i `tests/deling.test.js`). `delingsbase` i appen gir adressen til lenken. Fra filer og nettvisningen peker den til GitHub Pages (`APPADRESSE`), så adressen må ikke endres.
- Broderi: `broderes` sier hva som sys i broderimaskin, `broderiPlan` fordeler det på plasseringer av rammen (`rammer` på mønsteret og på delene), `broderiLoep` lager forsting, beanstitch eller redwork (`redworkGraf`) etter `details.brosting`, `broderiOrdre` legger på hopp og festesting, og `lagDST`, `lagJEF`, `lagPES`, `lagVP3` og `lagEXP` skriver filene (`BRODERIFORMAT`). Nye sømtyper må ha tråd i både `JEF_TRAAD` og `PEC_TRAAD`, og naboer må ha ulik tråd, ellers stopper ikke maskinen. Midten av rammen er alltid midten av det som sys.
- Simulering: `broderiSteg` gjør `broderiOrdre` om til steg og stopp i mm. Appen tegner dem på lerret (`sim`), og klassen `simulerer` gir dem plassen.
- Tetthet: `broderiTetthet` teller stikk innen 0,5 mm, `broderiVurdering` gir grad og grunner, og `broderiForslag` prøver endringer uten å røre målene på lommeboken. Rammene står i `RAMMELISTE`.
- Teknisk fargeskift er en fargeskift-kode som bare stopper maskinen. Den skal komme bare når noe skal legges på eller gjøres for hånd, aldri når maskinen kan sy videre. `broderiSteg` gir `slag` (`start`, `teknisk`, `traad`) og `legg` (omriss av det som legges på), og numrene er de samme i `ithSteg`.
- Ulike sider: `ulikeSider`, `sidedybder` gir dybden til høyre og venstre, og `bunnfold` folden der siden er smal eller mangler. `D` er den største dybden, og klaffen går over midten (`Dm`).
- ITH-rekkefølgen er brukerens: dekor, `stroppmerke`, `stroppfeste`, fôr, `slutt`, `kantmerker`. Merker, festesøm og klippemerker ligger alltid i sømrommet.
- Sashiko og brettet lomme er aldri på samme side: `lagSashikoLinjer` tar bort linjene der, `sashikoKrasj` gir varselet og `tilPaasatt` bytter lommen. Valgene endres ikke uten at brukeren trykker. Påsatte lommer har egen sashiko (`details.sashiko.lomme`, `lommeSashiko`).
- `bindes` i `broderiOrdre` binder parallelle sashikolinjer sammen med sting i sømrommet, aldri på selve lommeboken.
- ITH: `ithLag` gir sømmene i rekkefølge med `beskjed` og `stopp`, `sluttsoem` er sømlinjen uten vrengeåpningen, og `ithSteg` er teksten brukeren følger. Alt må få plass i én ramme (`ithRamme`), ellers settes `ithFeil`.
- ITH med glidelås midt på (`ithMedLaas`): `ithLaasLag` gir lagene, i mål fra baksiden speilvendt (`ithLaasdel`). Da er `ettStykke`, stoffender og andre låser enn spiral satt til side uten at valgene endres, og vrengeåpningen finnes bare når `ithPasser` sier nei.
- Figurer med glidelås: `FIGURFORM` er formene, `ANSIKT` startansiktet i prosent av bredde og høyde, og `ansiktAv` ansiktet som brukes (brukerens når `egen` er satt). Feltene i mm (`ansiktFelter`) er virtuelle. `figurPynt` lager øyne og munn og tar bort det som treffer glidelås eller kant. `geoOmriss` gir mangekanter med avrunding.
- Isoli er standard for deler med rå kant. Skriv teksten med ullfilt, så bytter `medFilt` ordene (`FILTBYTTE`) når `details.filt` er isoli.
- Stryking: `medPress` legger strykingen først og pressingen til sømmene, så nye steg trenger ikke nevne det. `STRYKHJELP` er forklaringen i Nybegynner. Delene av veiledningen er `ui.sytegning`, `syhandle`, `syklipp`, `strykhjelp` og `systeg`.
- Syveiledningen i PDF: `syBlokk` lager innholdet, og `syTilpass` finner største skrift som ikke gir flere ark.
- Vrengeåpningen: `vrengeMerke` og `vrengeLangs` legger den midt på strekningen der den kan ligge, og `flyttVreng` i `lagDel` flytter den dit brukeren vil (`base.vrengeplass`, `base.vrengkant`). Gi derfor alltid hele den lovlige strekningen. `vrengFri` på en del betyr at brukeren kan velge kant.
- Lukkinger: `lukketype` gir lukkingen som brukes (basen kan avvise valget), `LUKKE` sier hva som passer hvor, `lukkemerker` setter merkene på klaffen og forsiden, `lukkedeler` strimler og beslag, `lukkeSteg` teksten.
- Boks: `boksMaal` (to like stykker, lengde + høyde ganger dybde + høyde minus halve den synlige låsen, og firkanter på halve høyden). Komebukuro: `byggKome`, og `byggKomeRund` når bunnen er rund (shingen-bukuro). Hakoseko: `hakosekoMaal`, en stripe der pappen skyves inn fra den åpne enden. Pass, bok og lommetørklær: `omslagMaal`, med slag `bok` eller `lommetoerkle`. Baser med dybde står i `ERFARENBASER`.
- Rulleetui: `rullMaal` regner kanaler, lommehøyde, klaff og bånd av `base.rull.t1` til `t6`. Fôret ses fra den andre siden, så alt er speilvendt på hoveddelen.
- Mål en gjenstand: `state.ui.ting`, `etuiForslag` og `brukForslag`. I flate etuier legges tykkelsen til bredde og høyde.
- Små lommebøker (`erLiten`): `kryssMaal` regner klaffene sett forfra, og `rundMaal` sirkelen med klaffen opp over y = 0. `bueHjorner` gir en bue som hjørner til `lagOmriss`. De har ingen lommer, men kan ha stropp (`kanStroppes`). Liten boks er en mal på `klaff`.
- Kantbånd: `harKantbaand`, og `kantState` gir `lagDel` sømrom 0. Merkelapp og nøkkelstropp: `leggTilMerker` finner sidekanten på baksiden selv, så en ny base trenger bare å stå i `kanMerkes`.
- Lommer på flere flater: `LOMMEPLASSER` har tre plasser på hvert stoff (`lomme`, `lomme2`, `lomme3` og `utelomme`, `utelomme2`, `utelomme3`), og `lommeflate` sørger for at to ikke havner på samme flate. `brettListe` samler foldene fra alle plassene på et stoff, `sideMedLomme` er brettet lomme på siden, og `lommefigurer` tegner dem under «Ferdig».
- Lommer: `details.lomme` (fôr), `details.utelomme` (ytterstoff) og `details.vegglomme` har samme innstillinger. `lommeMaal` gir målene, `leggTilLommer` merkene og delene, `lommeSteg` teksten. Bruk `lommetype`, `lommeflate` og `lommelukking`, ikke verdiene direkte, for ikke alt passer på alle baser.
- Hemmelige lommer: `details.hemmelig`. `kanHemmelig` sier hva som passer på modellen, `hemtype` gir valget som brukes, `hemMaal` målene, `leggTilHemmelig` merkene og delene (kjøres etter merkelapp og stropper, og finner en ledig side), `hemmeligSteg` teksten, og `hemRaad` rådet under feltet. Nybegynner har bare `bak`.
- Valg det ikke er plass til: `plassSjekk` prøver hvert valg i et felt og finner målet som må til, ut fra varslene i `FORLITEN`. Et nytt varsel om at noe er for lite, må derfor treffe `FORLITEN`. `KRYMP` er felt der valget kan gjøres mindre, og `liten` på et felt gir grunnen når valget ellers ville vært skjult. Skjul aldri et valg bare fordi plassen mangler. Appen regner litt om gangen (`sjekkPlass`) og bare for åpne bokser.
- `hemForLiten` sier hvorfor en hemmelig lomme ikke får plass. `hemSider` gir sidene lommen i siden skal på (0 er høyre).
- Nedlasting: `samletNedlasting` gir alle filene for det valgte målet, `nedlastInnhold` hva som følger med, og `lastAlt` i appen lager én fil eller en ZIP. `genererPDF` tar flere tegninger i `mer`. Enkeltfiler ligger i `b-flere`. Ikke lag flere nedlastingssteder.
- `nedlastPlan` sier hva nedlastingen består av, `pdfSider` gir sidene før de blir en fil, og `tegnSide` i appen tegner de samme sidene i forhåndsvisningen. Bruker `pdfSider` en ny PDF-operator, må `tegnSide` kunne den.
- `handleliste` er det som må kjøpes. Et nytt mål i `info` som bare beskriver lommeboken, må treffe `IKKEKJOEP`. `samletPlan` tar bort setninger i syplanen som alt står i syveiledningen.
- Varianter: `VARIANTER` er maler som står under en hovedmodell (`hovedmodell`) i boksen `b-variant`, og ikke i `AVDELINGER`. `alleModeller` gir begge.
- Halve deler: `details.halve`. `halvGrunn` sier hvorfor en del må være hel, og `halvDel` lager den halve. Delene fra `bygg` er alltid hele.
- Sashiko per del: `details.sashiko.flate` er `valgte`, og `details.sashiko.paa` har valget for hver plass (`SASHIKOPAA`). `sashikoMotiver` gir alle mønstrene i bruk. Et nytt motiv trenger også navnet med punktum i `ORDLISTER`.
- Måneposen er en mal på `klaff`: `details.maane`, `maaneMaal` regner målene og `settMaane` setter dem. `rom` på en påsatt lomme deler den med loddrette sømmer (`romlinjer`).
- Rulleetui til spesielle ting er valg under Rulleetui (`RULLTIL`, `rullTil`, `settRullTil`), ikke egne modeller i `AVDELINGER`. Malene må bli stående, for gamle design peker på dem.
- Merker som sendes til `lagDel`, kan ha `p`, `linjer` og `poly`. Alle tre flyttes dit.
- Penplotter og vinylkutter: en del deles bare når den er større enn arket (`passerArk`, `papir.hele` i `pakkDeler`). Større deler blir `arkBiter`, som pakkes som egne deler. `delOpp` i `byggTegning` flytter tegningen til bitene og legger på lapp (`LAPP`), limelinje og passmerker i laget `layer-join`. Printer pakker fortsatt etter færrest ark. `limRaad` er teksten.
- Hakk: `hakkStreker` legger hakkene, `innoverKlipp` det rette klippet i hjørner som går innover, og `ryddHakk` tar bort hakk som krysser et annet eller ligger løst fra klippelinjen.
- Logoen er liten og grå overalt. På ark står den i margen (`margLogo`), i tegninger uten ark i laget `layer-branding`, og til vinylkutter bare i `<title>`, så den ikke skjæres.
- Navnet på en del på skjermen: `tak` er største skrift uten å dekke merker, og `over` plassen over delen.
- Matchende sett: `settListe` gir størrelsene, og `SETTMAAL` er målene som følger med. Nye baser må inn i `SETTBASER`. I appen lages PDF-en med `medDesign`, så designet på skjermen ikke byttes.
- Fjærbøyle er `loep: 'fjaer'`: `harFjaer`, og `kanalHoyde` gir kanalen. Den har ingen snor.
- Snoreposer med forside og bakside hver for seg: `poseForm` (`rund`, `spiss`, `sirkel`). `byggSnorepose` lager merkene som for én del, og `poseToDeler` flytter baksidens merker over på egen del. `poseNede` er hvor langt opp sidene slutter å være rette. `snorForan` er snor ut gjennom hull. `stykke` er buet sidestykke (`stykkeMaal`), bare med løpegangene i `kanSnorForan`.
- Pose av ett kryss er `base.kome.bunn: 'kryss'`: `kryssarm` flytter punkter fra en side til armen den ligger på, og `komeLoep` gir løpegangen når snoren ikke går i hemper. `kiler` (`byggKiler`, `kileMaal`) og `sirkel` (`byggSirkel`) er de samme basen og har alltid løpegang. Det gjelder også `brettet` (`byggBrettet`).
- `seks` (`seksMaal`, `byggSeks`: armene sys ikke sammen, bunnplaten deles i to), `heklet` (`hekleMaal`) og `utensom` (`utensomMaal`, ett lag, hull med `klipp: true` går i klippelaget) er også `base.kome.bunn`. Rulletopp er `loep: 'rulle'` (`RULLE`), og `utenSnor` sier at posen ikke har snor. `vinduMaal` er nettingvinduet, og `kanVindu` sier når forsiden er ledig. Lukkingen `pinne` har knapphull i klaffen og løkke på forsiden.
- Blader og ører i overkanten på snoreposen: `posepynt` gir plassene, `posepyntForm` omrisset, `POSEOERER` målene. De sys i samme søm som fôret, så de finnes bare for løpegangene i `kanPosepynt`. Figurposene er maler. Ansiktene er motiver i `MOTIV` (`ansikt`), og `byttBase` tar dem bort.
- Figurer med eget omriss: `poseSide` gir formene `fisk`, `sitron` og `skraa`, `sidepynt` og `SIDEPYNT` delene i sidesømmene (alltid like på begge sider av midten), `noriMaal` stripen på onigirien og `kurvMaal` kurven utenpå. `poseTillegg` tegner dem på figuren.
- Wikien ligger i `wiki/`. `.github/workflows/wiki.yml` kopierer den til GitHub-wikien når den endres på main, så rett sidene her. `last-ned.html` er siden bak nedlastingsknappen.
- Snorepose med skjult fold: `poseFold` er folden, `poseLommer` lommene rundt innsiden.
- Brettede lommer: `brettListe` gir foldene, `brettVei` veien langs stoffet, `brettUt` omrisset og `brettedeDeler` ytterstoff og fôr hver for seg. Fôret tegnes da fra retten, speilvendt mot ytterstoffet.
- Skillevegger: `sideMaal` er trekkspillsiden, `veggdeler` veggene.
- `FORBEHOLD` er forbeholdet om manglende testing. Det vises før nedlasting (`medRaad`), i syveiledningen, i LES-MEG, under Base og Om, og står også i README, `wiki/Home.md` og `last-ned.html`. Endre alle stedene samlet når noe er prøvesydd.
- `utskriftRaad` er rådet om 100 % og kontrollruten. Det vises i Eksport, i boksen før nedlasting, på første side i PDF-en og i syveiledningen.
- Sidepanelet: hvert verktøy er en `details.boks` med eget ikon i `BOKSIKON`. `visBokser` skriver valget under overskriften og skjuler bokser med `data-felt` som ikke har synlige felt. Ikke legg bokser inni bokser.
- Base er åpen ved oppstart på alle skjermer. `huskOkt` og `hentOkt` (sessionStorage) gir panel, rulling og angreliste tilbake etter en ny lasting.
- Start: appen åpner alltid med et rent design uten sashiko og pynt, og ingen mal skal ha det (`tests/start.test.js`). Hvert design ligger for seg i localStorage (`LISTE` + id), og `rentDesign` hindrer at et urørt design lagres. `hentOkt` gir designet tilbake etter en ny lasting.
- `huskOkt` skriver også til localStorage. Er sessionStorage tom (ny fane), henter `hentOkt` den kopien når den er under to timer gammel (`OKTTID`) og designet var endret, og gir designet ny id. `fortsetter` sier at det er hentet slik.
- Alle bytter av modell skal gå gjennom `skift`, så et endret design blir liggende under «Mine design» (`tegnMine`). `uroert` er avtrykket rett etter byttet. Nettleseren kan slette designene, så appen skal si det.
- På telefon er `#bunnrad` knappene til Base, Detaljer og Eksport, og `.bolk` er skjult. `settKant` er kanten som kan dras, klassen `full` på `html` er fullskjerm, og `OMVISNING` er stegene i omvisningen.
- Lagt på Hjem-skjermen får `html` klassen `installert`. `#toppstripe` må være fast, dekkende og høyere enn 10 px, ellers gjør iOS toppen uklar. `plasserVerktoy` flytter det som brukes sjelden, til Visning på telefon. `lagSamling` og `lesSamling` er alle designene i én fil.
- Skjermen og utskriften er to tegninger: `tegning` er det som vises (`pakkSkjerm`, uten ark og kontrollrute når `vislag.ark` er av), og `trykk` det som skrives ut. Bruk `trykk` til alt som handler om ark. `plasser` gir lesbar størrelse på navn og mål (`stor`, `rom`) og skjuler liten tekst.
- `utenPynt` nullstiller sashiko, pyntesøm og motiv.
- Bruk `minstAv` og `storstAv`, aldri `Math.min.apply`: lange lister stopper appen, først i Safari.
- Mobil (under 760 px): mønsteret øverst og Base, Detaljer og Eksport under hverandre. `plasserKnapper` flytter PDF-knappen ut av menyen, og klassen `redigerer` på `html` holder forhåndsvisningen synlig. App-ikonene ligger som data-URI i hodet, fra Urtica OpenPlot.
- 3D (bare Erfaren): `figur3D` i kjernen bretter mønsteret til flater og linjer i rommet, `tegn3D` i appen tegner dem med dybdebuffer.
- Små modeller: basen `smaa`, og `base.smaa.slag` sier hvilken. Hver har egne mål i `base.smaa[slag]`, navnet i `SMAANAVN` og alt annet i `SMAA`: `bygg`, `steg`, og `flate` (figur og 3D, sett forfra) eller `kasse` (bokser uten lokk). `til` flytter punkter fra mønsteret til figuren. Modeller med glidelås har `laas` (lengden på åpningen), og `buet` når låsen må være myk. Delene får merkene med `medLaasvei` (start og slutt på sømlinjen, med klokken).
- Glidelås: `details.laas`. `laastype` gir typen som kan sys der låsen sitter, `laasBredde` det synlige (0 for usynlig, bruk den og ikke `synligBredde`), `laasTall` lengdene, `laasSteg` og `usynligSteg` teksten, `laasFot` trykkfoten. `leggTilLaasmerker` tegner merkene (`d.laas`, laget `layer-zipper`) langs kanten nærmest teksten «Glidelåsen sys langs denne kanten», så en ny base med glidelås trenger bare den teksten, `laasAapning` og `harHovedlaas`.
- Venstre og høyre i skjemaet gjelder den ferdige lommeboken sett forfra. Klaffen er speilvendt på mønsteret.
- Skål: `skaalMaal` gir omriss, brett og `par` (de to punktene som møtes) for alle formene, `skaalMaksRadius` største avrunding, `skaalRom` skålen i rommet, brukt av både figuren (`skaalFigur`) og 3D.
- Lukkinger på små modeller: `SMAALUKK`, `smaaLukking` (merker, deler og info), `smaaLukkeSteg` (teksten) og `smaaLukketegn` (figur og 3D). `details.lukning.inn`, `.side` og `.spenn` flytter lukkingen på alle baser (`kanFlytteLukking`). `teller` på et merke er det handlelisten teller.
- En base melder kanter som sys sammen i `par`. Er de mer enn 0,5 mm ulike, får brukeren et varsel.

## Tester

`node --test tests/*.test.js`. Regneeksemplene i `docs/plan.md` er fasit.
