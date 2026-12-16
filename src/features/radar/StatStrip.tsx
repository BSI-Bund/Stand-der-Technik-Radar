import type { TaxonomyMapData } from '../../domain/types';

export function StatStrip({ data }: { data: TaxonomyMapData }) {
  const topicsWithMatches = new Set(data.mappings.map((mapping) => mapping.taxonomy.leaf_id)).size;
  const stats = [
    {
      label: 'Artefakte',
      value: new Set(data.mappings.filter((m) => m.item_type === 'artifact').map((m) => m.identity))
        .size,
      detail: 'Component Definitions und Catalogs',
    },
    {
      label: 'Zugeordnete Inhalte',
      value: new Set(data.mappings.filter((m) => m.item_type !== 'artifact').map((m) => m.identity))
        .size,
      detail: 'Groups, Components und Capabilities',
    },
    {
      label: 'Themen mit Treffern',
      value: topicsWithMatches,
      detail: 'Kategorien und Produktgruppen',
    },
  ];
  return (
    <section aria-label="Inhalte im Radar">
      <div className="stat-strip">
        {stats.map(({ label, value, detail }) => (
          <article className="stat" key={label}>
            <div>{label}</div>
            <strong>{value.toLocaleString('de-DE')}</strong>
            <p>{detail}</p>
          </article>
        ))}
      </div>
      <p className="stat-note">
        Catalogs sind bis Ebene 3 zugeordnet, Component Definitions bis Ebene 4.
      </p>
    </section>
  );
}
