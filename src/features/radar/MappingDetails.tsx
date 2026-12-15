import { Button } from '../../shared/ui/Button';
import { useDeferredValue, useMemo, useState } from 'react';
import type { TaxonomyMapping, TaxonomyNode } from '../../domain/types';

const PAGE_SIZE = 30;

function findNode(node: TaxonomyNode, id: string): TaxonomyNode | null {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

function pathLabel(row: TaxonomyMapping) {
  const t = row.taxonomy;
  return [t.level1, t.level2, t.product_category, t.product_group].filter(Boolean).join(' › ');
}
function renderPath(match: TaxonomyMapping) {
  return (
    <div className="mapping-path" key={match.mapping_key}>
      {pathLabel(match)}
    </div>
  );
}
function MappingTable({
  modern = false,
  artifact = false,
  title,
  rows,
  allMappings,
}: {
  modern?: boolean;
  artifact?: boolean;
  title: string;
  rows: TaxonomyMapping[];
  allMappings: TaxonomyMapping[];
}) {
  const [query, setQuery] = useState('');
  const [origin, setOrigin] = useState('all');
  const [page, setPage] = useState(1);
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase('de'));
  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        if (origin !== 'all' && row.source_origin !== origin) return false;
        return (
          !deferredQuery ||
          [
            row.id,
            row.identity,
            row.uuid,
            row.source_uuid,
            ...(row.document_ids ?? []),
            row.title,
            row.source_title,
            row.source_path,
            pathLabel(row),
          ].some((value) => (value ?? '').toLocaleLowerCase('de').includes(deferredQuery))
        );
      }),
    [rows, origin, deferredQuery],
  );
  const grouped = useMemo(() => {
    const groups = new Map<string, TaxonomyMapping[]>();
    for (const row of filtered) {
      const key = modern ? row.identity : row.mapping_key;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    }
    return [...groups.values()];
  }, [filtered, modern]);
  const pageCount = Math.max(1, Math.ceil(grouped.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = grouped.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const otherPaths = useMemo(() => {
    const paths = new Map<string, Set<string>>();
    if (modern) return paths;
    for (const mapping of allMappings) {
      const set = paths.get(mapping.identity) ?? new Set<string>();
      set.add(
        [
          mapping.taxonomy.level1,
          mapping.taxonomy.level2,
          mapping.taxonomy.product_category,
          mapping.taxonomy.product_group,
        ].join(' › '),
      );
      paths.set(mapping.identity, set);
    }
    return paths;
  }, [allMappings, modern]);

  return (
    <section className="detail-section">
      <div className="detail-heading">
        <h3>{title}</h3>
        <span>
          {filtered.length} von {rows.length} {modern ? 'Zuordnungen' : 'Vorkommen'}
        </span>
      </div>
      <div className="mapping-filters">
        <label>
          Inhalte durchsuchen{' '}
          <input
            className="kern-form-input__input"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="ID, Titel, Quelle oder Taxonomie"
          />
        </label>
        {!modern && (
          <label>
            Herkunft{' '}
            <select
              className="kern-form-input__select"
              value={origin}
              onChange={(event) => {
                setOrigin(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">Alle Quellen</option>
              <option value="public">Öffentliches Repository</option>
              <option value="manual">Zusatzkatalog</option>
            </select>
          </label>
        )}
      </div>
      <div
        className="table-wrap"
        tabIndex={0}
        role="region"
        aria-label={`${title}: Treffertabelle`}
      >
        <table className="kern-table">
          <thead>
            <tr>
              {modern ? (
                <>
                  <th scope="col">Titel und Quelle</th>
                  <th scope="col">UUID</th>
                  <th scope="col">{artifact ? 'document-id' : 'Artefakt und document-id'}</th>
                  <th scope="col">Taxonomiepfade</th>
                </>
              ) : (
                <>
                  <th scope="col">ID / Titel</th>
                  <th scope="col">Katalog oder Definition</th>
                  <th scope="col">Taxonomiepfad</th>
                  <th scope="col">Identität</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {visible.length ? (
              visible.map((matches) => {
                const row = matches[0];
                if (modern)
                  return (
                    <tr key={row.identity}>
                      <td>
                        <strong>{row.title}</strong>
                        {row.id.replace(/^_/, '') !== row.uuid && <div>{row.id}</div>}
                        {row.source_url && (
                          <div>
                            <a href={row.source_url} target="_blank" rel="noopener noreferrer">
                              Quelldatei öffnen ↗
                            </a>
                          </div>
                        )}
                      </td>
                      <td data-label="UUID" className="uuid-cell">
                        {row.uuid}
                      </td>
                      <td data-label={artifact ? 'document-id' : 'Artefakt und document-id'}>
                        {!artifact && <strong>{row.source_title}</strong>}
                        {row.document_ids?.map((id, index) => (
                          <div className="uuid-cell" key={index}>
                            {id}
                          </div>
                        ))}
                      </td>
                      <td data-label="Taxonomiepfade">
                        {matches.slice(0, 3).map(renderPath)}
                        {matches.length > 3 && (
                          <details>
                            <summary>{matches.length - 3} weitere Pfade</summary>
                            {matches.slice(3).map(renderPath)}
                          </details>
                        )}
                      </td>
                    </tr>
                  );
                const path = pathLabel(row);
                const multiple = (otherPaths.get(row.identity)?.size ?? 0) > 1;
                return (
                  <tr key={row.mapping_key}>
                    <td>
                      <strong>{row.id}</strong>
                      <br />
                      {row.title}
                    </td>
                    <td>
                      <strong>{row.source_title}</strong>
                      <br />
                      <span className="source-kind">
                        {row.source_origin === 'manual'
                          ? 'Zusatzkatalog'
                          : 'Öffentliches Repository'}
                      </span>
                      <br />
                      {row.source_url ? (
                        <a href={row.source_url} target="_blank" rel="noopener noreferrer">
                          Quelldatei öffnen ↗
                        </a>
                      ) : (
                        <span className="source-path">{row.source_path}</span>
                      )}
                    </td>
                    <td>
                      {path}
                      {multiple ? (
                        <div className="multi-path-note">
                          Dieselbe Identität erscheint auch in anderen Taxonomiepfaden.
                        </div>
                      ) : null}
                    </td>
                    <td className="uuid-cell">{row.identity}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="empty-cell">
                  Keine Einträge für diese Filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pageCount > 1 ? (
        <nav className="table-pages" aria-label={`${title}: Seiten`}>
          <Button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Zurück
          </Button>
          <span>
            Seite {currentPage} von {pageCount}
          </span>
          <Button
            type="button"
            disabled={currentPage === pageCount}
            onClick={() => setPage(currentPage + 1)}
          >
            Weiter
          </Button>
        </nav>
      ) : null}
    </section>
  );
}

export function MappingDetails({
  root,
  selectedId,
  mappings,
}: {
  root: TaxonomyNode;
  selectedId: string;
  mappings: TaxonomyMapping[];
}) {
  const selected = findNode(root, selectedId) ?? root;
  const idSet = useMemo(() => new Set(selected.mapping_ids ?? []), [selected]);
  const rows = useMemo(
    () => mappings.filter((mapping) => idSet.has(mapping.mapping_key)),
    [mappings, idSet],
  );
  if (selected.counts.artifacts !== undefined) {
    const groups = [
      [
        'Component Definitions',
        rows.filter((r) => r.item_type === 'artifact' && r.source_type === 'component-definition'),
      ],
      ['Catalogs', rows.filter((r) => r.item_type === 'artifact' && r.source_type === 'catalog')],
      ['Groups aus Catalogs', rows.filter((r) => r.item_type === 'group')],
      ['Components aus Component Definitions', rows.filter((r) => r.item_type === 'component')],
      ['Capabilities aus Component Definitions', rows.filter((r) => r.item_type === 'capability')],
    ] as const;
    return (
      <section className="details-panel modern-details" id="radar-details">
        <div className="selected-summary">
          <div>
            <div className="eyebrow-small">Auswahl</div>
            <h2>{selected.label}</h2>
            <p>
              Jeder zugeordnete Pfad zählt einmal. Ein Artefakt und seine Inhalte können
              unterschiedlichen Themen zugeordnet sein.
            </p>
          </div>
          <div className="summary-counts">
            <strong>{rows.length} Zuordnungen</strong>
          </div>
        </div>
        {['Artefakte', 'Inhalte der Artefakte'].map((heading, index) => (
          <section key={heading} className="result-group">
            <h2>{heading}</h2>
            {groups.slice(index === 0 ? 0 : 2, index === 0 ? 2 : 5).map(([title, items]) =>
              items.length ? (
                <MappingTable
                  key={selected.id + title}
                  modern
                  artifact={index === 0}
                  title={title}
                  rows={items}
                  allMappings={items}
                />
              ) : (
                <section className="detail-section" key={title}>
                  <h3>{title}</h3>
                  <p>Keine Zuordnung für diese Auswahl.</p>
                </section>
              ),
            )}
          </section>
        ))}
      </section>
    );
  }
  const controls = rows.filter((row) => row.item_type === 'control');
  const components = rows.filter((row) => row.item_type === 'component');
  return (
    <section className="details-panel" id="radar-details">
      <div className="selected-summary">
        <div>
          <div className="eyebrow-small">Auswahl</div>
          <h2>{selected.label}</h2>
          <p>
            Gezählt werden Vorkommen pro Quelldatei. Dieselbe Control-Identität kann kontextabhängig
            mehreren Themen zugeordnet sein.
          </p>
        </div>
        <div className="summary-counts">
          <span>{selected.counts.total} Vorkommen</span>
          <span>{selected.counts.components} Components</span>
          <span>{selected.counts.controls} Controls</span>
        </div>
      </div>
      <MappingTable
        key={`${selected.id}-components`}
        title="Components"
        rows={components}
        allMappings={mappings}
      />
      <MappingTable
        key={`${selected.id}-controls`}
        title="Controls"
        rows={controls}
        allMappings={mappings}
      />
    </section>
  );
}
