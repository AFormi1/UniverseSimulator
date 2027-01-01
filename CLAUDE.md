# Universe Simulator

Weltraumsimulator für den Browser. Heute: das Sonnensystem, Alpha Centauri, eine erste Version der Milchstraße, die Lokale Gruppe mit Andromeda das nahe Universum mit Laniakea, das kosmische Netz und das beobachtbare Universum. Ziel: von Planeten-Details bis zum Rand dessen, was man sehen kann.

## Anforderungen

- Läuft komplett im Browser, kein Backend. Ein kleiner Webserver (`src/server/`) liefert nur die Dateien aus. Dazu gibt es eine Android-App, die diese Seite vom Server lädt.
- Total einfach zu bedienen, am PC und am Smartphone. Top Aussehen. Flüssig.
- 3D und 2D, Zoom, Play/Pause, Geschwindigkeit, Zeitreise, Maßstab umschaltbar.
- Einfach zu ändern, ohne große Tests, wenig Token-Verbrauch.
- Nur kostenlose Bausteine, Daten und Bilder.
- Oberfläche auf Deutsch, Code auf Englisch.

### Quellen nennen (immer, ohne Nachfrage)

Kommen Daten, Bilder, Musik, Schriften oder Programme anderer dazu, gehört die Nennung zur selben Änderung. Andreas muss nicht daran erinnern.

1. **Vorher die Bedingungen lesen**, an der Quelle selbst. Ist die Nutzung nicht erlaubt oder unklar, nicht einbauen, sondern nachfragen.
2. **Eintrag in `Core/src/credits.ts`** (Seite „Quellen & Lizenzen“, Knopf „i“), so wie die Lizenz es verlangt: Urheber, Link, Lizenz, Hinweis auf Änderungen, vorgeschriebener Wortlaut.
3. **Lizenztext** nach `Core/public/licenses/`, wenn er mitgeliefert werden muss. **Datendateien** zusätzlich in `Core/src/levels/shared/DATA-LICENSES.md`.
4. **Einschränkungen** (z. B. nicht kommerziell) unter „Genauigkeit und Grenzen“ festhalten.
5. **Wichtige Quellen** auch in der Tabelle im `README.md` nennen.
6. Fällt eine Quelle weg, auch ihre Einträge entfernen.

## Starten

Befehle mit `npm` und `node` in `src/UniverseSimulator.Core/` ausführen, alle anderen im Hauptordner. In dieser Datei heißt der Ordner kurz `Core/`.

| Befehl | Zweck |
|---|---|
| `start.cmd` (Doppelklick) oder `.\start.ps1` | startet alles und öffnet den Browser, auch wenn der Server schon läuft |
| `npm install` | einmalig, erledigt `start.ps1` bei Bedarf selbst |
| `npm run dev` | Entwickeln, http://localhost:5173 |
| `npm run build` | Typprüfung und fertige Seite in `dist/`, läuft in jedem Ordner eines Webservers |
| `npm run preview` | `dist/` ansehen, http://localhost:4173 |
| `dotnet publish src\server\UniverseSimulator.Server.csproj -c Release -r linux-x64 --self-contained true -p:UseAppHost=true -o <Ordner>` | Webserver samt Seite, baut die Seite vorher selbst |
| `.\src\android\gradlew.bat -p src\android assembleRelease` | Android-App, ohne die Seite. APK in `src/android/app/build/outputs/apk/release/`. Braucht `JAVA_HOME` (`jbr` von Android Studio) |
| `node scripts/make-icons.mjs` | zeichnet das Icon und erzeugt alle Größen für Web und Android |
| `node scripts/prepare-galaxy-data.mjs` | Stern- und Haufenkataloge neu laden und aufbereiten, nur bei Bedarf |
| `node scripts/prepare-cosmos-data.mjs` | dasselbe für die Galaxienkataloge, Rechenweg in `nearby-universe.mjs` |
| `node scripts/prepare-cosmic-web.mjs` | dasselbe für das kosmische Netz (SDSS, rund 690 000 Galaxien) |
| `node scripts/prepare-quasars.mjs` | dasselbe für die Quasare. Gemeinsames beider SDSS-Skripte in `sdss.mjs` |
| `node scripts/prepare-probes.mjs` | Bahnen der Raumsonden von JPL Horizons neu laden |

**Vite nie direkt aufrufen**, immer über `npm run`: Vite verträgt kein `#` im Pfad (Ordner `C#`). `Core/scripts/run-vite.mjs` startet es dann über die Verknüpfung `.universe-simulator` im Benutzerordner.

Vite, TypeScript, Three.js, Astronomy Engine. Kein UI-Framework. Ein Start per Doppelklick auf `index.html` geht nicht.

## Aufbau

| Ort | Inhalt |
|---|---|
| `src/UniverseSimulator.sln` | Projektmappe für Visual Studio mit Core, Server und Android |
| `src/UniverseSimulator.Core/` | kurz `Core/`, die Webseite und Basis für alles: `index.html`, npm-Pakete, `public/`, `scripts/`, fertige Seite in `dist/` |
| `Core/src/main.ts` | Start, lädt das Sonnensystem |
| `Core/src/app.ts` | verbindet Engine, Ebene und Oberfläche; Bildschleife |
| `Core/src/engine/` | Kamera, Zeit, Eingabe, Beschriftungen, Musik, Schnittstelle `level.ts` |
| `Core/src/ui/` | Leisten, Bereichsmenü, Infokarte, Zeitreise-Dialog, CSS |
| `Core/src/levels/registry.ts` | Liste der Ebenen, Übergänge beim Zoomen (`PASSAGES`) und Einträge des Bereichsmenüs |
| `Core/src/credits.ts` | Inhalt der Seite „Quellen & Lizenzen“ |
| `Core/src/levels/shared/` | was mehrere Ebenen brauchen: Sternkatalog, Namen und Fakten der Bereiche |
| `Core/src/levels/milky-way/` | die Milchstraße: Kataloge, Arme, Ziele, sichtbare Objekte, Shader |
| `Core/src/levels/cosmos/` | alles außerhalb der Milchstraße bis zur Hintergrundstrahlung; die Milchstraße in der Mitte zeichnet deren eigene Ebene |
| `Core/src/levels/alpha-centauri/` | Alpha Centauri mit Proxima, gezeichnet in die Szene der Milchstraße |
| `Core/src/levels/solar-system/` | das Sonnensystem: Daten, Bahnen, Maßstab, sichtbare Objekte, Shader |
| `src/android/` | Kotlin-App `at.iam.universesimulator`: zeigt die Seite vom Server in einer WebView |
| `src/server/` | kleiner Webserver (ASP.NET Core), liefert nur die Dateien aus |

