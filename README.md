# Webradio für LG webOS

Eine schlanke Internetradio-App für LG-Fernseher mit webOS (Homebrew).
Die Sender kommen aus der freien Community-Datenbank [radio-browser.info](https://www.radio-browser.info).

*created by page437 with [claude.ai](https://claude.ai)*

## Funktionen

- **Kacheln** (alle frei einstellbar, Standard-Genres): Pop & Hits, Rock, 80er, 90er, Oldies, Schlager, Deutschrap & Hip-Hop, Elektro & Dance, Chill & Lounge, Klassik, Jazz & Blues, Metal, Country, Nachrichten & Talk, Weihnachten, Party & Silvester, Kinder, Regional (RLP & NRW)
- **Suche** nach Sendername *und* Thema, mit Synonymen: „Silvester“ findet auch Sender mit den Schlagwörtern *new year*, *neujahr*, *party*; „Weihnachten“ auch *christmas*, *xmas* usw.
- Deutsche Sender zuerst, sonst nach Beliebtheit sortiert; doppelte Einträge werden zusammengefasst
- **Favoriten** auf den Tasten 1–9 (im Fernseher gespeichert)
- **Zufallssender** (Gelb): spielt einen zufälligen Sender aus der gerade angezeigten Liste – im Genre aus dem Genre, nach einer Suche aus den Treffern, auf der Startseite aus den Favoriten
- Nach einer Suche übernimmt „＋ Als Kachel übernehmen“ den Suchbegriff als neue Kachel
- **Quellen** im Menü einstellbar: radio-browser.info-Adressen sind Spiegel derselben Datenbank und werden der Reihe nach probiert; andere Server mit derselben Schnittstelle werden zusätzlich abgefragt und zusammengeführt. Neue Quellen werden gleich getestet. Alles löschen ist erlaubt, „Standard-Quellen wiederherstellen“ holt die Standardliste zurück
- **Menü** auf der grünen Taste: Belegung von Gelb und Blau wählen; alle Kacheln umbenennen, löschen, neu anlegen, umfärben (🎨) und verschieben (⇄, dann Pfeiltasten, OK fertig). Neue Kacheln bekommen automatisch eine Farbe, die sich von den Nachbarn abhebt. „Standard-Genres hinzufügen“ holt gelöschte Genres an ihren alten Platz zurück
- **Bildschirm aus** mit der roten Taste: das Panel geht aus, der Ton läuft weiter
- **Uhr** mit Sekunden und Datum oben in der Mitte. Zur vollen Stunde wird sie für einige Sekunden groß. An Silvester zählt sie die letzten 10 Sekunden groß herunter und wünscht um Mitternacht ein frohes neues Jahr
- Sender-Logos aus der Datenbank, ersatzweise das Website-Icon des Senders
- Startet mit dem zuletzt gehörten Sender
- Bedienbar mit Pfeiltasten und mit dem Zeiger der Magic Remote

Die Kacheln speichern nur Name, Farbe und ggf. das Genre – die Senderliste wird bei jedem Öffnen frisch von radio-browser.info geholt. Favoriten (1–9) sind dagegen fest gespeicherte Sender.

## Sender für andere Apps

Das Webradio speichert den zuletzt gehörten Sender in `/media/internal/webradio-sender.json` (braucht den Homebrew Channel mit Root). Andere Apps auf demselben Fernseher können ihn dort lesen und weiterspielen:

```json
{ "version": 1, "playing": true, "name": "…", "url": "…", "fallbackUrl": "…", "logo": "…", "homepage": "…", "codec": "MP3", "bitrate": 128, "stationuuid": "…", "savedAt": 1767000000000 }
```

`playing` ist `false`, wenn das Radio angehalten oder beendet wurde. Wechselt man bei laufendem Radio nur die App, bleibt es `true`.

## Tasten

| Taste | Funktion |
|---|---|
| Pfeile / OK | Navigieren / abspielen (OK auf laufendem Sender = Pause) |
| 1–9 | Favorit abspielen |
| 0 / Stop | Stopp |
| Gelb | Zufallssender aus der angezeigten Liste (im Menü änderbar) |
| Blau | markierten Sender als Favorit speichern bzw. entfernen (im Menü änderbar) |
| Grün | Menü: Farbtasten belegen, Kacheln bearbeiten |
| Rot | Bildschirm aus (jede Taste schaltet ihn wieder ein) |
| Play / Pause | Wiedergabe fortsetzen / anhalten |
| Zurück | eine Ansicht zurück, auf der Startseite zweimal = beenden |

## Voraussetzungen

- LG-Fernseher mit webOS und [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel)
- Für „Bildschirm aus“: Root-Zugang (der Aufruf läuft notfalls über den Exec-Dienst des Homebrew Channels). Ohne Root funktioniert alles andere trotzdem.

Entwickelt und getestet für webOS 6 (2021er Modelle).

## Installation

**Über den Homebrew Channel:** dort in den Einstellungen „Add repository“ wählen und diese Adresse eintragen. Danach steht Webradio in der App-Liste, Updates kommen auf demselben Weg.

```text
https://raw.githubusercontent.com/page437/webos-apps/main/repo.json
```

**Von Hand:**

1. Die `.ipk` aus dem [neuesten Release](https://github.com/page437/webos-webradio/releases/latest) herunterladen.
2. Mit dem [webOS Dev Manager](https://github.com/webosbrew/dev-manager-desktop) auf den Fernseher spielen.
3. **Webradio** am Fernseher öffnen, eine Kachel wählen und einen Sender mit OK starten.

Für eine neue Version genauso vorgehen. Welche Version läuft, steht oben im grünen Menü.

## Selbst bauen

```sh
npm install
npm run package          # erzeugt dist/io.github.page437.webradio_<version>_all.ipk
npm run deploy           # installiert auf den per ares-setup-device eingerichteten Fernseher
npm run launch
```

Die App ist reines HTML/CSS/JavaScript ohne Build-Schritt: `app/index.html`, `app/style.css`, `app/app.js`.

## Hinweise

- Die Senderdaten (Namen, Schlagwörter, Logos) pflegt die Community von radio-browser.info; sie sind nicht immer einheitlich.
- Beim Abspielen meldet die App einen „Klick“ an die Datenbank, wie von radio-browser.info empfohlen; so bleibt die Beliebtheits-Sortierung aktuell.
- Ersatz-Logos werden über den Favicon-Dienst von Google geladen; dabei wird die Website-Adresse des Senders an Google übermittelt.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
