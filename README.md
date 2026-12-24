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

Parameter: Fahrzeug, Anbaugerät und Runde-ID. Empfohlene Kombination für die Hauptroute: `u430 tarron`.

## Umfang

Der initiale Bot fahren die gelbe Busroute vollständig ab und wartet auf die Busankunft.