**Regel:** `engine/` und `ui/` importieren nichts aus `levels/` und kennen keine Planeten. Was die Oberfläche zeigt, liefert die Ebene über `Level`.

### Grundprinzipien

- **Position ist eine reine Funktion der Zeit.** Nichts wird schrittweise simuliert, darum sind Zeitsprünge und Rückwärtslauf sofort möglich.
- **Zwei Positionen je Körper:** `au` ist echt (für Anzeigen), `position` ist die Darstellung nach dem Maßstab.
- **Drei animierte Regler** in `DisplayScale`: `logAmount` (1 = logarithmisch), `enlargement` (1 = Körper vergrößert), `flatness` (1 = 2D).
- **Maßstab doppelt vorhanden:** `distance()`/`place()` und `SCALE_GLSL` in `display-scale.ts`. Immer gemeinsam ändern.
- **Maßstab 0 ist der Standard** (logarithmisch, Körper vergrößert) und hat keinen eigenen Knopf. Zurück führen „Alle“ oder ein zweiter Klick auf den aktiven Maßstab. „Alle“ und `Esc` zeigen aus jeder Ebene den äußersten Bereich (`OUTERMOST_REGION_ID` in `registry.ts`).
- **Ebenenwechsel:** `openRegion` in `app.ts` blendet über, wenn der gewählte Bereich zu einer anderen Ebene gehört. Beim Zoomen führt `PASSAGES` in `registry.ts` weiter, siehe „Fließender Zoom“.
- **Jede `timeline` hat ihre eigene Uhr** (mit Tempostufen und Anzeige). `app.ts` merkt sich den Stand beim Wechsel. Milchstraße und `cosmos` teilen sich eine, damit sich beim Zoomen nichts verdreht.
- **Bereiche sind Zoomstufen**, keine Ebenen: Im logarithmischen Maßstab passt auch das Universum in die Szene. Beim Zoomen wechselt der Bereich von selbst (`followRegion` in `app.ts`), bei 1:1 gibt es nur das Sonnensystem.
- **Details hängen am Zoom:** `isWorthShowing` zeigt Monde und Namen erst, wenn sie am Bildschirm weit genug auseinander liegen. Alle Monde haben dieselbe Zoomgrenze (`MAX_MOON_VIEW_DISTANCE`), egal was gewählt ist.
- **Karte und Kamera sind getrennt:** `cardTargetId` ist der Körper in der Infokarte, `focusId` der, dem die Kamera folgt. Ein Klick ändert nur die Karte, erst Hineinzoomen (`zoom` in `app.ts`), ein Doppelklick (`tapObject`) oder „Hinfliegen“ ändert `focusId`. Ein begonnener Zoom behält sein Ziel, auch wenn der Zeiger etwas wackelt (`APPROACH_TOLERANCE`). Ist das Ziel groß im Bild, steht sein Name darüber.
- **Blick von innen** (`insideTargetId`): Kamera im Mittelpunkt, Körper ausgeblendet, Zoom ändert das Sichtfeld. Nur mit echten Abständen (Maßstab 1 oder 2), weil sonst die Richtungen nicht stimmen. Ohne „Mitdrehen“ stehen die Sterne fest, mit dreht sich der Himmel, höchstens 1 Stunde pro Sekunde.
- **Mein Himmel** (`lookMode` = `horizon`, nur Erde): Blick vom eigenen Ort mit Boden, Tageslicht und Himmelsrichtungen. Die Richtungen liefert `horizon-frame.ts` über Astronomy Engine. Sterne bleiben absichtlich auch am Tag sichtbar. Der Ort (`engine/place.ts`) wird aus der Zeitzone geschätzt oder vom Nutzer gesetzt und nur im Browser gespeichert.
- **Orbits hängen am Zoom:** `orbitOpacity` blendet sie nah an einem Körper aus und wenn sie am Bildschirm winzig sind.
- **Asteroidengürtel hängen am Zoom:** Von weitem sind nur die hellsten Punkte da, näher kommen schwache dazu. Ganz nah und ganz weit weg blendet der Shader `asteroid-belts.vert.glsl` alle aus.
- **Zonen** (`data/zones.ts`): Asteroidengürtel, Kuipergürtel und Oortsche Wolke sind Ziele rund um die Sonne, die Kamera schaut dabei auf die Sonne (`findCenterState`). Die Oortsche Wolke gibt es nur im Standardmaßstab (`needsDefaultScale`), sie erscheint beim Hinauszoomen.
- **Oberflächenbilder** (`objects/surface-map.ts`) werden erst beim Heranzoomen geladen, bis dahin gilt das berechnete Muster im Shader.
- **Zeit läuft im Kreis:** Am Ende des Zeitraums geht es am anderen Ende weiter (`advanceTime`), das alte Bild verblasst darüber.
- **Hochformat:** `widthShare` in `camera-rig.ts` rückt die Kamera so weit weg, dass Übersichten und größte Zoomstufe in die Breite passen. Namen, die am Rand nicht passen, stehen auf der anderen Seite.
- **Infokarte am Smartphone:** zeigt nur den Namen, Antippen klappt sie auf. Bei jedem neuen Objekt ist sie wieder zu.
- **Vollbild** (`ui/full-picture.ts`): blendet Leisten und Karten aus, die Namen bleiben, und nutzt das Vollbild des Browsers, wenn es eines gibt.
- **Info-Seite beim ersten Aufruf** (`ui/welcome-dialog.ts`, Text in `index.html`): erklärt, was gemessen und was illustrativ ist. Nur der Knopf schließt sie, die Bestätigung gilt ein Jahr und liegt nur im Browser. Bei `/dynamicBackground` erscheint sie nie.
- **Kugeln bleiben rund:** Alles wird winkeltreu (stereografisch) projiziert, in Shadern mit `project()` statt `projectionMatrix *`, im Code mit `projectToClip()`. Beides steht in `engine/projection.ts`, immer gemeinsam ändern. Die Untergrenze der Tiefe in `project()` muss bleiben: Sonst übermalt ein Körper genau hinter der Kamera das ganze Bild.
- **Kein `pow()` mit negativer Basis in Shadern:** Am PC stimmt das Ergebnis trotzdem, manche Handys zeichnen Schwarz. Besser multiplizieren oder mit `max(0., …)` absichern.
- **Kameraziel liegt im Ursprung.** Alles wird um `origin` verschoben, damit „Alles 1:1“ nicht zittert.
- **Achsen:** Ekliptik ist die x-z-Ebene, y zeigt nach oben.

