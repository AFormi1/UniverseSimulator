# Umbauplan: von einer Datei zur erweiterbaren Struktur

Stand: 27.12.2026

## Ziel

`sonnensystem/index.html` (eine Datei, Sonnensystem fest verdrahtet) wird in eine Struktur zerlegt, in der weitere **Ebenen** dazukommen können: Milchstraße, Lokale Gruppe, Superhaufen, kosmisches Netz, sowie Details zu einzelnen Planeten.

**In diesem Schritt nur Umbau.** Aussehen, Bedienung, Texte und Zahlen bleiben gleich. Keine neue Ebene, keine Musik, keine leeren Platzhalter, kein ungenutzter Code.

Der Ordner `sonnensystem/` bleibt unverändert als Referenz liegen (es gibt kein Git).

## Technik

- Vite, TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`), kein UI-Framework.
- `three` (aktuell) mit `@types/three`, `astronomy-engine` und `@fontsource/saira-semi-condensed` (400, 500, 600) aus npm. Damit entfällt der Abruf bei Google Fonts.
- Vite-Option `base: './'`, damit `dist/` in jedem Unterordner eines Webservers läuft.
- Ebenen werden per `import()` geladen: eigener Chunk je Ebene.
- Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `preview`.
- `.gitignore`: `node_modules`, `dist`. `.claude/launch.json` mit Konfiguration `universe` (`npm run dev`, Port 5173).

## Ordner

```
index.html                    nur Markup
src/
  main.ts                     Start: Ebene laden, App verbinden, window.SIM
  app.ts                      verbindet Engine, aktive Ebene und Oberfläche; Bildschleife; goTo, setScaleMode, setDimension, jumpTo
  engine/                     kennt KEINE Ebene und keine Planeten
    level.ts                  Schnittstelle Level und zugehörige Typen
    state.ts                  AppState
    clock.ts                  RATES, Zeitfortschritt, Drehzeit (spin)
    renderer.ts               WebGLRenderer, Größe
    camera-rig.ts             Kamera, Flug, Überblendung, Zoom, Verschieben
    shared-uniforms.ts        time, px, org
    materials.ts              Helfer: createMaterial, addObject, createGeometry, GLOW_OPTIONS
    labels.ts                 Beschriftungen ohne Überlappung
    pointer-input.ts          Maus, Finger, Rad
    math.ts                   mix, DEG_TO_RAD, gaussianRandom
    shaders/noise.glsl
  ui/
    styles.css
    dom.ts                    query-Helfer
    format.ts                 formatNumber, formatDistance, formatDuration, Datumsformate
    toast.ts  top-bar.ts  info-card.ts  dock.ts  time-dialog.ts  keyboard.ts
  levels/
    registry.ts               Liste der Ebenen von innen nach außen: { id, name, load }
    solar-system/
      index.ts                createSolarSystem(): Level
      data/bodies.ts          Himmelskörper
      data/moments.ts         große Momente
      ephemeris.ts            Position als reine Funktion der Zeit
      display-scale.ts        K, G, F, sc, place, size UND der GLSL-Text dazu
      facts.ts                Zeilen der Infokarte, nächste Erdnähe
      upcoming-moments.ts     Vollmond, Finsternisse, Oppositionen
      objects/                je Datei ein sichtbares Ding:
        body-mesh.ts  orbit-line.ts  planet-ring.ts  sun-halo.ts  star-field.ts
        asteroid-belts.ts  comet-tail.ts  distance-rings.ts  light-pulse.ts
      shaders/*.glsl
      textures/earth-day.jpg, earth-night.jpg
```

Dateien dürfen zusammengelegt oder getrennt werden, wenn es beim Umsetzen klar besser ist. Die Regel **engine und ui importieren nichts aus levels/** gilt immer.

## Schnittstelle einer Ebene

Richtwert, Details beim Umsetzen anpassen, aber nichts aufnehmen, was heute niemand nutzt:

```ts
interface FocusTarget { id: string; name: string; color: string; description: string }

interface Level {
  id: string; name: string;
  scene: THREE.Scene;
  targets: readonly FocusTarget[];        // Leiste unten, anklickbar, anfliegbar
  homeTargetId: string;                   // Ziel der Gesamtansicht ("Alle")
  scaleModes: readonly string[];          // Beschriftung der Maßstab-Knöpfe
  timeRange: { minMs: number; maxMs: number };
  moments: readonly Moment[];             // { timeMs, title, targetId }
  timeNote: string;                       // Hinweis im Zeitreise-Dialog
  action: LevelAction;                    // Lichtpuls-Knopf: label, title, run()
  findUpcomingMoments(timeMs: number): Moment[];

  updatePositions(timeMs: number): void;
  positionOf(targetId: string): THREE.Vector3;   // Darstellung, nicht relativ zur Kamera
  radiusOf(targetId: string): number;
  overviewPose / closeUpPose               // Abstand und Winkel zum Anfliegen
  createScaleTransition(mode: number): (progress: number) => void;
  createFlattenTransition(isFlat: boolean): (progress: number) => void;
  updateObjects(frame: LevelFrame): void;        // Meshes setzen, vor dem Zeichnen
  labels ...                                     // was, wo, Breite, sichtbar, anklickbar
  factsOf(targetId: string, timeMs: number): Fact[];
  shortcutOf(targetId: string, timeMs: number): TimeShortcut | null;  // "Nächste Erdnähe"
}
```

Oberfläche und Engine bauen Knöpfe, Leiste, Karte und Dialog ausschließlich aus diesen Angaben.

## Daten der Himmelskörper

Die kurzen Felder bekommen sprechende Namen (`km` → `radiusKm`, `mag` → `overviewSize`, `P` → `periodDays`, `k` → `surface` als Text-Typ, `md` → `moonDistance` ...).

Die Positionsquelle steht in den Daten statt als Sonderfall im Code:

```ts
orbit:
  | { source: 'fixed' }                          // Sonne
  | { source: 'planet' }                         // Astronomy Engine HelioVector
  | { source: 'kepler', elements: {...} }        // Pluto, Ceres, Halley
  | { source: 'earth-moon' }                     // GeoMoon
  | { source: 'jupiter-moon', moon: 'io' | ... } // JupiterMoons, je Zeitpunkt nur einmal berechnen
```

Alle bisherigen Abfragen auf feste IDs (`b.id=='Halley'`, `b.id=='Venus'` für den Artikel „die“ usw.) werden zu Daten oder Eigenschaften, soweit sinnvoll. Die `id`-Werte selbst bleiben gleich.

## Muss erhalten bleiben

1. Position ist eine reine Funktion der Zeit, nichts wird schrittweise simuliert.
2. `K`, `G`, `F` werden animiert. JS-Formel und GLSL-Formel des Maßstabs stehen in derselben Datei.
3. Kameraziel im Ursprung (`org`), sonst zittert „Alles 1:1“. Subtraktion in JS mit doppelter Genauigkeit.
4. Reihenfolge je Bild: Zeit → Überblendung → Positionen → Flug/Kamera → Uniforms → Meshes → Zeichnen → Beschriftungen → alle 120 ms Karte und Datum.
5. `setScaleMode` und `setDimension` schließen laufende Flüge und Überblendungen zuerst ab (`land()`, `fin()`).
6. Shader-Rechnung unverändert übernehmen, nur lesbar formatieren. `outputColorSpace = LinearSRGBColorSpace`, Farben mit `setStyle(x, LinearSRGBColorSpace)`.
7. `prefers-reduced-motion`, Tastatur, Touch, `aria-*`, Verhalten unter 700 px Breite.
8. Halley: ungleichmäßige Punkte der Bahnlinie rund um das Perihel.
9. `window.SIM` mit `state`, `camera` (Abstand, Winkel), `goTo`, `setScaleMode`, `setDimension`, `jumpTo`, `frame`, `renderer`.

Entfällt: `window.claude.hot`, `<meta name="claude:search">`, `build.py`, Einzeldatei.

## Fertig heißt

- `npm run build` ohne Fehler und Warnungen von TypeScript.
- Keine Konsolenfehler; Beschriftungen stehen bei gleichem Zeitpunkt, Fokus, Maßstab und Fenster an denselben Stellen wie im Original (Vite liefert das Original unter `/sonnensystem/index.html` mit aus).
