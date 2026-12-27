# WortPilot V001

Eigenständige PWA für einen deutschsprachigen Schreibassistenten.

## Enthalten
- Rechtschreibung und Grammatik korrigieren
- Natürlich und in verschiedenen Stilen umschreiben
- Antwortvorschläge erstellen
- Einfaches Deutsch
- Spracheingabe (Browser-Unterstützung erforderlich)
- Vorlesen
- Kopieren, Teilen und Übernehmen
- Rückgängig, lokaler Verlauf und gespeicherte Sätze
- Leicht kärntnerisch gefärbte Sprache
- Smartphone- und PC-Layout
- Installierbare PWA und Offline-Grundgerüst

## Start
Alle Dateien in ein neues GitHub-Repository hochladen und GitHub Pages für den Branch `main`, Ordner `/root` aktivieren. Danach die GitHub-Pages-Adresse öffnen.

Für KI-Funktionen in der App die Einstellungen öffnen und einen Gemini-API-Schlüssel eintragen.

**Sicherheit:** V001 speichert den API-Schlüssel lokal im Browser und sendet KI-Anfragen direkt an Google. Das ist nur für private Tests mit eigenem Schlüssel gedacht. Vor einer öffentlichen Nutzung mit mehreren Personen muss ein Backend mit geschütztem Schlüssel ergänzt werden.

## Dateien
- `index.html` – Oberfläche
- `style.css` – Design
- `app.js` – Funktionen und KI-Anbindung
- `manifest.json` – PWA-Einstellungen
- `sw.js` – Service Worker
- `icon.svg` – App-Symbol