### Fließender Zoom

- **Größe der Ansicht in Lichtjahren** ist das gemeinsame Maß (`lightYearsAt`/`radiusAt` je Ebene), gemessen an der schmaleren Bildschirmseite. `PASSAGES` sagt, ab wann welche Ebene dran ist und was danach in der Mitte steht. Reihenfolge nach außen: Sonnensystem, Milchstraße rund um die Sonne, `cosmos` (Lokale Gruppe bis Beobachtbares Universum).
- **Der Himmel springt nicht:** `galacticFrame` rechnet die Blickrichtung um, `CameraRig.takeOver` übernimmt sie samt Schräglage und richtet die Kamera erst beim Weiterzoomen auf. Das alte Bild verblasst darüber (`ui/dissolve.ts`).
- **Schnelles Zoomen** wird an der Schwelle festgehalten (`findEntrance`, `pendingPassage`), sonst würde die Milchstraße übersprungen.
- Kein Wechsel beim Blick von innen, während eines Flugs und bei echten Abständen.

### Reisen

- **Ablauf** (`engine/journey.ts`): Station für Station, rund 6 Sekunden je Station. Die Kamera steht dabei nie still, sie zoomt und dreht langsam weiter (`advanceDrift` in `camera-rig.ts`). Jede eigene Bewegung (Ziehen, Zoomen, anderes Ziel) hält die Reise an, „Fortsetzen“ macht weiter.
- **Flug** (`travelTo` in `app.ts`): sucht mit `findPassageRoute` den Weg durch die Ebenen und nutzt dieselben `PASSAGES` wie der Zoom. Die Flugbahn aus `zoom-path.ts` zoomt bei weiten Wegen von selbst hinaus und wieder hinein. Das Tempo (`TRAVEL_SPEED`) bleibt über Ebenenwechsel gleich.
- **Ohne Ruckeln:** `prepareLevel` in `app.ts` lädt die nächsten Ebenen samt Shadern vor dem Abflug. Beim Überblenden zoomt das alte Bild mit (`followZoom` in `dissolve.ts`), sonst sieht es nach einem Hänger aus.
- **Zeit:** Jede Station stellt das passende Tempo ein (`rateIndexFor` der Ebene). Ob die Zeit läuft oder steht, bleibt während der Reise wie es war.
- **Fertige Reisen** stehen in `levels/journeys.ts`, Stationen als `Ebene/Ziel`.
- **Eigene Reise** (`ui/route-planner.ts`): kennt alles, was die Suche kennt, gespeichert nur für die Sitzung (`sessionStorage`).

### Flüge

- **Raumsonden** gibt es nur während ihres Flugs (`showProbe`, `isOnlyInFlight`), sonst sind sie weder zu sehen noch in Suche und Objektleiste.
- **Ablauf** (`engine/flight.ts`): Aus den Sekunden seit dem Start folgt die Zeit. An den Stationen läuft sie langsam, dazwischen immer schneller. Vor und Zurück und der Regler sind darum sofort möglich. Während des Flugs ersetzt die Flugleiste das Dock, danach gilt wieder die Zeit von vorher.
- **Beobachten:** Abstände 1:1, Planeten vergrößert. Kommt die Sonde näher, schrumpft der Planet bis zur echten Größe (`enlargementShare`), sonst flöge sie hindurch. Die Kamera richtet Abstand und Seite nach der Sonde und dem nächsten Planeten (`closeUpPose`), was der Nutzer zoomt und dreht, bleibt dazu erhalten.
- **Mitfliegen:** Alles 1:1, Sitz hinter der Sonde. „Vorne“ ist immer das, was gerade interessant ist (`lookAtId`, `lookFrame`). Die Antenne zeigt wie in echt zur Erde.
- **Die Sonde liegt immer vor allem anderen** (`probe.vert.glsl`), weil sie viel zu groß gezeichnet ist.
- **Bahndaten:** wenige Punkte mit Geschwindigkeit, dazwischen Kurven. `positionAt` in `trajectory.ts` und `interpolate` im Skript immer gemeinsam ändern. Nahe einem Planeten nimmt das Skript die Bahn relativ zu ihm und setzt sie auf unsere Planetenposition, sonst wäre der Fehler größer als der Vorbeiflugabstand. Horizons verträgt nur eine Anfrage gleichzeitig.

### Selbst fliegen

