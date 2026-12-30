# Selbst fliegen (Raumschiff-Modus)

Stand: 30.12.2026. Fliegen, Cockpit, Anzeige und Ton sind umgesetzt. Wie es funktioniert, steht in `CLAUDE.md` unter „Selbst fliegen“, die Tasten dort unter „Bedienung“.

## Entschieden

- Vorerst nur frei erkunden, keine Aufgaben, kein Sammeln.
- Erste Version nur im Sonnensystem.
- Das Schiff fliegt, wohin die Nase zeigt, und bremst von selbst.
- **Maßstab:** immer „Alles 1:1“ mit echter Schiffsgröße. Im Standardmaßstab war das Schiff neben der ISS viel zu groß und Saturn von der Erde aus riesig.
- **ISS und Hubble** sind von weitem vergrößert und schrumpfen beim Anflug auf die echte Größe. Zeigt die Nase darauf, fliegt das Schiff mit ihnen mit. Vom Start bis zur ISS dauert es so rund 20 s.
- **Ziel markieren:** Fadenkreuz auf ein Objekt (wird orange), Taste 2 markiert es oder hebt es auf. Mit Gas dreht das Schiff von selbst dorthin.
- **Reisezeiten** bleiben, wie sie sind.
- **Steuerung wie im Flugsimulator:** Der rechte Stick rollt und bewegt das Höhenruder, er dreht nicht die Kamera. Umsehen geht mit der Maus.
- Ansicht von hinten und Cockpit, umschaltbar mit Taste 4.
- Planeten, Monde und Satelliten bewegen sich während des Flugs sichtbar.
- Ton: leiser Düsenklang, kein Brummen. Ohne Schub ist der Antrieb aus.

## Gemessene Reisezeiten

Je von 1 Radius über der Oberfläche bis 1 Radius über dem Ziel, auf geradem Weg:

| Strecke | Vollgas | Turbo |
|---|---|---|
| Erde–Mars | 12,5 s | 8,0 s |
| Erde–Jupiter | 12,8 s | 8,6 s |
| Erde–Saturn | 14,4 s | 9,5 s |
| Erde–Neptun | 17,7 s | 11,4 s |

## Noch offen

1. **Pfeil am Rand** zum markierten Ziel, wenn es nicht im Bild ist.
2. **Sternenstaub**, der vorbeizieht, damit man das Tempo auch im leeren Raum spürt.
3. **Pause** mit Übersicht der Tasten.

**Später:**

- Smartphone: braucht eigene Knöpfe am Bildschirm. Bis dahin erscheint der Eintrag dort nur mit Controller.
- Landestellen im Flug, dafür brauchen sie Modelle in echter Größe.
- Milchstraße und weiter: Es fehlen die Übergänge zwischen den Ebenen im Flug.
- Aufgaben, Logbuch, Rennen.
