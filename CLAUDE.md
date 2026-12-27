# Universe Simulator

Weltraumsimulator für den Browser. Heute: das Sonnensystem. Ziel: von Planeten-Details über die Milchstraße bis zu den größten bekannten Strukturen.

## Anforderungen

- Läuft komplett im Browser, kein Backend. Später liefert ein kleiner Webserver die Dateien aus.
- Total einfach zu bedienen, am PC und am Smartphone. Top Aussehen. Flüssig.
- 3D und 2D, Zoom, Play/Pause, Geschwindigkeit, Zeitreise, Maßstab umschaltbar.
- Einfach zu ändern, ohne große Tests, wenig Token-Verbrauch.
- Nur kostenlose Bausteine, Daten und Bilder.
- Oberfläche auf Deutsch, Code auf Englisch.

## Starten

| Befehl | Zweck |
|---|---|
| `.\start.ps1` | startet alles und öffnet den Browser |
| `npm install` | einmalig, erledigt `start.ps1` bei Bedarf selbst |
| `npm run dev` | Entwickeln, http://localhost:5173 |
| `npm run build` | Typprüfung und fertige Seite in `dist/`, läuft in jedem Ordner eines Webservers |
| `npm run preview` | `dist/` ansehen, http://localhost:4173 |

Vite, TypeScript, Three.js, Astronomy Engine. Kein UI-Framework. Ein Start per Doppelklick auf `index.html` geht nicht.

## Aufbau

| Ort | Inhalt |
|---|---|
| `src/main.ts` | Start, lädt die innerste Ebene |
| `src/app.ts` | verbindet Engine, Ebene und Oberfläche; Bildschleife |
| `src/engine/` | Kamera, Zeit, Eingabe, Beschriftungen, Schnittstelle `level.ts` |
| `src/ui/` | Leisten, Infokarte, Zeitreise-Dialog, CSS |
| `src/levels/registry.ts` | Liste der Ebenen von innen nach außen |
| `src/levels/solar-system/` | das Sonnensystem: Daten, Bahnen, Maßstab, sichtbare Objekte, Shader |
| `sonnensystem/` | erste Version als eine Datei, nur Referenz, nicht bearbeiten |

**Regel:** `engine/` und `ui/` importieren nichts aus `levels/` und kennen keine Planeten. Was die Oberfläche zeigt, liefert die Ebene über `Level`.

### Grundprinzipien

- **Position ist eine reine Funktion der Zeit.** Nichts wird schrittweise simuliert, darum sind Zeitsprünge und Rückwärtslauf sofort möglich.
- **Zwei Positionen je Körper:** `au` ist echt (für Anzeigen), `position` ist die Darstellung nach dem Maßstab.
- **Drei animierte Regler** in `DisplayScale`: `logAmount` (1 = logarithmisch), `enlargement` (1 = Körper vergrößert), `flatness` (1 = 2D).
- **Maßstab doppelt vorhanden:** `distance()`/`place()` und `SCALE_GLSL` in `display-scale.ts`. Immer gemeinsam ändern.
- **Kameraziel liegt im Ursprung.** Alles wird um `origin` verschoben, damit „Alles 1:1“ nicht zittert.
- **Achsen:** Ekliptik ist die x-z-Ebene, y zeigt nach oben.

## Typische Änderungen

- **Himmelskörper:** Eintrag in `data/bodies.ts`. `orbit.source` sagt, woher die Position kommt. Monde nach ihrem Planeten.
- **Neue Art von Bahn (z. B. Saturnmonde):** neue `source` in `bodies.ts`, Rechnung in `ephemeris.ts`.
- **Großer Moment:** Zeile in `data/moments.ts`. Leeres Ziel zeigt das ganze System.
- **Neues sichtbares Ding:** Datei in `objects/`, in `index.ts` der Ebene anlegen und in `updateObjects` nachführen.
- **Neue Ebene:** Ordner unter `levels/` mit einer Funktion, die ein `Level` liefert, plus Eintrag in `registry.ts`. **Der Wechsel zwischen Ebenen fehlt noch:** `startApp` bekommt genau eine Ebene. Er kommt mit der zweiten.
- **Farben der Oberfläche:** CSS-Variablen in `ui/styles.css`.

## Bedienung

| Aktion | PC | Smartphone |
|---|---|---|
| Drehen (in 2D: verschieben) | Ziehen | Ein Finger |
| Zoomen | Mausrad, `+` `-` | Zwei Finger |
| Verschieben in 3D | Rechte Maustaste oder Umschalt + Ziehen | Zwei Finger |
| Hinfliegen | Klick auf Körper oder Namen | Antippen |
| Play/Pause | Leertaste | Knopf |
| Tempo | Pfeil links/rechts | Regler |
| Gesamtansicht | `Esc` | „Alle“ |

## Genauigkeit und Grenzen

- Planeten, Erdmond und Jupitermonde: Astronomy Engine, Zeitraum 1600 bis 2399.
- Pluto, Ceres, Halley: feste Kepler-Bahnen ohne Störungen.
- Achsdrehung: exakt bis 6 Stunden pro Sekunde, darüber absichtlich verlangsamt.
- In der Übersicht sind auch die Mondabstände angepasst, Finsternisse dort nicht maßstabsgetreu.
- Sterne, Asteroiden und alle Oberflächen außer der Erde sind illustrativ.

## Testen

In der Konsole steht `SIM` bereit:

```js
SIM.goTo('Saturn', { card: true })
SIM.setScaleMode(2)                    // 0 Übersicht, 1 Abstände 1:1, 2 Alles 1:1
SIM.setDimension(2)                    // 2 oder 3
SIM.jumpTo(Date.parse('1986-02-09'), 'Halley')
```

**Noch offen:** echtes Smartphone, Safari, Firefox, Bildrate auf schwächeren Geräten.

## Ausbau

Gewünscht:

1. Wechsel zwischen den Ebenen, dann Milchstraße, Lokale Gruppe, Superhaufen, kosmisches Netz mit den bekanntesten Megastrukturen.
2. Details zu Planeten (Umsetzung frei wählbar).
3. Hintergrundmusik, kostenlos.

Ideen, nicht entschieden: Himmel über dem eigenen Ort mit echten Sternbildern, Raumsonden auf ihren Routen, geführte Touren, „Was wäre, wenn“ mit Schwerkraft-Simulation.
