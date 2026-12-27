# Sonnensystem live

Weltraumsimulator für den Browser. Stand: 27.12.2026, erste lauffähige Version.

## Anforderungen

- Läuft komplett im Browser, die gesamte Berechnung am Client. Kein Backend. Später höchstens ein kleiner Server, der die Dateien ausliefert.
- Fokus: unser Sonnensystem.
- 3D- und 2D-Ansicht, Zoom, Play/Pause, Geschwindigkeit änderbar.
- Maßstab umschaltbar: 1:1 oder logarithmisch, damit die Bahnen gut sichtbar sind.
- Zeitreise: Wie hat es an einem bestimmten Datum ausgesehen?
- Total einfach zu bedienen, am PC und am Smartphone.
- Top Aussehen.
- Architektur: schnell zu bauen, einfach zu ändern, ohne große Tests, wenig Token-Verbrauch. Frameworks sind erlaubt, wenn sie dabei helfen.
- Oberfläche auf Deutsch.

## Starten

`index.html` per Doppelklick öffnen. Kein Server, kein Build, kein npm nötig.

`python3 build.py` packt alles in eine einzelne Datei `Sonnensystem.html` zum Weitergeben.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Gesamte App: CSS, HTML, Logik, Shader. **Nur diese Datei bearbeiten.** |
| `three.min.js` | Three.js 0.160.0 (klassisches Script, globales `THREE`) |
| `astronomy.js` | Astronomy Engine (globales `Astronomy`) |
| `textures.js` | Erde bei Tag und Nacht (NASA) als data-URIs in `window.TEX` |
| `build.py` | Erzeugt die Einzeldatei |

Die drei JS-Dateien nicht komplett einlesen: groß, minifiziert, kosten nur Tokens.

Bewusst so: klassische Scripts und eingebettete Texturen, weil Module und Bilddateien bei `file://` vom Browser blockiert werden. Three.js meldet in der Konsole, dass `three.min.js` veraltet ist. Das ist harmlos, solange die Version bei 0.160 bleibt; neuere Versionen gibt es nur noch als Module.

## Aufbau von `index.html`

Das Script ist in nummerierte Abschnitte geteilt:

1. **Daten:** `B` (Himmelskörper), `EV` (große Momente), `RATE` (Geschwindigkeiten)
2. **Zustand und Mathematik:** `S` (Zustand), `helio()`, `kepler()`, `place()`, `size()`
3. **Szene:** Renderer, Shader, Bahnen, Ringe, Sterne, Asteroiden, Kometenschweif, Lichtpuls
4. **Kamera und Flug:** `goto()`, `setScale()`, `setDim()`
5. **Jedes Bild:** `update()` rechnet Positionen, `frame()` zeichnet, `labels()` setzt Beschriftungen
6. **Bedienung:** Infokarte, Zeitreise-Dialog, Maus, Finger, Tastatur
7. **Start**

### Grundprinzipien

- **Position ist eine reine Funktion der Zeit.** `helio(b, ms)` liefert die Position in AE für jeden Zeitpunkt. Es wird nichts schrittweise simuliert, darum sind Zeitsprünge und Rückwärtslauf sofort möglich.
- **Zwei Positionen je Körper:** `b.au` ist echt (AE, für Anzeigen), `b.pos` ist die Darstellung nach dem Maßstab.
- **Drei animierte Regler steuern die Darstellung:** `K` (1 = logarithmisch, 0 = linear), `G` (1 = Körper vergrößert, 0 = echte Größe), `F` (1 = flach für 2D).
- **Maßstab doppelt vorhanden:** `sc()`/`place()` in JS und `pl()` im GLSL-Text `SCALE`. Beide immer gemeinsam ändern, sonst passen Bahnen und Planeten nicht zusammen.
- **Kameraziel liegt im Ursprung.** Alles wird relativ dazu verschoben (`org`), damit es auch im Maßstab „Alles 1:1“ nicht zittert.
- **Achsen:** Ekliptik ist die x-z-Ebene, y zeigt nach oben. `ecl()` rechnet Astronomy-Engine-Vektoren um.

## Was die App kann

