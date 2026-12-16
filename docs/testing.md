# Prüfstrategie

## Automatisch

Die Diagrammtests prüfen für alle NIST-Funktionen und Technologiedomänen, dass leere Produktgruppen keinen Platz belegen und direkte Kategoriezuordnungen genau einmal zählen. Die Browsertests prüfen die Ringe und die Legende bei „Respond“, die Ebenen in den Tooltips sowie das Hinzufügen und Entfernen von L4-Zuordnungen bei laufender Anwendung.

- TypeScript prüft den gesamten `src/`-Baum strikt und ohne explizites `any`.
- ESLint und Prettier prüfen JavaScript/TypeScript und formatierbare Projektdateien; Ruff prüft und formatiert Python.
- Vitest schützt Hash-Navigation, Unterpfad-Auflösung und die deterministische Diagrammanordnung.
- Python-Tests prüfen Taxonomiepfade, Mehrfachvorkommen, den Ausschluss von Inline-Controls, Trendberechnung, Schemas und die öffentliche Projektion. Berechnungen in Tests verwenden isolierte Verzeichnisse.
- Der Build prüft Referenzen zwischen Daten, erlaubte öffentliche Dateien, lokale Pfade, Asset-Links, lokale Schriften und ein JavaScript-Größenbudget.
- Playwright lädt den **Produktionsbuild** unter `/Stand-der-Technik-Radar/` in Chromium, Firefox und WebKit: Datenabruf, KERN/Schrift, Tastaturauswahl, Filter, Deep Links, History, Farbschema, Trendjahre, Fehlerbehandlung und mobile Breiten.

Ein Unit-Test gleicht die Definitionen je Ebene mit den kanonischen Taxonomiepfaden ab. Die Browserprüfungen decken die Tabellenreihenfolge, getrennte Filter, Tooltips auf vier Ebenen, Tastaturfokus, Escape und die Position bei kleinen Bildschirmbreiten ab. Bei Pull Requests laufen die Browsertests zusätzlich zu Linux auf Windows und macOS.

Ausführung siehe `CONTRIBUTING.md`. Browser-Screenshots, Traces und HTML-Reports sind lokale, ignorierte Prüfergebnisse, keine versionierten Nutzdaten. Datenaktualisierung und Veröffentlichung sind getrennte Schritte.

## Manuell

Bei UI-Änderungen Screenshots mindestens bei 320, 375 und 1440 CSS-Pixeln sichten. Reale Diagrammbeschriftungen, lange Inhalte, Fokus und Kontraste prüfen. Bei größeren Datenständen Interaktion und Speicherprofil erneut messen. KERN-Nutzung und automatisierte Tests sind keine Zertifizierung der Barrierefreiheit; die Screenreader-Abnahme bleibt ein eigener Schritt.

## Automatische Bibliotheksaktualisierung

Unit-Tests prüfen den eigenständigen Mapping-Import, stabile Taxonomie-IDs, commitgebundene Abrufe, unveränderte/geänderte/entfernte Dateien, ungültige Taxonomie, leere gültige Bestände, unvollständige Bäume und Abruflimits. Browserprüfungen simulieren GitHub unabhängig vom Netz und prüfen Worker, IndexedDB, Wiederöffnung, atomaren Rückfall und Wiederholung in Chromium, Firefox und WebKit. Die Scrollprüfung läuft je Technologiedomäne als eigener Test. Bei gleichnamigen Außenringsegmenten prüft sie jedes Vorkommen einzeln, je nach Breite per Mausklick oder Tastatur. Der Sprunglink muss in allen Browsern mit dem ersten Druck auf Tab den Fokus erhalten. Enter verschiebt den Fokus zum Hauptinhalt und erhält die gewählte Ansicht. Trendtests verwenden unveränderte lokale Daten.

Der reale öffentliche Stand wurde ergänzend am 14.10.2026 abgerufen und vollständig mit der Python-Pipeline verglichen: Zuordnungen, Taxonomiebäume und SHA-256 stimmen überein. Diese Live-Prüfung ist kein CI-Test, damit externe Änderungen und GitHub-Limits den reproduzierbaren Testlauf nicht beeinflussen.

## Vergleichsbasis

Die Migration wurde mit dem zuvor veröffentlichten lokalen HTML-Datenstand verglichen. Radar-Zuordnungen und sichtbare Trendwerte werden erhalten; lediglich interne/doppelte Felder werden aus den öffentlichen Trenddateien entfernt. Die datierten lokalen Messergebnisse stehen im Migrationsbericht. Keine universelle Laufzeitgarantie aus lokalen Timingmessungen ableiten.

Zusätzliche Regressionen prüfen Zoom und Kreisproportionen, den Abgleich nach einer fehlenden Veröffentlichung, Änderungen nur an der Zuordnungsdatei, ungültige Quellbezüge, die Trennung von L3 und L4 sowie Reihenfolge und Filter der fünf Tabellen. Ein Regressionstest prüft, dass ältere oder fehlende OSCAL-Dateien die Anzeige gültiger Zuordnungen nicht verhindern.
