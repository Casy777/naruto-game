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
4. Schlitten reparieren und Paket zum Bauhof liefern
5. Schulweg und Feuerwehrzufahrt räumen
6. Alle drei Sterne einsammeln und zum Weihnachtsbaum fahren

Für die Fahrt zwischen den Zielen verwendet der Bot eine A*-Wegplanung mit Kollisionsvermeidung, Sichtlinienprüfung und Recovery bei Blockaden.

Sobald alle Missionen abgeschlossen sind, nutzt der Bot die verbleibende Rundenzeit (durch die Plakette 100 statt 90 Sekunden) zum zusätzlichen Schneeräumen: Zuerst noch aktive Wehen (je 60 Punkte plus große Freifläche), danach die nächsten verschneiten Zellen. Nicht erreichbare Ziele werden nach wiederholtem Stehenbleiben übersprungen. Der Ergebnisbericht enthält dazu `remainingSnow` und `clearedDrifts`.

Verifizierte Testlauf-Ergebnisse mit `u430 tarron`: Alle Missionen einschließlich Busankunft, beiden Contract-Routen, Rettung, Paket, 3 Sternen und Weihnachtsbaum werden abgeschlossen; die Punktzahl liegt je nach Runde bei etwa 6.700–7.100. Eine Punktzahl von 8.500 ist mit diesem Ansatz nicht erreichbar, da dafür nahezu die gesamte Schneefläche geräumt werden müsste.

## Tests

```bash
npm test
```

Die Tests prüfen den vollständigen Missionsabschluss für verschiedene Runde-IDs und damit verschiedene Sternpositionen.
