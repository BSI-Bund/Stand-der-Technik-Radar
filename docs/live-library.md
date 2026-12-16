# Automatischer Bibliotheksabruf

## Verhalten

Beim Öffnen der Radar-Ansicht, beim Zurückwechseln aus dem Trendmapping und über „Erneut prüfen“ wird `main` von `BSI-Bund/Stand-der-Technik-Bibliothek` ohne Anmeldung geprüft. Der Start zeigt zunächst den verfügbaren lokalen Stand mit laufendem Prüfstatus. Neue öffentliche Veröffentlichungen benötigen keinen Neuaufbau der Radar-Website. Das Trendmapping lädt ausschließlich seine freigegebenen Jahresdateien; seine Zuordnungen werden nicht automatisch neu berechnet.

„Datenstand“ bezeichnet beim Live-Abruf den Commit-Zeitpunkt; beim mitgelieferten Rückfallstand das in der Datei dokumentierte Datum. „Geprüft“ bezeichnet den erfolgreichen Abgleich. Der verlinkte Quellstand und alle Quelldateien verwenden dieselbe unveränderliche Commit-ID. Änderungen während eines Abrufs werden damit nicht zwischen Revisionen vermischt; sie werden beim nächsten Abgleich berücksichtigt.

## Abruf und Cache

1. Ein Worker lädt die aktuelle Commit-ID ohne Browser-HTTP-Cache.
2. Bei gleicher Revision genügt dieser einzelne API-Aufruf; die bereits aufbereitete Darstellung wird wiederverwendet.
3. Bei neuer Revision durchsucht der Worker den vollständigen Git-Baum rekursiv nach `*.taxonomy.json` in `documentation/taxonomy_mappings/`. Die Ordnersegmente `Archiv` und `Beispiel` bleiben ausgeschlossen.
4. Bis zu vier parallele Abrufe laden neue oder geänderte Dateien. Bei unveränderter Blob-ID übernimmt der Worker die aufbereiteten Zuordnungen. Gelöschte Dateien entfallen.
5. Die Datei enthält die Artefaktkennung, Dokumentkennungen, Fassung, Titel und Zielinformationen. Ist der Dateistamm eine UUID, muss diese einer document-id entsprechen. Das Radar lädt keine zusätzlichen OSCAL-Dateien. Die angegebene SHA-256 der OSCAL-Quelle wird auf ihr Format geprüft. Eine Übereinstimmung mit der aktuell veröffentlichten OSCAL-Fassung wird damit weder geprüft noch vorausgesetzt.
6. Der Worker prüft die Fassung von Taxonomie und Definitionen sowie Zieltypen, UUIDs, Artefaktziel, Status und Pfade. Er verwirft die gesamte neue Revision bei Konflikten. Ein vollständiger Bestand ausschließlich mit `unmapped` ist gültig. Profiles bleiben außerhalb des Radars.
7. Cacheversion 3 speichert den geprüften Stand im Radarformat 3.0.0. Ältere Caches werden verworfen. Der mitgelieferte Stand stammt aus demselben Importverfahren.

Der Cache enthält kompakte Extraktionsergebnisse und die fertige Taxonomie, keine vollständigen OSCAL-Rohdokumente. Ohne nutzbaren Browserspeicher funktioniert der Abruf weiterhin; der nächste Aufruf muss dann wieder mehr laden. Bei Änderungen an Parser oder kanonischer Taxonomie die Cacheversion in `storage.ts` und `sync.ts` anheben, damit alte Extraktionsergebnisse nicht weiterverwendet werden.

## Ausfälle und Betriebsgrenzen

Ein Netzfehler, Timeout, unvollständiger Git-Dateibaum oder ungültige Quelle überschreibt keinen funktionierenden Cache. Der letzte vollständige Stand bleibt sichtbar; ohne Cache dient die mitgelieferte `taxonomy-map.json` als Rückfallstand. Die Oberfläche zeigt ausdrücklich „Aktualisierung nicht möglich“. Offlinebetrieb kann keine Aktualität bestätigen. Es gibt keine periodischen Hintergrundabrufe und keine automatischen Wiederholungsschleifen.

GitHub begrenzt unangemeldete REST-Abrufe derzeit auf 60 pro Stunde je öffentlicher IP; mehrere Nutzer hinter demselben Netzwerk teilen dieses Kontingent. Eine unveränderte Revision benötigt einen, eine geänderte Revision zwei REST-Aufrufe; Quelldateien kommen über Raw-URLs. Ein API-Limit wird sichtbar gemeldet. Bei künftig hohem gemeinsamem Nutzungsaufkommen ist ein zentral bereitgestellter öffentlicher Datenindex sinnvoll; geheime Zugriffstokens gehören niemals in den Browser. [GitHub: Abruflimits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

Zum Schutz der Browserressourcen gelten höchstens 4.000 JSON-Dateien, 64 MiB je Datei und 200 MiB Gesamtquelldaten. Metadatenabrufe haben 15 Sekunden, Dateien 30 Sekunden und der gesamte Lauf 90 Sekunden Zeit. Ein abgeschnittener Baum wird nicht als vollständig akzeptiert. Bei Überschreitung bleibt der Rückfallstand gekennzeichnet sichtbar. [GitHub: Git Trees](https://docs.github.com/en/rest/git/trees#get-a-tree).

## Prüfung vom 14.10.2026

Die tatsächliche öffentliche Revision `a12831136f4122a4c43854622180a24f2576a41e` vom 01.10.2026 wurde abgerufen. Die Browser-Extraktion stimmt mit der Python-Pipeline hinsichtlich Zuordnungen, aller Ansichten und SHA-256 der Quelldateien überein. Der mitgelieferte öffentliche Basisstand wurde daraus aktualisiert; anschließend wurde der freigegebene Kernel wieder als getrennte Ergänzung aufgenommen. Die bestehenden Trenddateien sind bytegleich geblieben. Die öffentliche Quelle wird bereits angesprochen; die Veröffentlichung dieser Radar-Version über GitHub Pages wurde damit nicht durchgeführt.

Die lokale Prüfung umfasst 63 Browsertests, 19 TypeScript-Unit-Tests und 17 Python-Tests. Vor Wiederaufnahme des Zusatzkatalogs war in einem echten Chromium-Aufruf der öffentliche Abgleich nach etwa 2,3 Sekunden abgeschlossen; der erneute Aufruf benötigte etwa 0,8 Sekunden und lud keine OSCAL-Dateien erneut. Diese Einzelmessung ist netz- und geräteabhängig und keine allgemeine Zeitgarantie.
