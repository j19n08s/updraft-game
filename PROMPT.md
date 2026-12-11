# Bau-Prompt: Seltene-Antworten-Quiz «Updraft» für CrazyGames

Hinweis: Auftrag war «ein Fake von krillion.io mit 10 Sprachen, eine davon Deutsch». krillion.io (am 2026-12-11 im Browser durchgespielt) ist ein tägliches Wort-Quiz: 7 Fragen, 25 s pro Antwort, seltene Antworten geben mehr Punkte, jeder Punkt senkt den Taucher um 10 m. Gebaut wird in `crazygame4`. Weil CrazyGames «Fusewall» am 9.12.2026 wegen zu naher Anlehnung abgelehnt hat, bekommt dieses Spiel eigenen Namen, eigene Welt (Heissluftballon steigt in den Himmel statt Taucher im Meer), eigene Grafik, eigene Texte und eigene Stufennamen. Keine Texte, Figuren, Fragen oder Bilder von krillion.io übernehmen.

## Auftrag

Baue in diesem Ordner ein fertiges Browserspiel für CrazyGames und bereite die Abgabe vor. Ziel ist möglichst hoher Werbeumsatz durch viele Spieler, lange Spielzeit, Wiederkehr und freiwillige Rewarded-Ads, nicht durch aufdringliche Werbung. Wenn eine Idee gegen die CrazyGames-Regeln verstösst, gilt die Regel. Antworte kurz auf Deutsch (Schweiz, «ss»). Arbeite Phase für Phase, berichte nach jeder Phase kurz (geprüft / nicht geprüft) und warte auf «weiter».

## Vorlage

Von `..\crazygame3` nur das Gerüst: SDK-Hülle und Werbelogik (`src/sdk.ts`, Teile von `src/game.ts`) samt `tests/ads.test.ts`, `tools/edge.mjs`, Cover-Technik, Aufbau von `ABGABE.md` und `TRENDS.md`. Keine Spielidee, Grafik, Töne, Texte. Andere Ordner nicht ändern.

## Phase 0: Engine (erledigt)

Phaser 4.3.0, TypeScript 7, Vite 8 installiert, Dev-Server `krillrush`/`krillrush-build` (Ports 5177/4177) in `.claude/launch.json` (bei Gelegenheit in `updraft` umbenennen). Node nicht in Git Bash: PowerShell mit neu geladenem PATH.

## Phase 1: Spiel

Zuerst der spielbare Kern (eine Frage, Eingabe, Bewertung, Aufstieg), im Browser testen; danach Tagesrunde, Fortschritt, Speichern, Tutorial.

### Ablauf (aus krillion.io abgeleitet, eigene Ausgestaltung)

- Eine Runde = 7 Fragen («Nenne ein Nudelgericht», «Nenne ein Tier mit Streifen» …). Pro Frage: 3 s Vorschau, dann 25 s Zeit, EINE Antwort tippen, Enter oder Knopf.
- Je seltener die Antwort, desto mehr Punkte, desto höher steigt der Ballon (Höhe = Punkte × 10 m; Höhenmarken und Wolkenschichten als Stufen). Stufen in diesem Spiel: Gemeinplatz 10, Klassiker 20, Geheimtipp 40, Rarität 70, Unikat 100 (eigene Namen, Abstufung darf abweichen).
- Nach jeder Antwort: Stufe, Punkte, kurzer Spruch, «Weiter». Am Ende Abrechnung mit allen Antworten und je einer besseren Alternative («Hätte mehr gegeben: …»). Teilen als Text (kopieren, ohne Links).
- Kein Backend, also keine echten Spielerzahlen: Seltenheit kommt aus einer eigenen, von Hand kuratierten Antwortliste pro Frage und Sprache (je ca. 40–80 Antworten mit Stufe, plus Schreibvarianten). Unscharfes Zuordnen (Gross-/Kleinschreibung, Akzente, Plural, Tippfehler bis Abstand 1–2). Unbekannte Antwort: eigene Stufe «Eigenes» mit mittleren Punkten, höchstens zweimal pro Runde, damit Unsinn nicht gewinnt; Blocklist für Beleidigungen.
- Modi: Tagesrunde (7 Fragen aus festem Datums-Seed, für alle gleich, einmal pro Tag), Endlos (Luftvorrat statt Fragenzahl, 3 Nullen beenden), Archiv der letzten Tage. Keine Bezahlfunktionen.
- Fragen: mindestens 120 pro Sprache, alle in `src/content/<sprache>.ts`, Antwortlisten pro Sprache eigenständig geschrieben (nicht blind übersetzt: Nudelgerichte, Fussballer, Städte hängen vom Land ab).
- Meta: Ballonfarben und Körbe nur über feste Bedingungen (kein Zufall), Tagesserie ohne Verlust-Strafe, Bestwerte, 3 Tagesaufgaben. Höchstens 1 Klick bis ins Spiel, erste Frage in den ersten 5 s.
- Rückmeldung: Ballon steigt animiert, Partikel, WebAudio-Töne, ruhiges Wackeln (abschaltbar), Tastatur und Touch (Bildschirmtastatur: Eingabefeld bleibt sichtbar).

