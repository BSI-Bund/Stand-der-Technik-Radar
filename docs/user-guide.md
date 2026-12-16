# Stand der Technik-Radar

Das Stand der Technik-Radar ist eine interaktive Übersicht über Inhalte der [Stand-der-Technik-Bibliothek](https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek). Es verbindet zwei unterschiedliche Perspektiven: Das **Radar** ordnet Artefakte und ihre Inhalte in eine vierstufige Taxonomie ein. Das **Trendmapping** zeigt, welche Inhalte thematisch zu ausgewerteten BSI-Trendanalysen passen.

Öffnen Sie das [Radar](https://bsi-bund.github.io/Stand-der-Technik-Radar/) in einem aktuellen Browser. Wechseln Sie oben zwischen „Radar“ und „Trendmapping“. Drücken Sie nach dem Laden Tab und dann Enter, um mit „Zum Inhalt springen“ die Navigation zu überspringen und direkt zum Hauptinhalt zu wechseln.

## Das Radar verstehen

Die Taxonomie umfasst vier Ebenen:

1. NIST-Funktion
2. Technologiedomäne
3. Produktkategorie
4. Produkt- oder Servicegruppe

Die Bibliothek veröffentlicht separate Zuordnungsdateien. Catalogs und ihre Groups reichen bis zur Produktkategorie auf Ebene 3. Component Definitions, ihre eigenständigen Components und ihre Capabilities reichen bis Ebene 4. Ein Treffer für einen Inhalt bedeutet keine automatische Zuordnung des gesamten Artefakts.

In der Gesamtansicht sehen Sie zunächst NIST-Funktionen und Technologiedomänen. Wählen Sie ein Segment aus, um in die tieferen Ebenen zu wechseln und die Unterthemen zu erkunden. Die Diagrammauswahl hält die aktuelle Scrollposition; sie springt nicht zur Ergebnisliste. Zuerst erscheinen **Component Definitions**, dann **Catalogs** mit Titel, UUID und allen Dokumentkennungen (document-id). Darunter stehen Groups aus Catalogs sowie Components und Capabilities aus Component Definitions in getrennten Tabellen. Jede Tabelle lässt sich einzeln durchsuchen.

Der Ring für Produktgruppen (L4) erscheint nur, wenn der gewählte Ausschnitt Zuordnungen zu Produktgruppen enthält. Eine Zuordnung zur Produktkategorie (L3) gilt ausschließlich für diese Kategorie. Ohne L4-Zuordnungen bilden die Produktkategorien den äußeren Ring einer NIST-Funktion oder den einzigen Ring einer Technologiedomäne. Die Ebenennummer im Tooltip bezieht sich immer auf die gesamte Taxonomie. In „Taxonomie als Liste“ bleiben auch Produktgruppen ohne Zuordnungen zugänglich.

In **„Taxonomie als Liste“** öffnen Sie mit „+“ die Unterthemen. Bewegen Sie den Mauszeiger auf einen Begriff oder wechseln Sie mit der Tabulatortaste dorthin. Die Definition erscheint oberhalb des Eintrags. Reicht der Platz am oberen Bildschirmrand nicht aus, erscheint sie darunter. Mit Escape schließen Sie die Definition, ohne die Auswahl zu ändern.

Mit der Segmentsuche finden Sie Themen im Kreisdiagramm. Die Schaltflächen „+“ und „−“ verändern die Ansicht. Beim Heranzoomen nutzt das Diagramm die gesamte verfügbare Panelbreite; seine Höhe und Kreisproportionen bleiben erhalten. „Zur Übersicht“ führt zur Gesamtansicht zurück. In den Detailtabellen können Sie nach UUID, document-id, Titel, Quelle oder Taxonomie suchen. „Mapping öffnen“ zeigt die Zuordnungsdatei auf GitHub. Die Browser-Navigation „Zurück“ und „Vorwärts“ funktioniert auch nach einer Themenauswahl.

### Was die Zahlen bedeuten

Die Übersichtskarten zählen unterschiedliche direkt zugeordnete Artefakte, Inhalte und belegte Taxonomiepfade. Im Diagramm zählt jede Kombination aus Ziel und Pfad einmal. Mehrere Pfade eines Ziels stehen zusammen in einer Tabellenzeile. Lange Listen können Sie aufklappen.

Die angezeigten Mengen beschreiben die im Radar dargestellten Inhalte. Sie sind weder eine Bewertung ihrer Qualität noch ein Nachweis vollständiger Abdeckung eines Themengebiets.

## Das Trendmapping verstehen

Das Trendmapping ist eine **separate, automatisierte thematische Zuordnung** von Controls und Components zu Themen der ausgewerteten BSI-Trendanalysen. Es übernimmt die Taxonomiezuordnung des Radars nicht als Trendzuordnung. Thematische Übereinstimmungen sind Anhaltspunkte für die weitere fachliche Prüfung, keine verbindliche Aussage über Relevanz, Wirksamkeit oder Konformität.

Wählen Sie oben einen verfügbaren Jahrgang und anschließend eine Themenblase oder einen Eintrag unter „Thema auswählen“. Größere Blasen stehen für mehr zugeordnete Inhalte. Rechts erscheinen eine Kurzbeschreibung, die Anzahl der zugeordneten Controls und Components sowie das **Trendprofil**:

- **Präsenz:** Wie viele und wie stark passende Inhalte zugeordnet sind.
- **Tiefe:** Wie belastbar und fachlich tief die Zuordnungen sind.
- **Breite:** Wie viele Teilaspekte des Trends durch Inhalte gestützt werden.
- **Abdeckung:** Zusammenfassende Sicht auf Präsenz, Tiefe und Breite.

Unter „Gemappte Inhalte“ sehen Sie die einzelnen Treffer mit Zuordnungswerten. Die Kennzahlen „Strong“, „Medium“ und „Weak“ fassen die Stärke der automatischen Zuordnungen zusammen. Ein Prozentwert in der Treffertabelle ist ein **Zuordnungswert**, keine Wahrscheinlichkeit und keine Compliance-Bewertung. Die Tabelle zeigt pro Seite 30 Treffer; mit „Weiter“ und „Zurück“ erreichen Sie alle Treffer. Die Kennzahlen beziehen sich auf alle zugeordneten Inhalte.

## Datenstand und Herkunft

Der Datenstand steht oben in der Radar-Ansicht. In den Detailtabellen sehen Sie die Herkunft jedes Treffers; bei öffentlich verfügbaren Quelldateien können Sie die Quelle direkt öffnen. Beim Öffnen wird die öffentliche Bibliothek geprüft. Der Aktualisierungsstatus zeigt, ob der Abgleich erfolgreich war. „Quellstand“ verlinkt die verwendete Revision; „Geprüft“ nennt den letzten erfolgreichen Abgleich. „Datenstand“ bezeichnet den Zeitpunkt der Quellrevision, nicht den heutigen Abruf. Der automatische Abruf verarbeitet öffentliche Catalogs und Component Definitions mit vollständiger gültiger Taxonomie. Das Radar zeigt die Artefaktfassung aus der jeweiligen [öffentlichen Mapping-Datei](https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek/tree/main/documentation/taxonomy_mappings). Die OSCAL-Datei derselben Dokumentfamilie kann einen anderen Versionsstand haben. „Mapping öffnen“ führt zur ausgewerteten JSON-Datei. Bei einem Abruffehler bleibt der letzte vollständige Stand sichtbar. Auch der mitgelieferte Rückfallstand enthält ausschließlich öffentliche Mapping-Daten.

Das Radar ist eine Orientierungshilfe für die Recherche. Für die fachliche Bewertung einer Group, Component oder Capability sollten Sie den vollständigen Inhalt und seine Quellen im jeweiligen Katalog beziehungsweise in der Component Definition lesen.

## Bedienung und Darstellung

Alle Aktionen sind über native Schaltflächen, Links und Auswahlfelder erreichbar. Die Themenliste bietet einen textlichen Zugang zum Radar, das Auswahlfeld „Thema auswählen“ eine Alternative zu den Trendblasen. Enter und Leertaste aktivieren fokussierte Diagrammsegmente. „Zum Inhalt springen“ überspringt den Kopfbereich. Auf schmalen Bildschirmen steht die Themenliste unter dem Diagramm; breite Tabellen lassen sich horizontal verschieben.

Mit „Dunkle Ansicht“ bzw. „Helle Ansicht“ wechseln Sie das Farbschema. Die Präferenz wird, soweit möglich, lokal im Browser gespeichert. Quellenlinks führen zur jeweiligen öffentlichen Quelldatei. „Zum Stand der Technik-Viewer“ öffnet das verwandte Werkzeug zur detaillierten OSCAL-Recherche.

Bei einem Netzfehler oder einem GitHub-Abruflimit bleibt der letzte vollständige Stand sichtbar. Ohne gespeicherten Stand wird der mitgelieferte Rückfallstand angezeigt. Die Oberfläche kennzeichnet dies ausdrücklich; der Stand wird dann nicht als aktuell bestätigt. „Erneut prüfen“, erneutes Öffnen der Radar-Ansicht oder Neuladen prüft wieder auf Veröffentlichungen. Während einer längeren geöffneten Ansicht findet kein periodischer Abruf statt. Der Browser speichert aufbereitete öffentliche Daten lokal; es gibt keine Anmeldung oder Telemetrie.
