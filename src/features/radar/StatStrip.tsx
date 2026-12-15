import type { TaxonomyMapData } from '../../domain/types';

export function StatStrip({ data }: { data: TaxonomyMapData }) {
  const topicsWithMatches = new Set(data.mappings.map((mapping) => mapping.taxonomy.leaf_id)).size;
  const modern = data.schema_version === '3.0.0';
  const stats = modern
    ? [
        {
          label: 'Artefakte',
          value: new Set(
            data.mappings.filter((m) => m.item_type === 'artifact').map((m) => m.identity),
          ).size,
          detail: 'Component Definitions und Catalogs',
        },
        {
          label: 'Zugeordnete Inhalte',
          value: new Set(
            data.mappings.filter((m) => m.item_type !== 'artifact').map((m) => m.identity),
          ).size,
          detail: 'Groups, Components und Capabilities',
        },
        {
          label: 'Themen mit Treffern',
          value: topicsWithMatches,
          detail: 'Kategorien und Produktgruppen',
        },
      ]
    : [
        {
          label: 'Controls im Radar',
          value: data.stats.mapped_controls,
          detail: 'Anforderungen und Maßnahmen',
        },
        {
          label: 'Components im Radar',
          value: data.stats.mapped_components,
          detail: 'Beschriebene Umsetzungen',
        },
        {
          label: 'Themen mit Treffern',
          value: topicsWithMatches,
          detail: 'Produkt- und Servicegruppen',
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
        {modern
          ? 'Catalogs sind bis Ebene 3 zugeordnet, Component Definitions bis Ebene 4.'
          : 'Ein Control kann in mehreren Katalogen als Treffer erscheinen.'}
      </p>
    </section>
  );
}