- **Raumschiff** (Dialog „Flüge“, `engine/ship-mode.ts`): nur im Sonnensystem, Start am gewählten Himmelskörper oder an der Erde. Entscheidungen und nächste Schritte stehen in `Docs/ShipModePlan.md`. Eine Ebene erlaubt es mit `flightSpace`.
- **Immer „Alles 1:1“**, das Schiff ist rund 10 m lang. Darum stimmt das Größengefühl überall und die Anzeige in km/h ist echt. Danach gelten wieder Maßstab, Zeit und 2D/3D von vorher.
- **Ausnahme vom Grundprinzip:** Der Ort des Schiffs wird schrittweise gerechnet (`ship.ts`), alle Himmelskörper bleiben eine Funktion der Zeit.
- **Tempo** hängt am Abstand zur nächsten Oberfläche, im leeren Raum steigt es viel stärker. Erde–Mars rund 13 s, Erde–Neptun rund 18 s, mit Turbo gut ein Drittel weniger. Andreas findet diese Reisezeiten gut.
- **Bewegte Körper nehmen das Schiff mit**, je näher, desto mehr. Satelliten schon von weiter weg (`grip`).
- **Ziel markieren** (`ship-target.ts`): Liegt das Fadenkreuz auf einem Objekt, wird es orange. Taste `2` markiert es, noch einmal hebt es auf. Mit Gas dreht das Schiff dann von selbst zum Ziel, auch um einen Körper herum, der im Weg ist. Lenken von Hand geht immer vor. Das Tempo bleibt gleich, nur beim Zurückdrehen nimmt das Schiff Gas weg.
- **Namen im Flug:** Alle Planeten sind immer benannt. Wo sich Namen überlappen, rücken sie um Zeilen auseinander, statt zu verschwinden (`isShipFlying` in `labels.ts`). Bei großen Körpern steht der Name darüber.
- **ISS und Hubble anfliegen:** Zeigt die Nase darauf oder sind sie markiert, fliegt das Schiff mit ihnen mit (`pursue` in `ship.ts`), sonst wären sie bei beschleunigter Zeit schneller als das Schiff. Von weitem sind sie vergrößert gezeichnet und schrumpfen beim Anflug, echt ist die Größe erst ab wenigen hundert Metern (`magnifiedRadius` in `satellite-scene.ts`).
- **Zeit im Flug:** 1 Minute pro Sekunde, umschaltbar von Echtzeit bis 1 Tag pro Sekunde.
- **Ohne Schub ist der Antrieb ganz aus**, Bild und Ton. Der Ton (`engine-sound.ts`) entsteht live: Rauschen und ein einzelner reiner Ton. Mehrere leicht verstimmte Töne klangen nach Kolbenmotor.
- **Triebwerksstrahl:** Hüllen für die Seite, Scheiben (`plume-slice`) für den Blick von hinten. `sliceRadius` steht in `ship-model.ts` und im Shader, immer gemeinsam ändern.
- **Gasplaneten** bekommen ganz nah Wolken im Shader (`closeness`), sonst wäre das Foto nur eine leere Fläche.

### Satelliten

- **ISS und Hubble** (`data/satellites.ts`) kreisen um die Erde und sind nur zwischen `launchMs` und `endMs` da. Außerhalb führt ein Knopf in der Infokarte zum Start. Namen und Bahnen erscheinen erst, wenn die Erde groß im Bild ist.
- **Die Kamera dreht sich mit** (`turningViewOf` der Ebene, `turnWith` in `camera-rig.ts`), sonst flöge sie bei jedem Umlauf durch die Erde. Weiter weg und in 2D steht sie wieder fest.
- **`isInLowOrbit` am Ziel** senkt beim Hinfliegen das Tempo auf 1 Minute pro Sekunde und zeigt „Von hier aus umsehen“ bei 1:1 mit der Erde unten.
- **Mehr als 1 Umlauf in 4 Sekunden** wird nur verlangsamt gezeigt (`MAX_TURNS_PER_SECOND` in `satellite-scene.ts`).
- **Bahnlinie** (`satellite-orbit.vert.glsl`): Ihre Punkte liegen dicht um die Kamera und werden vom nächsten Punkt aus gerechnet, sonst wird sie aus der Nähe eckig und zittert. Was die Erde verdeckt, blendet der Shader selbst aus, weil die Tiefe dafür neben einem Satelliten zu ungenau ist.
- **Modelle** in `satellite-model.ts`, die Bausteine dafür teilen sie sich mit Raumsonden und Raumschiff (`engine/craft-parts.ts`).

### Landestellen

- **Mond und Mars** (`data/sites.ts`): Lander, Rover, Fahnen und Fußspuren an ihren Koordinaten, sichtbar ab dem Tag der Landung. Davor führt ein Knopf in der Infokarte zur Landung.
- **`isOnGround` am Ziel:** Die Ansicht dreht sich mit dem Boden, auch in 2D. „Von hier aus umsehen“ zeigt Himmel und Boden dieser Welt (`LANDSCAPES` in `horizon.ts`), vom Mond aus zuerst die Erde. In der Objektleiste fehlen sie absichtlich, die Suche findet sie.
- **Modelle** (`site-model.ts`) sind viel zu groß gezeichnet (`SITE_SHARE`) und verschwinden bei „Alles 1:1“. Darum stehen nahe Landestellen dicht beisammen.
- **Nachts** leuchtet eine erfundene Lampe um die gewählte Landestelle (`lamp`), sonst sähe man nichts.
- **Bodengrenze** (`Ground` in `camera-rig.ts`): Die Kamera bleibt über dem Körper in `parentId` des Ziels. Von Ort zu Ort fliegt sie im Bogen außen herum (`createArc`).
- **Satelliten und Landestellen** teilen sich `Companion` (`objects/companion.ts`).

### Milchstraße

- **Eigene Ebene mit echten Abständen:** 1 Einheit = 1000 Lichtjahre, Zentrum im Ursprung, Sonne auf der negativen x-Achse, y zum galaktischen Nordpol. Umrechnungen nur in `coordinates.ts`.
- **Flache Bilder** (`visibilityOf`): Nebel sind flach und immer zum Betrachter gedreht. Darum verblassen sie, wenn die Kamera drinnen ist, und die Magellanschen Wolken, wenn sie vor der Milchstraße stehen. Pulsare sind räumlich gerechnet (`pulsar` in `landmark.frag.glsl`), man kann in ihren Strahl schauen, am besten bei Pause. Sie drehen sich nach `playTime`, das mit der Zeit anhält. Ihre Unterschiede stehen in `landmarks.ts` unter `pulsar`.
- **Drehung:** Alles dreht sich starr, einmal in 230 Mio. Jahren (`timeline.ts`). Das ist vereinfacht und steht so im Zeitreise-Dialog.
- **`galaxy-map.ts` ist die Quelle für das Aussehen:** Dichte alter Sterne, junger Sterne und Staub von oben, aus den Armen in `data/spiral-arms.ts`. Nebelschein, Sterne und rosa Wolken richten sich danach.
- **Nebelschein** (`objects/haze.ts`) wird je Bildpunkt entlang des Blicks aufsummiert, in kleinerer Auflösung. Die Helligkeit regelt `updateObjects`, damit Zentrum und Kante nicht überstrahlen.
- **Kataloge** liegen als JSON vor, Lichtjahre von der Sonne in galaktischen Achsen. Die Bedingungen stehen in `shared/DATA-LICENSES.md`.
- **Alpha Centauri** ist eine eigene Ebene mit Jahren statt Mio. Jahren. Die Bahn von A und B ist mit gemessenen Positionen von 2010 bis 2019 geprüft.

