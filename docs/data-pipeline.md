# Datenaufbereitung und Herkunft

## Getrennte Datenstände

Die Radar-Ansicht synchronisiert sich beim Öffnen mit der öffentlichen Bibliothek; siehe [Automatischer Bibliotheksabruf](live-library.md). Für Live-Abruf und Rückfallstand gelten dieselben öffentlichen Zuordnungsdateien. `docs/data-snapshot.json` dokumentiert Revision und Prüfsummen. Die Trendjahre behalten ihren getrennten, redaktionell freigegebenen Stand.

## Nur den Radar-Rückfallstand aktualisieren

```sh
python scripts/sync_repo.py --revision OEFFENTLICHE_COMMIT_ID
python scripts/build_taxonomy_map.py
node scripts/check-data.mjs
```

Der Import mit Node.js 24 und Python verarbeitet das Verzeichnis `documentation/taxonomy_mappings/` mit dem Parser des Browsers. Ohne dieses Verzeichnis bleibt der Rückfallstand beim Standardaufruf erhalten. Bei einer neuen Taxonomiefassung die beiden SHA-256-Werte in `oscal.ts` anhand der LF-normalisierten Taxonomie-JSON und Definitions-CSV prüfen und die Cacheversion anheben.

Die automatische Browser-Aktualisierung benötigt keinen Radar-Build und ändert diese Dateien nicht. Beim redaktionellen Update Datum, Revision und Hash in `docs/data-snapshot.json` mitführen. Das Skript erzeugt auch den lokalen Importbericht.

## Trendmapping redaktionell aktualisieren

```sh
python scripts/sync_repo.py --revision OEFFENTLICHE_COMMIT_ID
python scripts/build_all.py
node scripts/check-data.mjs
npm run check
```

Ohne `--revision` aktualisiert `sync_repo.py` ausdrücklich auf den öffentlichen `main`-Stand. Der normale Frontend-Build ruft dieses Skript nicht auf. `build_all.py` berechnet auch die Trendjahre neu und wird deshalb nur bei einem ausdrücklich beauftragten fachlichen Trendupdate ausgeführt. Es werden rekursiv OSCAL Catalogs aus `control_layer/` und Component Definitions aus `implementation_layer/` gelesen. Fremde JSON-Typen werden ausgeschlossen.

`--extra-catalog ... --publish-extra-catalogs` betrifft ausschließlich zusätzliche Eingaben der redaktionellen Trendberechnung.

## Dateigrenzen

- Versioniert werden Taxonomie, Trend-Packs, Konfiguration, Schemas und UI-Snapshots.
- Lokal: Bibliotheks-Checkout, Original-PDF/XLSX, normalisierte Zwischenstände, vollständige Mappingdaten und Importdiagnostik.
- Öffentlich: Taxonomieprojektion, Manifest und je Trendjahr Pack/Anzeigedaten. `public_data.py` entfernt doppelte interne Belege. Die ursprünglichen Zuordnungswerte bleiben erhalten.

Original-PDFs werden nicht mit dem Quellcodeexport übertragen. Wer PDF-Extraktion benötigt, stellt die in den Trend-Packs benannten Quellen lokal bereit und installiert `pdftotext` (Poppler). Der reguläre Datenbuild verwendet die bereits redaktionell gepflegten Trend-Packs.

## Neues Trendjahr

`python scripts/init_trend_pack.py --year YYYY` erzeugt eine Vorlage. Quellen, Themen, Facetten und Begriffe fachlich prüfen; anschließend `display.enabled: true` setzen. Der Build ermittelt aktivierte Jahre aus den Packs, ohne fest codierte Jahresliste. Bei entferntem Jahr alte öffentliche Jahresdateien ebenfalls bewusst entfernen; die Dateilistenprüfung meldet Überreste. Nach einem Datenupdate Prüfsummen in `docs/data-snapshot.json`, Dokumentation und Changelog aktualisieren.

## Interner Importbericht

`data/build/taxonomy-map.json` enthält den vollständigen Importbericht mit Revision, SHA-256 je Quelle, Zuordnungen und ausgeschlossenen/ersetzten Dateien. Dieser Bericht ist lokal zu prüfen und bei einer beauftragten neuen Version im Arbeitschat auszugeben; er gehört weder in die Website noch in den öffentlichen Quellcodeexport.
