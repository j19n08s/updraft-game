# Updraft-Lernserver

CrazyGames liefert nur die Spieldateien aus. Gelernte Antworten brauchen einen Server **ausserhalb** (https).
Das Spiel läuft auch ohne ihn: Dann lernt es nur auf dem eigenen Gerät.

## Ablauf
1. Ein Spieler tippt ein Wort, das nicht in der Liste steht → es zählt 30 Punkte («Eigenes») und geht als **Meldung** an den Server (nur Sprache, Kategorie, Text).
2. Der Server legt es in die **Warteschlange**. Für andere Spieler ist es dort noch unsichtbar.
3. Ein geplanter Prüf-Job (siehe `REVIEW.md`, 4× täglich) liest die Warteschlange und entscheidet je Wort: aufnehmen und in alle Sprachen übersetzen, in eine andere Frage einsortieren oder löschen.
4. Das Spiel lädt beim Start nur die **geprüften** Wörter.

## Schnittstellen (`core.mjs`)
- `GET /answers?lang=de` – geprüfte Wörter (öffentlich)
- `POST /report {lang, cat, text}` – Meldung (öffentlich, pro Gerät/Tag begrenzt)
- `GET /admin/pending`, `GET /admin/stats`, `POST /admin/decide` – nur mit `Authorization: Bearer <ADMIN_TOKEN>`

## Hosting
**Cloudflare Worker + KV (empfohlen, gratis und dauerhaft):** `wrangler.toml` im Hauptordner.
Render-Gratis ist ungeeignet: Der Dienst schläft ein und verliert seine Daten bei jedem Neustart.

    npx wrangler kv namespace create ANSWERS      # id in wrangler.toml eintragen
    npx wrangler secret put ADMIN_TOKEN           # langes Zufallsgeheimnis
    npx wrangler deploy

Grenze: KV erlaubt am Tag rund 1000 Schreibvorgänge (jede Meldung und jede Entscheidung schreibt einmal).

**Eigener Node-Server (lokal oder mit Disk):** `ADMIN_TOKEN=… DATA=/pfad/data.json node server/server.mjs`

## Mit dem Spiel verbinden
    $env:VITE_LEARN_URL="https://dein-worker.workers.dev"; npm run build

## CrazyGames
Beim Einreichen den Server nennen. Gesendet werden nur Sprache, Kategorie und der getippte Text.

## Von Hand prüfen
    node tools/review.mjs            Wort für Wort durchgehen (a = aufnehmen, u = andere Kategorie, r = ablehnen)
    node tools/review.mjs list       nur anzeigen
    node tools/review.mjs stats      Zahlen je Sprache
    node tools/review.mjs remove de animal Quokka     freigegebenes Wort wieder entfernen
Das Werkzeug liest Adresse und Geheimnis aus `C:\Users\murij\.updraft\`.