### Lokale Gruppe

- **Gleiche Achsen und Einheiten wie die Milchstraße** (1 Einheit = 1000 Lichtjahre). Deren Szene hängt mit im Bild und wird in `updateObjects` jedes Mal geholt, weil auch Alpha Centauri sie benutzt.
- **Von weit weg** würden sich die vielen Punkte der Milchstraße zu einem weißen Fleck addieren, darum dimmt sie `far-dimming.glsl`.
- **Die Milchstraße als Ziel** (`MilkyWay`) liegt am Ort der Sonne, damit Hineinzoomen nach Hause führt.
- **Benannte Galaxien** stehen in `cosmos/data/galaxies.ts`, alle anderen Zwerggalaxien im Katalog `dwarf-galaxies.json`. Wer benannt ist, muss im Skript unter `NAMED_GALAXIES` stehen, sonst ist er doppelt da.
- **Spiralgalaxien** (`objects/spiral-galaxy.ts`): Größe und Neigung gemessen, Arme illustrativ.
- **Bewegung:** Die Begleiterinnen der Milchstraße drehen sich mit ihr, alle anderen Galaxien stehen still.

### Nahes Universum

- **Bereiche in `cosmos`:** Lokale Gruppe, Virgo-Superhaufen, Nahes Universum, Kosmisches Netz, Beobachtbares Universum. Was wann zu sehen ist, regeln die Entfernungen oben in `cosmos/index.ts`.
- **`nearby-galaxies.bin`** hat 43 000 Galaxien als Int16 in Schritten von 40 000 Lichtjahren (`CATALOG_STEP`), dazu Helligkeit und Dichte. Aufbau im Skript bei `encodeGalaxies`, immer mit `objects/nearby-galaxies.ts` gemeinsam ändern.
- **Haufen:** Aus der Rotverschiebung allein würden sie zu langen Fingern Richtung Erde. Darum teilen sich die Galaxien einer Gruppe eine Entfernung (`nearby-universe.mjs`).
- **Benannte Haufen** (`data/clusters.ts`) sind nur Namen über den Punkten. Das Skript gibt zur Kontrolle aus, wo sie in den Daten liegen.
- **Laniakea:** Kugel nach Tully 2014, dazu Linien entlang der berechneten Schwerkraft. Mitte und Größe stehen in `data/laniakea.ts` und im Skript, immer gemeinsam ändern.

### Kosmisches Netz

- **`cosmic-web.bin`** sind gemessene Galaxien, **`cosmic-web-filling.bin`** erfundene: gedrehte Kopien der Messung für den Teil des Himmels, den SDSS nicht vermessen hat. Sie bleiben violett und dunkler, damit man sie unterscheiden kann.
- **Aufbau beider Dateien:** Int16-Orte in Schritten von 100 000 Lichtjahren, danach ein Byte Dichte je Galaxie. Immer mit `objects/cosmic-web.ts` gemeinsam ändern.
- **Geladen** wird das Netz erst beim Hinauszoomen (`WEB_LOAD_DISTANCE`), niemand wartet darauf.
- **Orte von Wänden und Leeren** sind an der Dichte in den Daten geprüft.

### Beobachtbares Universum

- **`quasars.bin`** gemessen, **`quasars-filling.bin`** erfunden, wie beim kosmischen Netz. Nur Int16-Orte in Schritten von 1,5 Mio. Lichtjahren, immer mit `objects/quasars.ts` gemeinsam ändern.
- **Entfernungen** gelten für heute (mitbewegt, Planck 2018). Die einfache Formel der näheren Galaxien reicht so weit draußen nicht.
- **Hintergrundstrahlung** (`objects/background-radiation.ts`): Kugel mit der Planck-Karte, nur auf der abgewandten Seite, sonst würde sie alles verdecken. Als Ziel `BACKGROUND_ID` gewählt wird sie heller, „Von hier aus umsehen“ zeigt sie allein von innen.
- **Große Punktmengen** laufen über `objects/catalog-layer.ts`: laden erst ab einer Kameraentfernung und blenden ein.

### Android-App

- **Neue Version:** `versionCode` und `versionName` in `src/android/app/build.gradle.kts` erhöhen.
- **Keine Logik in Kotlin:** Alles steckt in der Webseite. Kotlin lädt und speichert sie nur, dazu Vollbild, Standort, Zurück-Taste und Links.
- **Zurück-Taste** ruft `SIM.goBack()`. Ist dort nichts mehr zu schließen, geht die App in den Hintergrund.
- **Die Seite kommt vom Server** (`siteUrl` in `src/android/local.properties`, ohne die Zeile baut die App nicht). Die Adresse bleibt privat und gehört nie ins Git. Änderungen an der Seite brauchen darum keine neue App, nur eine neue Veröffentlichung des Webservers.
- **Ohne Netz** zeigt die App die gespeicherte Seite, alle Ebenen inbegriffen. `npm run build` schreibt dazu `site-files.json` mit der Prüfsumme jeder Datei (`Core/scripts/site-files.mjs`). `Site.kt` fragt sie bei jedem Laden der Seite und bei der Rückkehr in die App ab und lädt nur, was sich geändert hat. Antwortet der Server nicht binnen 3 Sekunden, gilt die gespeicherte Version.
- **Neue Version der Seite:** gezeigt wird sie, sobald HTML, JS und CSS da sind, der Rest folgt im Hintergrund. Als gespeichert gilt sie erst, wenn alles da ist (`SiteStore.kt`). Ein Abbruch lässt die alte unverändert, der nächste Start macht dort weiter. Alte Dateien verschwinden beim nächsten Start der App.
- **Ein Server ohne `site-files.json`** funktioniert auch, dann aber nur mit Netz. Der erste Start nach der Installation braucht immer Internet.
- **Lokal testen:** `assembleDebug -PsiteUrl=http://10.0.2.2:5110/universesimulator/` zeigt im Emulator den Server am PC. Nur Debug-Builds dürfen ohne https laden. Den Emulator mit `-gpu host` starten: Mit Software-Grafik wurde der Live-Hintergrund nach wenigen Sekunden schwarz.
- **Live-Hintergrund** (`GalaxyWallpaperService.kt`): zeigt `/dynamicBackground` hinter den App-Symbolen. Einstellen: App-Icon gedrückt halten, „Als Hintergrund“, dort die Adresse eintragen, die er aufruft. Es reicht der Teil ab `?`. Gespeichert wird sie in `WallpaperSettings.kt`, neue Ansichten der Seite brauchen darum keine neue App. Android gibt einem Hintergrund nur eine Zeichenfläche, darum läuft die WebView auf einer eigenen virtuellen Anzeige, die dorthin zeichnet. Ist er nicht zu sehen, steht er still.
- **Links** öffnet alle der Browser, auch die Lizenztexte.
- **Icon** nie von Hand ändern, immer über `Core/scripts/make-icons.mjs`.

