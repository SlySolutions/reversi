# SlyReversi

**Reversi tegen de computer, met hints die uitleggen waarom, een coach bij blunders en een analyse na afloop. In de browser.**
Eén HTML-bestand: geen account, geen cookies, geen analytics, en er wordt niets verstuurd. Te installeren als app en offline te gebruiken. Nederlands en Engels.

Nog niet live. Gepland adres: **https://slysolutions.nl/reversi/** (repository `SlySolutions/reversi`, alleen als Sly Solutions daartoe besluit).

*English: see [README.md](README.md). Ontwerpkeuzes: [docs/BESLISSINGEN.md](docs/BESLISSINGEN.md).*

## Het spel

Reversi op een bord van 8 x 8, met vier schijven gekruist in het midden. Donker begint. Je zet een schijf zo dat je in een rechte lijn (recht of schuin) schijven van de ander insluit tussen je nieuwe schijf en een eigen schijf; alle ingesloten schijven draaien om. Een zet moet minstens één schijf omdraaien. Kun je niet zetten, dan pas je (de pagina doet dat zelf en meldt het). Kan niemand meer zetten, dan is het spel uit en wint wie de meeste schijven heeft. Een klein bord van 6 x 6 met dezelfde regels is er om te leren.

## Wat het doet

- Tegen de computer in zes niveaus (Schijf, Rand, Wig, Hoek, Stabiel, Tempo), met twee spelers op één apparaat, of kijken hoe de computer tegen zichzelf speelt.
- Laten zien waar je kunt zetten, aan en uit (knop "Zetten", toets Z).
- Hint in vier stappen achter een schuif: het idee in woorden (waarom), het gebied, het veld, en de beste drie zetten met hun waarde op het bord. Een hint telt één keer per stand.
- Blundercoach: na een zet die ongeveer drie schijven of meer kost, vóór de computer antwoordt, zegt de coach waarom (geeft een hoek weg, zet naast een lege hoek, geeft de ander veel zetten, laat een gewonnen einde liggen) en wat beter was. Terugnemen of doorspelen.
- Evaluatiebalk naast het bord, in schijven; "=" betekent exact uitgerekend.
- Analyse na afloop: een lijn van het verloop, per speler het deel goede zetten, blunders en foutjes, de beste en de duurste zet met het betere alternatief; fouten gemarkeerd in de zettenlijst.
- De schijven draaien na elkaar om, vanaf de nieuwe schijf. Uit te zetten, en vanzelf uit als het apparaat om minder beweging vraagt.
- Terug, vooruit, begin, einde, pauze, opgeven. Een klok als optie (1, 3, 5 of 10 minuten elk).
- Delen: een link naar de stand of naar de uitslag, met de hele partij na de `#`.
- De regels en drie tips op de pagina zelf. Score per niveau en bord bewaard in de browser.
- Thema's: auto, licht, donker en nerd, in de stijl van slysolutions.nl. Geluid en coördinaten naar keuze.

### Nerd-modus

Schijven worden blokjes op een zwart bord met groene lijnen en draaien in drie stappen om. `eval.parts` laat de evaluatie van de stand per onderdeel zien (beweeglijkheid, buitenrand, hoeken, X- en C-velden, stabiele schijven, randen, schijven, pariteit) met het gewicht. `engine.log` toont elke zoektocht (diepte, waarde, knopen, tijd) en heeft een knop `perft(8)` die de zettenboom telt in de Worker. Geluid in 8-bit.

## De engine

Alles staat in `src/engine.js`, eigen werk zonder afhankelijkheden, één functie die in een Worker draait.

- **Bitborden** in twee helften van 32 bits per kleur (JavaScript heeft geen snelle 64-bits gehele getallen). Alle geldige zetten tegelijk met schuiven en maskers; de schijven die een zet omdraait, richting voor richting. Het bord van 6 x 6 gebruikt het deel linksboven van hetzelfde raster met een masker van geldige velden.
- **Zoeken**: alpha-beta (principal variation search) met stapsgewijs dieper zoeken en een tabel van bekende stellingen (twee controles van 32 bits per stelling). Zetten op volgorde: eerst de zet uit de tabel, dan de zetten die de ander de minste antwoorden laten, dan een gewicht per veld.
- **Evaluatie**: beweeglijkheid, schijven aan de buitenrand, hoeken, de X- en C-velden naast een lege hoek, stabiele schijven (gegroeid vanaf de randen en volle lijnen), randen, pariteit, en pas laat het aantal schijven. De gewichten schuiven mee van opening naar einde.
- **Exact einde**: vanaf 8 tot 14 lege velden (afhankelijk van het niveau) wordt het einde tot het laatste veld uitgerekend, met een tijdslimiet en gewoon zoeken als terugval.
- **Niveaus**: de zwakke kijken één tot drie zetten vooruit met ruis op de waarde en wat willekeurige zetten; de sterke rekenen op tijd. In proefpartijen wint het hogere niveau vrijwel altijd.

## Getest

- `python3 src/test_engine.py --deep` (in Chrome zonder venster, via `src/runjs.py`):
  - zettentellingen (perft) vanaf de beginstelling gelijk aan de gepubliceerde getallen tot diepte 11: 4, 12, 56, 244, 1396, 8200, 55092, 390216, 3005288, 24571284, 212258800 (bron: aartbik.com, "Perft for Reversi"; een pas telt als zet, een partij die eerder eindigt telt één keer);
  - een trage tweede uitvoering in Python, los geschreven (`src/reference.py`: een lijst van velden, elke richting stap voor stap), geeft dezelfde tellingen op 8 x 8 tot diepte 7 en op 6 x 6 tot diepte 8, en 300 willekeurige partijen (ruim 15.000 standen) geven bij elke stap dezelfde zetten en hetzelfde bord;
  - het exacte einde komt overeen met een volledige zoektocht tot het einde; de niveaus antwoorden op tijd.
- `python3 src/kit/check.py`: geen fouten, elk verzoek naar de eigen map, alle thema's op 375 pixels breed, beide talen, offline, de knop voor een nieuwe versie, en de eigen test (`src/check.js`): een partij tegen de computer in een Worker, geldige zetten aan en uit, de hint in vier stappen, terug en vooruit, de coach na een blunder (vanuit een stand met een bekende slechte zet) en terugnemen vanuit de coach, het kleine bord, de deellink, acht willekeurige partijen tot het einde via de pagina (elk nagespeeld door een tweede engine en teruggeladen uit de uitslaglink) en de analyse.

Niet getest: spelen met een vinger op een echte telefoon (alleen knoppen, getest in een venster van telefoonmaat).

## Bouwen

```
python3 src/make_icon.py --sheet     # pictogrammen (B, gekozen), docs/icon-sheet.png; --choices voor de drie voorstellen
python3 src/make_og.py               # site/reversi/og-image.png, 1200 x 630
python3 src/build.py                 # site/reversi/index.html, sw.js, manifest.webmanifest, .htaccess
python3 src/kit/check.py --shots docs/shots
python3 src/test_engine.py           # met --deep ook perft 9 tot 11
python3 src/make_design.py           # docs/design.png: de pagina in drie thema's, pictogrammen en deelafbeelding
```

Nodig: Python 3, Pillow (pictogrammen en afbeeldingen) en Chrome of Chromium (controles). In een container: `CHROME_NO_SANDBOX=1`.

## Licentie

CC BY-NC-SA 4.0, zie [LICENSE](LICENSE) en [NOTICE](NOTICE); naam en logo uitgezonderd. Lettertypen: Manrope en Space Mono (SIL Open Font License 1.1).