- **Maßstab:** „Übersicht“ (logarithmisch, Körper vergrößert), „Abstände 1:1“ (linear, Körper vergrößert), „Alles 1:1“ (Abstände und Größen echt).
- **2D:** Draufsicht mit Entfernungsringen von 1 bis 30 AE.
- **Zeit:** Regler von Echtzeit bis 5 Jahre pro Sekunde, vorwärts und rückwärts. „Jetzt“ springt zur aktuellen Zeit in Echtzeit. Zeitraum 1600 bis 2399.
- **Zeitreise-Dialog** (Tipp aufs Datum): freies Datum, berechnete nächste Ereignisse (Vollmond, Finsternisse, Oppositionen) und feste große Momente. Ein Sprung hält die Zeit an.
- **Infokarte:** Abstände, Lichtlaufzeit, Tempo, Sichtbarkeit von der Erde, Durchmesser, Sprung zur nächsten Erdnähe.
- **Lichtpuls:** Lichtblitz ab der Sonne mit echter Lichtgeschwindigkeit, meldet die Ankunft bei jedem Planeten.

| Aktion | PC | Smartphone |
|---|---|---|
| Drehen (in 2D: verschieben) | Ziehen | Ein Finger |
| Zoomen | Mausrad, `+` `-` | Zwei Finger |
| Verschieben in 3D | Rechte Maustaste oder Umschalt + Ziehen | Zwei Finger |
| Hinfliegen | Klick auf Körper oder Namen | Antippen |
| Play/Pause | Leertaste | Knopf |
| Tempo | Pfeil links/rechts | Regler |
| Gesamtansicht | `Esc` | „Alle“ |

## Typische Änderungen

- **Neuer Himmelskörper:** eine Zeile in `B`. Mit `el: [a, e, i, Knoten, Perihelargument, Perihelzeit]` läuft er auf einer Kepler-Bahn, `P` ist die Umlaufzeit in Tagen. Ohne `el` muss `id` ein Name aus Astronomy Engine sein.
- **Neuer Mond:** braucht zusätzlich eine Positionsquelle in `update()`. Dort gibt es bisher nur Erdmond und Jupitermonde.
- **Neues historisches Ereignis:** eine Zeile in `EV`. Leerer Fokus zeigt das ganze System.
- **Farben der Oberfläche:** CSS-Variablen in `:root`.

## Genauigkeit und Grenzen

- Planeten, Erdmond und Jupitermonde: berechnet mit Astronomy Engine.
- Pluto, Ceres, Halley: feste Kepler-Bahnen ohne Störungen, weit weg vom Referenzdatum ungenauer.
- Bahnlinien: ein Umlauf ab dem Jahr 2000, als Linienzug. Ganz nah im 1:1-Maßstab kann ein Planet leicht neben der Linie liegen.
- Achsdrehung: exakt bis 6 Stunden pro Sekunde, darüber absichtlich verlangsamt, damit nichts flackert.
- In der Übersicht sind auch die Mondabstände angepasst. Finsternisse sind dort nicht maßstabsgetreu.
- Sterne, Asteroiden und alle Oberflächen außer der Erde sind illustrativ. Es gibt keine echten Sternbilder.
- Beim Nahblick auf einen Planeten werden die anderen Planeten kleiner gezeichnet.

## Testen

Bisher mit Screenshots in Chrome bei 1280×760 und 390×800 geprüft. **Noch offen: echtes Smartphone, Safari, Firefox, flüssige Bildrate auf schwächeren Geräten.**

In der Konsole steht `SIM` bereit, zum Beispiel:

```js
SIM.goto('Saturn', {card: 1})
SIM.setScale(2)                        // 0 Übersicht, 1 Abstände 1:1, 2 Alles 1:1
SIM.setDim(2)                          // 2 oder 3
SIM.jump(Date.parse('1986-02-09'), 'Halley')
```

## Ideen für den Ausbau

Vorschläge, noch nicht entschieden:

1. **Himmel über mir:** Was steht heute Abend über dem eigenen Ort, mit echten Sternbildern. Braucht einen Sternkatalog; Horizontkoordinaten liefert Astronomy Engine (`Horizon`).
2. **Raumsonden:** Voyager, Cassini und andere auf ihren Flugrouten. Braucht Bahndaten.
3. **Geführte Touren:** Abfolge aus `goto`, `jump` und Texten.
4. **Was wäre, wenn:** Sonne halbieren, Planeten einwerfen. Braucht als einziger Punkt eine schrittweise Schwerkraft-Simulation, am besten als eigener Modus neben `helio()`.