### Hintergrund

- **Adresse** `/dynamicBackground` zeigt nur das Bild mit den Objektnamen, von oben in 2D und mit 30 Bildern pro Sekunde (`isBackground` in `app.ts`). Leisten, Musik und alle Eingaben sind aus. Die nächste Ebene wird dort nicht vorgeladen, weil niemand zoomt. `?target=solar-system` wählt einen Bereich aus `REGION_LINKS`, ohne oder mit unbekanntem Ziel kommt die Milchstraße (`Core/src/background.ts`).
- **Ansichten von jetzt** (`BackgroundView`, Inhalt in `solar-system/background-views.ts`): `?target=earth` (Erde über dem eigenen Ort mit Tag und Nacht) und `planets`. Der Mond steht immer neben der Erde (`placeBesidePlanet`): Größe und Richtung stimmen, der Abstand ist viel zu klein. `&iss=on` und `&hubble=on` zeigen die Satelliten, viel zu groß gezeichnet und immer beleuchtet, jeder neue in `satellites.ts` hat so von selbst einen Schalter. Die Zeit ist immer die echte. Text gibt es nur mit `&info=on`, den Ort mit `&lat=48.2&lon=16.4`, sonst gilt der gespeicherte oder aus der Zeitzone geschätzte. Uhrzeiten stehen in der Zeitzone des Geräts.
- **Sparsam:** Diese Ansichten zeichnen nach 30 Sekunden nur noch einmal pro Sekunde (`QUIET_FRAME_MS`).
- **Neue Ansicht:** Eintrag in `VIEW_CREATORS` und `VIEW_IDS` (`background.ts`).
- **Dieselbe Seite:** Der Webserver liefert dort `index.html` aus (`Program.cs`), `npm run dev` auch. Andere Webserver brauchen dafür eine eigene Regel.

### Webserver

- **Veröffentlicht wird mit dem OracleConfigurator** (`D:\vs_workspace\OracleCloud`): Er führt den Publish-Befehl oben aus, startet das Programm als Dienst, und nginx leitet `/universesimulator/` dorthin weiter.
- **Einstellungen** kommen aus Umgebungsvariablen: `PATH_BASE` (Pfad) und `ASPNETCORE_URLS` (Port). `launchSettings.json` liefert dem Configurator die Vorgaben, Port 5110.
- **Der Publish baut die Seite** mit npm und nimmt `dist/` als `wwwroot/` mit. Node.js braucht nur der PC, nicht der Server. `dotnet run` allein zeigt keine Seite.
- **Neue Dateiendung:** ASP.NET liefert unbekannte als 404, dann in `src/server/Program.cs` eintragen.

### Suche

- **Findet alles** aus dem Menü und alle Ziele aller Ebenen, ohne die Ebenen zu laden: `loadSearchEntries` in `registry.ts` liest nur deren Listen. Neue Ziele in einer bestehenden Liste sind von selbst dabei, eine neue Ebene muss dort eingetragen werden. Die gruppierte Liste (`showEntries` in `ui/entry-search.ts`) nutzen Suche und Routenplaner gemeinsam.
- **`type` am Ziel** ist der Typ in der Liste, die Suche findet ihn auch. Kurz halten und so wählen, dass Oberbegriffe treffen, z. B. „Stern (Roter Zwerg)“.
- **`regionId` am Ziel** sagt, welcher Bereich im Menü steht, wenn der Abstand allein den falschen ergäbe. Danach richtet sich auch die Objektleiste: Sie zeigt nur, was zum gewählten Bereich gehört.

## Typische Änderungen

