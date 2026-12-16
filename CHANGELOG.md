# Änderungen

## 2026-12-16 – Produktgruppen im Radar

- Das Diagramm zeigt nur Produktgruppen mit Zuordnungen im gewählten Ausschnitt. Ringbreiten und Legende passen sich beim Aktualisieren der Bibliothek an.
- Tooltips zeigen die Taxonomieebene unabhängig von der gewählten Mitte. Auf schmalen Bildschirmen bleibt der Kreis bei Standardzoom vollständig sichtbar.

## 2026-12-16 – Öffentliche Mapping-Dateien als einzige Radarquelle

- Der Abgleich funktioniert auch dann, wenn die separat veröffentlichte OSCAL-Fassung abweicht. Die Tabellen nennen die im Mapping ausgewiesene Version und verlinken auf die Mapping-Datei.
- Der Kernel-G0-Zusatzkatalog und der historische Control-Rückfallstand entfallen. Live-Abruf und mitgelieferter Stand verwenden denselben Parser.

## 2026-12-15 – Separate Taxonomie-Zuordnungen

- Radar und Datenimport lesen Zuordnungen im Format 2.0 aus der öffentlichen Bibliothek und prüfen die zugehörigen OSCAL-Fassungen.
- Die Auswahl trennt Artefakte, Groups, Components und Capabilities. Mehrere Pfade eines Ziels erscheinen zusammen.
- Der historische Stand bleibt bis zur ersten erfolgreichen Synchronisierung verfügbar. Trenddaten bleiben unverändert.

## 2026-12-14 – Browserprüfungen für Windows

- Der Sprunglink „Zum Inhalt springen“ steht explizit am Anfang der Tab-Reihenfolge, auch wenn der Browser normale Links überspringt.
- Die Scrollprüfung testet die Außenringsegmente je Technologiedomäne und erfasst auch mehrfach vorkommende Begriffe einzeln.

## 2026-12-14 – Definitionen in der Taxonomieliste

- Unter dem Radar erscheinen die Components in der Zusammenfassung und den Treffertabellen vor den Controls.
- Für alle 234 Begriffe der vier Ebenen zeigt die Liste deutsche Kurzdefinitionen per Mauszeiger oder Tastaturfokus. Escape schließt den Hinweis.
- Ein CSV-Export verwendet dieselben Definitionen. Zuordnungen und Datenstände bleiben unverändert.
- Browserprüfungen für die Liste und Ergebnistabellen ergänzt. Pull Requests prüfen die Oberfläche zusätzlich auf Windows und macOS.

## 2026-10-14 – Breiter Zoom und vorübergehender Kernel

- Indirekte Build-Abhängigkeiten auf korrigierte Versionen aktualisiert; npm Audit ohne gemeldete Schwachstellen.
- Der Radar-Ausschnitt nutzt die volle Panelbreite bei unveränderter Höhe und unverzerrten Kreisen.
- Lokalen taxonomisierten Kernel als getrennt konfigurierbaren Zusatzkatalog wieder aufgenommen; öffentliche Daten werden weiterhin automatisch aktualisiert.
- Öffentlicher Cache und Zusatzkatalog bleiben getrennt; Deaktivierung ohne Browser-Cache-Löschung möglich.
- README und Migrationscheckliste für das öffentliche Entwicklungsrepository aktualisiert; Export umfasst alle erforderlichen Konfigurations- und Projektionsdateien.

## 2026-10-14 – Öffentliche Bibliothek beim Öffnen aktualisieren

- Viewer-Link auf `bsi-community` korrigiert und vollständig benannt.
- Radar-Auswahl erhält die Scrollposition, einschließlich Außenring-Drilldown.
- Öffentliche Catalogs/Component Definitions per Worker und Revisions-/Dateicache automatisch abgleichen; atomare Übernahme, sichtbarer Rückfallstatus und Wiederholung.
- Mitgelieferten Radar-Rückfallstand auf den geprüften öffentlichen Stand aktualisiert; Trenddateien unverändert.
- Dokumentation und Tests für Aktualisierung, Cache, neue/geänderte/entfernte Dateien und Fehlerfälle ergänzt.

## 1.0.0 – vorbereitet am 14. Oktober 2026

- KERN UX 2.8.2 und lokale Fira Sans; Gestaltung an den Viewer angeglichen.
- Gemeinsamer Kopfbereich, klare Navigation und responsive Arbeitsbereiche.
- Getrennt nachgeladene Radar-/Trendansichten, zwischengespeicherte Daten und weniger wiederholte Diagrammberechnungen.
- Vollständig paginierte Trendtreffer und native Themenauswahl als Diagrammalternative.
- Projektstruktur am Repository-Einstieg, strikt typisierte UI, getrennte Fachansichten und Stylesheets.
- Geprüfte öffentliche Datenprojektion, Python-/Frontend-/Browserprüfungen und GitHub-Pages-Workflow.
- Dokumentation für Bedienung, Datenpflege, Entwicklung und Veröffentlichung erneuert.
- Einzel-HTML-Export entfernt. Fachliche Ausgangsdaten unverändert übernommen.

Noch nicht aus dieser lokalen Migration veröffentlicht. Der nachfolgende Transfer und die Pages-Umstellung sind in `docs/deployment.md` beschrieben.
