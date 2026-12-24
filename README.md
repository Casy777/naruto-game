# First Snow Test-Bot

Offline-KI-Steuerung für Testrunden von **Räumbo – First Snow**. Der Bot simuliert die öffentliche Spiellogik lokal und sendet keine Spielstände, Bestenlisteinträge oder Gewinnspieldaten.

## Setup

Voraussetzung: Node.js 20 oder neuer.

```bash
npm run setup
```

Das Setup lädt `challenge.js` und `festival.js` aus der öffentlichen Testversion nach `.cache/first-snow/`.

## Start

```bash
npm run bot -- u430 tarron 12345670
```

Parameter: Fahrzeug, Anbaugerät und Runde-ID. Empfohlene Kombination: `u430 tarron`.

Mit `--controls` wird zusätzlich die vollständige Folge der berechneten Fahrausschläge ausgegeben:

```bash
npm run bot -- u430 tarron 12345670 --controls
```

## Missionsumfang

Der Bot arbeitet die Missionen in dieser Reihenfolge ab:

1. Gelbe Busroute vollständig räumen und Busankunft erreichen
2. HENNE-Plakette einsammeln
3. Ersatzteil bei HENNE Parts abholen
4. Schlitten reparieren (1,5 s Standzeit) und Paket zum Bauhof liefern; Parts, Bauhof, Sterne und Baum werden im Durchfahren erledigt. Nach der Paketabgabe am Westrand folgt eine kontrollierte Wende in der Ost-West-Straße, damit der Bot nicht am Bauhof stehen bleibt
5. Schulweg und Feuerwehrzufahrt räumen
6. Alle drei Sterne einsammeln und zum Weihnachtsbaum fahren

Für die Fahrt zwischen den Zielen verwendet der Bot eine A*-Wegplanung mit Kollisionsvermeidung, Sichtlinienprüfung und Recovery bei Blockaden.

Sobald alle Missionen abgeschlossen sind, nutzt der Bot die verbleibende Rundenzeit (durch die Plakette 100 statt 90 Sekunden) zum zusätzlichen Schneeräumen: Zuerst noch aktive Wehen (je 60 Punkte plus große Freifläche), danach gebietsweise Streifenräumung. Das Kartengebiet wird in Regionen und 28 px breite Fahrstreifen unterteilt; innerhalb einer Region wird streifenweise im Wechsel mit 180-Grad-Wenden gefahren, sodass auch Seitengassen und anliegende Flächen gleich komplett geräumt werden, statt Zellen einzeln anzusteuern. Nicht erreichbare Ziele werden nach wiederholtem Stehenbleiben übersprungen. In engen Kurven reduziert der Bot das Tempo (ab 0,3 rad auf 60, ab 0,65 rad auf 36), was enge Wenderadien ermöglicht. Der Ergebnisbericht enthält dazu `clearedSnow` (geräumte Zellen), `remainingSnow` und `clearedDrifts`.

Hints: Abseits der markierten Route gibt es pro Zell 1 Punkt, Route-Zellen 2 Punkte; Wehen bringen 60 Punkte plus eine große Freifläche. Detours während der Missionen, um Seitengassen mitzunehmen, wurden getestet, kosten aber mehr Zeit als sie an Punkten bringen und werden daher nicht gefahren.

Verifizierte Testlauf-Ergebnisse mit `u430 tarron`: Alle Missionen einschließlich Busankunft, beiden Contract-Routen, Rettung, Paket, 3 Sternen und Weihnachtsbaum werden abgeschlossen; die Punktzahl liegt je nach Runde bei etwa 6.700–7.100. Eine Punktzahl von 8.500 ist mit diesem Ansatz nicht erreichbar, da dafür nahezu die gesamte Schneefläche geräumt werden müsste.

## Tests

```bash
npm test
```

Die Tests prüfen den vollständigen Missionsabschluss für verschiedene Runde-IDs und damit verschiedene Sternpositionen.
