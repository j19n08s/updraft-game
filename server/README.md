# Updraft-Lernserver

CrazyGames liefert nur die Spieldateien aus. Der Server für gelernte Antworten muss deshalb
**ausserhalb** laufen und muss **https** haben (das Spiel läuft auf https). Das Spiel spielt auch ohne
ihn: Dann lernt es nur auf dem eigenen Gerät.

## Lokal testen
    node server/server.mjs                      # Port 8787, Daten in server/data.json
    $env:VITE_LEARN_URL="http://localhost:8787"; npm run dev

## Ins Netz (eine der Möglichkeiten)
**Render / Railway / Fly.io (normaler Node-Server):** neues «Web Service» aus diesem Ordner,
Start-Befehl `node server/server.mjs`, einen Speicher («Disk», Pfad z. B. `/data`) einhängen und
`DATA=/data/answers.json` setzen. Ohne Disk gehen die Daten bei jedem Neustart verloren.

**Cloudflare (kostenlos, ohne eigenen Server):** `server/worker.js` als Worker anlegen, einen
KV-Namespace mit dem Bindungsnamen `ANSWERS` verbinden.

## Mit dem Spiel verbinden
Adresse (ohne `/` am Ende) beim Bauen angeben, dann das ZIP für CrazyGames bauen:

    $env:VITE_LEARN_URL="https://dein-server.example"; npm run build

## Regeln des Servers
Ab 3 verschiedenen Geräten (IP) zählt eine Antwort für alle. Pro IP: eine Meldung je Antwort und Tag,
höchstens 40 Meldungen am Tag. Schimpfwörter und Tastaturgekritzel werden abgelehnt, höchstens
20000 Antworten pro Sprache. Hinter einem Proxy muss `x-forwarded-for` gesetzt sein (Render usw. tun das).

## CrazyGames
Beim Einreichen den Server nennen. Gesendet werden nur Sprache, Kategorie und der getippte Text, keine
persönlichen Daten. Das Laden beim Start hat ein 4-Sekunden-Limit und bremst den Spielstart nicht.

## Render, Schritt für Schritt
1. Den Ordner `crazygame4` in ein eigenes GitHub-Repository hochladen (Konto: du).
2. render.com → **New → Blueprint** → das Repository wählen. `render.yaml` legt Dienst und Speicher an.
3. Plan **Starter** (rund 7 USD/Monat) bestätigen: Nur damit gibt es einen Speicher («Disk»).
   Der kostenlose Plan schläft ein und verliert die Daten beim Neustart.
4. Wenn der Dienst «Live» ist, `https://<name>.onrender.com/answers?lang=en` im Browser öffnen: Es muss `{}` erscheinen.
5. Spiel mit dieser Adresse bauen (siehe oben, `VITE_LEARN_URL`) und das ZIP bei CrazyGames hochladen.
