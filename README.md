# Universe Simulator

Ein Weltraumsimulator für den Browser: von den Planeten bis zum Rand des beobachtbaren Universums, stufenlos mit dem Mausrad oder zwei Fingern.

*A space simulator that runs in the browser, from the planets to the edge of the observable universe. The user interface is in German, the code in English.*

![Sonnensystem mit Infokarte zu Saturn](Docs/images/solar-system.jpg)

| Milchstraße | Kosmisches Netz |
|---|---|
| ![Milchstraße von außen](Docs/images/milky-way.jpg) | ![Galaxien im kosmischen Netz](Docs/images/cosmic-web.jpg) |

## Was es kann

- **Fließend zoomen:** Sonnensystem, Alpha Centauri, Milchstraße, Lokale Gruppe, nahes Universum, kosmisches Netz und beobachtbares Universum
- **Zeitreise:** Datum wählen, vor- und zurücklaufen lassen, Tempo ändern
- **Umsehen:** in 3D und 2D, von einem Planeten aus oder als eigener Sternenhimmel am gewählten Ort
- **Reisen:** fertige Reisen oder eine eigene Route
- **Mitfliegen:** mit Voyager 1 und 2 oder selbst mit einem Raumschiff
- **Von Menschen Gebautes:** ISS, Hubble und Landestellen auf Mond und Mars

## Wissenschaftlich oder illustrativ?

Beides. Die Orte von Planeten, Sternen und Galaxien beruhen auf veröffentlichten Messungen und Berechnungen, teils gerundet oder vereinfacht. Farben, Helligkeit und viele Formen sind für die Darstellung gewählt.

Wo Messungen fehlen, ist ergänzt, zum Beispiel bei Asteroiden und Teilen des kosmischen Netzes. In der Standardansicht des Sonnensystems sind Größen und Abstände angepasst, „Alles 1:1“ zeigt die echten Verhältnisse. Die Seite ersetzt keine Fachquelle. Einzelheiten stehen in [CLAUDE.md](CLAUDE.md) unter „Genauigkeit und Grenzen“.

## Starten

Voraussetzung ist [Node.js](https://nodejs.org) ab Version 22.12.

```powershell
cd src/UniverseSimulator.Core
npm install
npm run dev
```

Danach http://localhost:5173 öffnen. Unter Windows genügt ein Doppelklick auf `start.cmd`.

`npm run build` erzeugt in `dist/` die fertige Seite für einen beliebigen Webserver.

Für die Android-App muss in `src/android/local.properties` die Adresse des eigenen Servers stehen, zum Beispiel `siteUrl=https://example.org/universesimulator/`.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/UniverseSimulator.Core/` | die Webseite: TypeScript, Three.js, Vite |
| `src/server/` | kleiner Webserver (ASP.NET Core), liefert nur die Dateien aus |
| `src/android/` | Android-App (Kotlin), zeigt die Seite und speichert sie für unterwegs |
| `Docs/` | Pläne und Bilder |

## Wie es entstanden ist

Das Projekt entstand ab Dezember 2026 mit [Claude Code](https://claude.com/claude-code) von Anthropic. Ideen, Vorgaben und Entscheidungen stammen von Andreas Maier, den Code hat Claude geschrieben. Die Arbeitsanweisungen an Claude stehen in [CLAUDE.md](CLAUDE.md) und beschreiben zugleich, wie alles funktioniert.

## Quellen

Vielen Dank an alle, die ihre Daten, Bilder und Programme frei bereitstellen:

| Verwendet für | Quelle | Bedingungen |
|---|---|---|
| Bilder von Planeten und Mond | [Solar System Scope](https://www.solarsystemscope.com/textures/), verkleinert und angepasst | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Sterne | [HYG 4.4](https://codeberg.org/astronexus/hyg) von David Nash, astronexus.com, Auszug | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Sternbilder | [d3-celestial](https://github.com/ofrohn/d3-celestial) von Olaf Frohn, gekürzt | [BSD](src/UniverseSimulator.Core/public/licenses/d3-celestial.txt) |
| Offene Sternhaufen | [Hunt & Reffert 2023](https://doi.org/10.26093/cds/vizier/bc-n1/lbbe), Daten von ESA/Gaia/DPAC | [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/), **nicht kommerziell** |
| Entfernungen von Galaxien | [Cosmicflows-4](https://doi.org/10.3847/1538-4357/ac94d8), Tully u. a. 2023 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), Tabellen laut VizieR **nicht kommerziell** |
| Galaxien und Quasare | [Sloan Digital Sky Survey](https://www.sdss.org), DR18 | [gemeinfrei, mit Danksagung](src/UniverseSimulator.Core/public/licenses/sdss.txt) |
| Hintergrundstrahlung | [ESA und die Planck-Kollaboration](https://www.esa.int/ESA_Multimedia/Images/2013/03/Planck_CMB) | [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/) |
| Bahnen von Voyager, ISS und Hubble | [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | keine Lizenz angegeben, frei zugänglich |
| Positionen der Planeten | [Astronomy Engine](https://github.com/cosinekitty/astronomy) von Don Cross | [MIT](src/UniverseSimulator.Core/public/licenses/astronomy-engine.txt) |
| 3D-Darstellung | [three.js](https://threejs.org) | [MIT](src/UniverseSimulator.Core/public/licenses/three.txt) |
| Schrift | [Saira](https://fontsource.org/fonts/saira-semi-condensed) | [SIL OFL](src/UniverseSimulator.Core/public/licenses/saira.txt) |

Die vollständige Liste mit allen Studien und Hinweisen steht in [credits.ts](src/UniverseSimulator.Core/src/credits.ts) und in der Seite selbst unter „Quellen & Lizenzen“ (Knopf „i“). Die Bedingungen je Datei stehen in [DATA-LICENSES.md](src/UniverseSimulator.Core/src/levels/shared/DATA-LICENSES.md).

## Lizenz und Mitarbeit

Der eigene Code und die eigenen Texte sind **nicht** frei lizenziert: Ansehen ist erwünscht, alle Rechte bleiben vorbehalten. Einzelheiten stehen in [LICENSE.md](LICENSE.md). Daten, Bilder und Programme anderer behalten ihre eigenen Lizenzen.

Das Repository ist zum Ansehen gedacht. Issues und Pull Requests sind abgeschaltet.