- **Galaxie der Lokalen Gruppe:** Eintrag in `cosmos/data/galaxies.ts`, mit `disc` wird sie eine Spiralgalaxie.
- **Galaxienhaufen, Wand oder Leere:** Eintrag in `cosmos/data/clusters.ts`, mit `regionId`.
- **Ziel in der Milchstraße:** Eintrag in `milky-way/data/landmarks.ts`, `look` bestimmt das Aussehen. Immer ans Ende der Liste, sonst sehen die vorhandenen Nebel anders aus.
- **Himmelskörper:** Eintrag in `data/bodies.ts`. `orbit.source` sagt, woher die Position kommt. Monde nach ihrem Planeten.
- **Neue Art von Bahn (z. B. Saturnmonde):** neue `source` in `bodies.ts`, Rechnung in `ephemeris.ts`.
- **Achsdrehung:** `rotation` in `bodies.ts`, Rechnung in `body-rotation.ts`.
- **Bereich im Menü:** Eintrag in `REGION_LINKS` (`registry.ts`), nach Größe geordnet, das Menü nummeriert ihn von selbst (#1 Erde bis zum Größten). Mit `targetId` führt er zu einem einzelnen Ziel wie der Erde. Einzelne Galaxien fehlen dort absichtlich, sie findet die Suche. Der Bereich selbst steht in `data/regions.ts`, Musik dazu in `data/moods.ts`. Alpha Centauri fehlt dort absichtlich, dorthin führt Hineinzoomen.
- **Raumsonde mit Flug:** Bahn in `PROBES` in `scripts/prepare-probes.mjs`, Beschreibung und Stationen in `solar-system/data/probes.ts`. Das Modell ist bisher für alle das von Voyager.
- **Satellit:** Eintrag in `solar-system/data/satellites.ts`, Bahnwerte aus JPL Horizons, `model` bestimmt das Aussehen.
- **Landestelle:** Eintrag in `solar-system/data/sites.ts`, `model` bestimmt das Aussehen.
- **Fertige Reise:** Eintrag in `JOURNEY_PLANS` (`levels/journeys.ts`).
- **Großer Moment:** Zeile in `data/moments.ts`. Leeres Ziel zeigt das ganze System.
- **Neues sichtbares Ding:** Datei in `objects/`, in `index.ts` der Ebene anlegen und in `updateObjects` nachführen.
- **Neue Ebene:** Ordner unter `levels/` mit einer Funktion, die ein `Level` liefert, plus Einträge in `registry.ts`, für den Zoom auch in `PASSAGES`.
- **Neue Daten, Bilder oder Programme anderer:** siehe „Quellen nennen“ unter Anforderungen.
- **Farben der Oberfläche:** CSS-Variablen in `ui/styles.css`.

## Bedienung

| Aktion | PC | Smartphone |
|---|---|---|
| Zoomen, hinein zum Körper unter dem Zeiger, sonst zum angeklickten | Mausrad, `+` `-` | Zwei Finger (zum angetippten) |
| Drehen (wechselt in 2D zu 3D) | Rechte Maustaste gedrückt ziehen | Ein Finger (in 2D: verschieben, 3D über Knopf) |
| Verschieben | Mausrad gedrückt ziehen | Zwei Finger |
| Infos anzeigen, Ansicht bleibt | Linksklick auf Körper oder Namen | Antippen |
| Hinfliegen | Doppelklick auf Körper oder Namen, Planetenliste oder „Hinfliegen“ in der Infokarte | Doppelt antippen, sonst ebenso |
| Von einem Körper aus umsehen | „Von hier aus umsehen“ in der Infokarte, zurück mit „Verlassen“ oder `Esc` | ebenso |
| Eigener Sternenhimmel | Erde → „Von hier aus umsehen“ → „Mein Himmel“, Koordinaten über „Ort“ | ebenso |
| Suchen | Lupe oder Taste `S` | Lupe |
| Reisen | Routen-Knopf oder Taste `R`, eigene Reise über „Eigene Reise planen“ | Routen-Knopf |
| Mit einer Raumsonde fliegen | Raketen-Knopf oder Taste `M`, im Flug Pfeil links/rechts für die Stationen, zurück mit „Beenden“ oder `Esc` | Raketen-Knopf |
| Raumschiff selbst fliegen | Raketen-Knopf → „Losfliegen“. `W` Gas, `S` bremsen und rückwärts, Umschalttaste Turbo, Pfeile lenken, `Q` `E` rollen, `X` aufrichten, `2` Ziel im Fadenkreuz markieren, `A` `D` seitlich, `+` `−` Zeit, `4` Cockpit, Maus ziehen zum Umsehen, `Esc` | nur mit Controller |
| Dasselbe mit Controller | RT Gas, LT bremsen und rückwärts, RB Turbo, linker Stick Seitenruder und Nase, rechter Stick Rollen und Höhenruder (ziehen = Nase hoch), LB aufrichten, Taste 2 (A) Ziel markieren, Kreuz seitlich und Zeit, Y Cockpit, Back beenden | ebenso |
| Vollbild, nur Bild und Namen | Taste `F` oder Knopf, zurück mit Klick oder `Esc` | Knopf, zurück mit Antippen |
| Play/Pause | Leertaste | Knopf |
| Tempo | Pfeil links/rechts, Regler, `−` `+` | Regler, `−` `+` |
| Zu heute | „Heute“ (Tempo bleibt), „Jetzt“ (in Echtzeit) | ebenso |
| Gesamtansicht | `Esc` oder „Alle“ | „Alle“ |

## Genauigkeit und Grenzen

- Planeten, Erdmond und Jupitermonde: Astronomy Engine, Zeitraum 1600 bis 2399.
- Pluto, Ceres, Halley: feste Kepler-Bahnen ohne Störungen.
- Voyager 1 und 2: Bahnen von JPL Horizons bis 2099, laut JPL anfangs nur grob genau (Voyager 1 bis 1981, Voyager 2 bis August 1989). Eine Lizenz nennt JPL dafür nicht, Andreas hat die Nutzung am 28.12.2026 entschieden. Modell vereinfacht, Titan und Triton fehlen.
- ISS und Hubble: Höhe, Neigung und Umlaufzeit gemessen (JPL Horizons, Dezember 2026) und als Kreisbahn gerechnet. Wo sie gerade sind, stimmt nur wenige Tage davor und danach, frühere und spätere Höhen fehlen. Das Ende (ISS um 2031, Hubble um 2033) ist geplant bzw. geschätzt. In der Übersicht viel zu groß gezeichnet, bei 1:1 stimmen Größe und Höhe. Modelle vereinfacht, der Erdschatten auf ihnen fehlt. In „Mein Himmel“ fehlen sie absichtlich.
- Raumschiff: erfunden, samt Ton und Überlichttempo. ISS und Hubble sind im Flug von weitem viel zu groß gezeichnet. Landestellen sind im Flug nicht zu sehen, weil ihre Modelle bei „Alles 1:1“ fehlen. Mindesthöhe 2 % des Radius, bei der Erde 127 km.
- Landestellen: Koordinaten und Daten aus Wikipedia, gerundet, bei Rovern der Ort der Landung (Zhurong: letzter Standort, wenige Kilometer daneben). Strecken und Status von Ende 2026. Modelle vereinfacht, Fußspuren und Reifenspuren in Verlauf und Größe erfunden.
- Achsdrehung: bis 1 Tag pro Sekunde bei allen exakt. Darüber wird nur verlangsamt, was sonst flimmert (mehr als 2,5 Umdrehungen pro Sekunde). Monde bleiben immer im Takt ihrer Bahn. Halley dreht sich nicht.
- In der Übersicht sind auch die Mondabstände angepasst, Finsternisse dort nicht maßstabsgetreu.
- Musik entsteht live im Browser (`engine/music.ts`), ohne Dateien und Lizenzen. Sie ist von Anfang an ein, hörbar aber erst nach dem ersten Klick oder Tastendruck, weil Browser das verlangen.
- Planetenbilder und Mond: Solar System Scope, CC BY 4.0, angepasst (4096 × 2048, Mond 3840 × 1920, Uranus und Neptun 2048 × 1024). Die Quelle muss genannt bleiben.
- Sterne am Himmel des Sonnensystems sind echt, bis 6,5 mag, aus `levels/shared/bright-stars.json` (HYG 4.4, CC BY-SA 4.0, Quelle muss genannt werden). Das Band der Milchstraße dahinter ist illustrativ.
- Sternbilder: gekürzt aus d3-celestial (Olaf Frohn, BSD). Lizenztext und Nennung müssen bleiben.
- **Alle Nennungen** stehen in „Quellen & Lizenzen“ (Knopf „i“ oben). Die Sternhaufen beruhen auf Gaia-Daten der ESA (CC BY-NC 3.0 IGO): Die Seite darf damit nicht kommerziell sein, auch keine Werbung zeigen. Dasselbe gilt vorsichtshalber für Cosmicflows-4 (Artikel CC BY 4.0, VizieR nennt für die Tabellen CC BY-NC).
- Nahes Universum: Entfernungen auf etwa 5 bis 15 % genau. Hinter dem Band der Milchstraße fehlen Galaxien, weit draußen sind nur die hellsten erfasst. Die Linien von Laniakea sind eine einfache eigene Rechnung und enden meist beim Centaurus-Haufen.
- Kosmisches Netz: Nur rund ein Fünftel des Himmels ist gemessen (SDSS, Rotverschiebung bis 0,25), der Rest ist erfunden. Gezeigt wird eine gleichmäßige Auswahl.
- Beobachtbares Universum: Nur rund ein Viertel des Himmels ist nach Quasaren abgesucht, der Rest ist erfunden. Wie viele in welcher Entfernung zu sehen sind, hängt auch davon ab, wonach SDSS gesucht hat.
- „Mein Himmel“ rechnet vom Erdmittelpunkt aus: Der Mond kann bis etwa 1° abweichen, die Lichtbrechung der Luft fehlt.
- Supernova-Reste, Pulsare und planetarische Nebel: Ort und Größe gemessen (gerundet), Aussehen illustrativ. Pulsare drehen sich viel langsamer als echt, Länge, Breite und Neigung ihrer Strahlen sind erfunden, ihre Planeten viel zu groß und zu nah gezeichnet. Eta Carinae steht in der Mitte des Carinanebels.
- Oortsche Wolke: vermutet, noch nie direkt beobachtet. Größe gerundet nach NASA, Aussehen und Dichte erfunden.
- Asteroiden und die Oberflächen von Sonne, Pluto, Ceres, Halley und den Jupitermonden sind illustrativ.

## Testen

In der Konsole steht `SIM` bereit:

```js
SIM.goTo('Saturn', { card: true })
SIM.openRegion('milky-way')            // wechselt bei Bedarf die Ebene
SIM.lookAroundFrom('Mars')              // Blick vom Mittelpunkt aus
SIM.setScaleMode(2)                    // 0 Standard, 1 Abstände 1:1, 2 Alles 1:1
SIM.setDimension(2)                    // 2 oder 3
SIM.jumpTo(Date.parse('1986-02-09'), 'Halley')
```

**Geprüft:** Android-App auf einem Galaxy (SM-S942B), 60 Bilder pro Sekunde vom Sonnensystem bis zum kosmischen Netz.

**Noch offen:** Safari, Firefox, Bildrate auf schwächeren Geräten.

## Ausbau

Gewünscht:

1. Details zu Planeten (Umsetzung frei wählbar).

Ideen, nicht entschieden:

- **„Mehr erfahren“ in der Infokarte:** Die Karte bleibt kurz, ein Knopf klappt den Rest auf. Texte als Daten in der jeweiligen Ebene, Zahlen vor dem Einbau an einer Quelle prüfen.
  - Werte: Tageslänge, Tempo am Äquator, Umlaufzeit, Tempo mit Vergleich (km/h, Gewehrkugel, ISS).
  - Kurze Antworten auf „Warum?“: Warum dreht sich Jupiter so schnell und ist abgeplattet? Warum hat Barnards Galaxie keine Spiralarme? Wie entstehen Spiralarme (Stau statt fester Arme)?
  - Drehrichtung bei Sonnensystem und Milchstraße: von Norden gesehen gegen den bzw. im Uhrzeigersinn, von unten umgekehrt. Beide Ebenen sind um etwa 60° gekippt, der Drall des Sonnensystems stammt aus seiner eigenen Gaswolke.
  - Größenvergleiche beim beobachtbaren Universum (gerechnet mit 93 Mrd. Lichtjahren Durchmesser, Milchstraße 100 000):
    - **Verdoppeln (Favorit, gut sichtbar zeigen):** „Von der Erde aus muss man die Größe nur etwa 66-mal verdoppeln, dann ist man am Rand. Deshalb schafft man die ganze Strecke mit dem Mausrad.“ Am Smartphone „mit zwei Fingern“.
    - Erde als Sandkorn (1 mm): Das beobachtbare Universum wäre immer noch gut 7 Lichtjahre breit, weiter als der echte Weg zu Alpha Centauri.
    - Milchstraße als Sandkorn: Es wäre knapp 1 km breit, mit Hunderten Milliarden weiteren, meist kleineren Galaxien darin. Die Erde wäre in diesem Sandkorn viel kleiner als ein Atom.
- Raumsonden auf ihren Routen, „Was wäre, wenn“ mit Schwerkraft-Simulation.