### 10 Sprachen (Oberfläche UND Fragen/Antworten)

Deutsch (Schweiz, «ss»), Englisch (Pflicht und Rückfall), Französisch, Spanisch, Italienisch, Portugiesisch, Niederländisch, Polnisch, Türkisch, Russisch. Oberflächentexte in `src/i18n.ts`. Sprache aus SDK (`user.systemInfo.locale`), sonst `navigator.language`, sonst Englisch; Wahl im Menü speichern. Test: alle 10 Sprachen haben alle Schlüssel, genug Fragen und gültige Antwortlisten.

### Technik

Kein Backend, keine fremden Assets. `base: './'`, relative Pfade. Download unter 20 MB (Ziel unter 5 MB; Inhalte pro Sprache nachladen), höchstens 1500 Dateien. Spielbar 800×450 bis 1920×1080, lesbar bei 821×462, dpr 1. `user-select: none` ausser im Eingabefeld, kein Fullscreen-Knopf. PEGI 12, keine Links zu anderen Seiten. Timer mit festen Zeitschritten, gleich bei 60/120/144 Hz. Lizenzen in `public/assets/third-party-licenses.txt`.

## Phase 2: SDK und Werbung (nur CrazyGames SDK v3)

Vorher lesen: https://docs.crazygames.com/sdk/data/, /sdk/video-ads/, /requirements/ads/.

- `src/sdk.ts` kapselt alles; Spiel läuft auch ohne SDK, bei «disabled» oder Fehlern. loadingStart/Stop; gameplayStart während der Fragen, gameplayStop bei Abrechnung, Menü, Werbung; happytime() sparsam (neue Bestmarke). `settings.muteAudio` beachten. Spielstand über das Data-Modul.
- Werbung: Pause und Eingabesperre ab Anfrage, Ton erst bei adStarted stumm, weiter bei adFinished/adError, Timeout 15 s, Belohnung nur bei adFinished. adsDisabled → nichts anfragen, Knöpfe weg. Adblocker mit `ad.hasAdblock()`: spielbar, Werbeknöpfe weg.
- Midgame nur beim «Weiter» nach der Abrechnung (nach der 3. zählenden Runde, dann alle 3), nie während einer Frage. Rewarded erst ab der 4. Runde, freiwillig: «+10 s für eine Frage» (nur vor der Eingabe, einmal pro Runde), «Zweite Chance bei einer Null» (einmal pro Runde), «Tageshinweis: Kategorie-Tipp». Pro Pause nur eine Anzeige. «Ohne Werbung weiter» sofort sichtbar, gleich gross und gleiche Schrift/Farbe; Knöpfe erst nach 0,5 s aktiv.

## Phase 3: Aussehen im Trend

Trends bei 12–15-Jährigen neu recherchieren (Studien CH/DE, Roblox-Charts, Quiz- und Daily-Spiele, Jugendsprache), Aussehen anpassen, `TRENDS.md` mit Quellen, Zahlen und Einschätzung getrennt. Grenzen: keine Lootboxen/Glücksräder, keine befristeten Angebote, keine verlorenen Serien, kein Auto-Neustart, nicht mehr Werbung als oben, ruhige Effekte bei «reduced motion», keine Vollbildblitze, nicht als Kinderspiel bewerben (ab 13).

## Phase 4: Prüfen

`npm test`: Zuordnung (Schreibvarianten, Tippfehler, Blocklist), Punkte/Höhe, Tages-Seed gleich für alle, Sprachen vollständig, jeder Werbefall. `npm run build` ohne Fehler, keine Konsolenfehler. Durchspielen in 821×462, 800×450, 1920×1080, Maus und nachgeahmtem Touch, in mindestens Deutsch, Englisch und Türkisch (Sonderzeichen). Wegwerf-Profil (`tools/edge.mjs`). Echtes SDK auf localhost. `dist/` prüfen, mit `tar.exe` packen.

## Phase 5: Cover und Videos

Masse vorher in https://docs.crazygames.com/requirements/game-covers/ prüfen. Cover 1920×1080, 800×1200, 800×800, nur Titel, Ecke oben links frei. Videos 1920×1080 und 1080×1620, 15–20 s, höchstens 50 MB, per Edge-Skript.

## Phase 6: Abgabe

`ABGABE.md` wie bei den anderen Spielen. Namensprüfung per Websuche vor der Abgabe («Updraft» ist ein häufiger Name). Anmelden, Passwörter, Bedingungen, Uploads und «Submit» macht der Nutzer selbst. Immer nur ein Spiel gleichzeitig im Portal.

## Fertig, wenn

Tests und Build laufen, Cover, Videos, ZIP, TRENDS.md, ABGABE.md liegen im Ordner, und klar ist, was nur der Nutzer tun kann und was ungeprüft ist.
