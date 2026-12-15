# Zuordnungsmethoden

## Taxonomie: explizite Quelldaten

Das Radar liest die Dateien unter `documentation/taxonomy_mappings/**/*.taxonomy.json` gemäß [Schema 2.0](../schemas/taxonomy-mapping.schema.json). Ein Ziel hat entweder den Status `mapped` mit einem oder mehreren vollständigen Pfaden oder `unmapped` mit leerer Pfadliste. Jedes Ziel wird unabhängig bewertet. Die Pfade stammen ausschließlich aus der Zuordnungsdatei.

Bei Catalogs enden die Pfade des Artefakts und seiner obersten Groups auf L3. Ein solcher Treffer zählt für seine Kategorie und deren übergeordnete Knoten. Auf L4 gibt es dafür keinen Treffer. Component Definitions, Capabilities und eigenständige Components erhalten vollständige Pfade bis L4. In Capabilities eingebundene Components, Controls und Untergruppen sind keine eigenen Ziele. Pro Ziel und Pfad zählt eine Zuordnung. Die Tabelle bündelt alle passenden Pfade eines Ziels in einer Zeile.

## Trendmapping: bestehendes Scoring

Das Trendmapping in `scripts/map_trends.py` bleibt unabhängig von der Taxonomie. Es nutzt Wort- und Zeichen-n-Gramm-TF-IDF, direkte Trendbegriffe, lexikalische Ähnlichkeit und Facetten. Die aktuelle Scoreformel im Code lautet:

```text
0.30 × min(1, semantic × 1.7)
+ 0.34 × term
+ 0.12 × lexical
+ 0.14 × facet
+ 0.10 × title_hit
```

Anschließend können direkte Anker- und Titelbelege einen Mindestwert herstellen; negative Schlüsselwörter senken den Score. Ein Mapping wird nur bei mindestens 0,60 **und** ausreichender fachlicher Evidenz akzeptiert. Die Stufen aus `data/configs/mapping-thresholds.yaml` sind `strong` ab 0,82, `medium` ab 0,70 und `weak` ab 0,60. Pro Objekt werden höchstens drei Trends ausgegeben.

Hinweis: Der historische `weights`-Block in der Konfigurationsdatei wird von der aktuellen Scorefunktion nicht eingelesen; maßgeblich ist der Code. Er wurde im Rahmen der Taxonomie-Umstellung bewusst nicht verändert.
