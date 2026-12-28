# WortPilot V004

## Inhalt
- Alle bisherigen Schreib- und Social-Media-Funktionen aus V003
- Zehn Startsprachen: Deutsch, Kroatisch, Serbisch, Bosnisch, Englisch, Slowenisch, Italienisch, Türkisch, Albanisch und Französisch
- Muttersprache als Standard-Ausgabesprache
- Automatische Erkennung der Eingabesprache durch die KI-Anweisung
- Separate Übersetzen-Funktion
- Import zusätzlicher Sprachpakete als JSON-Datei
- Einstellbarer geschützter Server-Endpunkt
- Cloudflare-Worker-Vorlage für serverseitigen Gemini-Schlüssel

## Start
1. ZIP entpacken.
2. Den Inhalt des Ordners auf GitHub Pages hochladen.
3. Für private Tests kann vorübergehend ein Gemini-API-Schlüssel in Einstellungen eingetragen werden.
4. Für den sicheren Mehrbenutzerbetrieb zuerst `worker.js` als Cloudflare Worker bereitstellen.
5. In WortPilot unter Einstellungen den Endpunkt `https://DEIN-WORKER.workers.dev/api/generate` eintragen.
6. Danach den Gemini-Schlüssel aus dem Browserfeld entfernen.

## Sprachpakete
Zusätzliche Sprachpakete können als JSON importiert werden. Beispiel: `beispiel-sprachpaket.json`.
Format:
```json
{
  "languages": [
    {"code": "pt", "name": "Portugiesisch", "speech": "pt-PT"}
  ]
}
```
Die zehn Startsprachen sind fest eingebaut und bleiben verfügbar.

## Sicherheit – wichtige Einschränkung
- Ein API-Schlüssel, der im Browser gespeichert wird, ist nicht geheim. Der direkte Schlüsselmodus ist nur für private Tests gedacht.
- Der Cloudflare Worker hält `GEMINI_API_KEY` serverseitig als Secret. Der Schlüssel wird nicht an den Browser ausgeliefert.
- Die Admin-/Sprachpaketverwaltung in dieser ersten V004-Ausbaustufe ist eine lokale Importfunktion im Browser. Ein echter zentraler Administratorbereich mit Anmeldung, Rollen und serverseitiger Speicherung muss im nächsten Server-Schritt ergänzt werden. Ein Passwort, das nur im Browser geprüft wird, wäre kein echter Schutz.
- Der Worker ist eine sichere Proxy-Grundlage, aber vor öffentlichem Mehrbenutzerbetrieb müssen zusätzlich Zugriffsschutz, Rate-Limits, erlaubte Domains und Datenschutzregeln eingerichtet werden.

## Datenspeicherung
V004 behält die bisherigen V003 localStorage-Schlüssel für Verlauf, gespeicherte Sätze, API-Testschlüssel, Modell und Design bei. Neue Einstellungen werden unter eigenen WortPilot-Schlüsseln gespeichert. V003 wird nicht verändert.
