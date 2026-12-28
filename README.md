# Caravan Ameland

Een kleine app waarmee de familie de caravan boekt, de boten, het weer en het getij bekijkt, briefjes achterlaat en foto's deelt.

Iedereen met de **familielink** ziet dezelfde gegevens. Inloggen hoeft niet: de lange code in de link is de sleutel. Zonder die code zijn de gegevens niet te lezen of te veranderen.

## Proefversie openen

Wil je iets uitproberen zonder de echte agenda te raken? Dubbelklik op `proefversie-starten.cmd`. Je browser opent vanzelf en alles wat je doet, blijft in die browser. Laat het zwarte venster open zolang je kijkt.

## Gegevens en veiligheid

- De gegevens staan in Cloud Firestore, onder `families/{code}`. Wie de code kent, kan boeken, aanpassen en verwijderen. Deel de familielink dus alleen in de familie.
- `firestore.rules` bepaalt wat mag. Verander je dat bestand, plak het dan ook in de Firebase-console bij Firestore Database, tabblad Rules, en kies Publish. Dat gaat niet vanzelf.
- Is de link uitgelekt? Maak dan in de console bij `families` een document met een nieuwe code en verplaats de gegevens.
- Een foto of briefje echt weghalen kan alleen in de console: bij `gastenboek` en `fotos` heeft een foto hetzelfde kenmerk.

## Online

De app staat op https://hazetom.github.io/ameland/. Elke wijziging op `main` wordt eerst getest en gaat daarna vanzelf online.

## Elk jaar bijwerken

Doe dit rond de jaarwisseling, zodra de nieuwe boottijden bekend zijn. In het voorbeeld ga je van 2027 naar 2028.

1. **Bestanden kopiëren.** Kopieer in de map `data` de bestanden `boten-2027.json` en `seizoen-2027.json` en noem ze `boten-2028.json` en `seizoen-2028.json`.
2. **Boottijden.** Neem in `boten-2028.json` de nieuwe dienstregeling van Wagenborg over. Pas ook `geldigVan`, `geldigTot` en de feestdagen aan. Bij `bron` staat waar de tijden vandaan komen.
3. **Seizoen.** Pas in `seizoen-2028.json` deze onderdelen aan:
   - de eerste en laatste dag dat de caravan open is
   - de schoolvakanties (rijksoverheid.nl), ook de zin bij `tekst`
   - de openingstijden. Kijk ze na bij de `bron`, zet de datum bij `openingstijdenNagekeken` en schrijf bij `status` het woord `gecontroleerd` als de tijden zeker zijn. Zolang er "nog controleren" staat, meldt de app dat
   - de evenementen. Is een datum bekend, vul die dan in bij `van` en `tot`
4. **Eb en vloed.** Open een opdrachtvenster in deze map en typ `npm run getij -- 2028`. Dat haalt de tijden op bij Rijkswaterstaat en maakt `data/getij-2028.json`.
5. **Jaar omzetten.** Verander in `src/kern/gegevens.ts` overal `2027` in `2028`. De boekingen van het nieuwe jaar komen vanzelf in een eigen document.
6. **Controleren.** Typ `npm run build`. Open daarna de app en kijk of de boten en het getij kloppen.

De tests in `tests` rekenen met de gegevens van 2027. Zet die mee om, anders geeft `npm test` fouten.

Schrijf datums altijd als `2028-04-01` en tijden als `07:15`.

## Voor wie aan de code werkt

| Opdracht | Wat het doet |
| --- | --- |
| `npm install` | Eenmalig: alles klaarzetten |
| `npm run proef` | De proefversie lokaal draaien |
| `npm run dev` | De app lokaal draaien. **Let op: met de echte gegevens** |
| `npm test` | De tests draaien |
| `npm run test:regels` | De beveiligingsregels testen met de Firebase-emulator. Heeft Java 25 nodig |
| `npm run build` | De app bouwen in `dist` |
| `npm run deelversie` | De proefversie als één los bestand in `dist-deel` |
| `npm run getij -- 2028` | Eb en vloed voor een jaar ophalen |

- `src/kern`: rekenregels voor boekingen, boten, getij, zon en weer
- `src/opslag`: waar de gegevens staan. `wolk.ts` is de gedeelde opslag, `proef.ts` de proefversie
- `src/schermen` en `src/onderdelen`: wat je ziet
- `data`: de gegevens per jaar

Deze repository is openbaar. Zet er nooit een adres, wachtwoord, echte naam of familiecode in.
