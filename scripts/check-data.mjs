import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
const root = process.argv[2] || 'public/generated';
const read = async (name) => JSON.parse(await readFile(`${root}/${name}`, 'utf8'));
const manifest = await read('ui-manifest.json');
assert.equal(manifest.schema_version, '1.0.0');
assert.ok(manifest.available_years.length > 0);
const expected = new Set(['taxonomy-map.json', 'ui-manifest.json']);
const years = new Set();
for (const entry of manifest.available_years) {
  assert.ok(Number.isInteger(entry.year) && !years.has(entry.year));
  years.add(entry.year);
  for (const [key, kind] of [
    ['trend_pack', 'pack'],
    ['aggregates', 'aggregates'],
  ]) {
    assert.equal(entry[key], `generated/trend-${kind}-${entry.year}.json`);
    expected.add(`trend-${kind}-${entry.year}.json`);
  }
  assert.equal(entry.mappings, undefined);
  const pack = await read(`trend-pack-${entry.year}.json`);
  const agg = await read(`trend-aggregates-${entry.year}.json`);
  assert.equal(pack.year, entry.year);
  assert.equal(agg.year, entry.year);
  const enabled = pack.themes.filter((t) => t.enabled !== false);
  assert.deepEqual(agg.themes.map((t) => t.trend_theme_id).sort(), enabled.map((t) => t.id).sort());
  assert.equal(new Set(agg.themes.map((t) => t.trend_theme_id)).size, agg.themes.length);
  assert.equal(agg.reproducibility, undefined);
  for (const theme of agg.themes) {
    assert.equal(theme.items, undefined);
    assert.equal(theme.counts.controls_total, theme.requirements.length);
    assert.equal(theme.counts.components_total, theme.components.length);
    assert.equal(theme.counts.items_total, theme.requirements.length + theme.components.length);
    for (const field of ['presence_pct', 'depth_pct', 'breadth_pct', 'coverage_pct']) {
      const value = theme.display[field];
      assert.ok(value === null || (Number.isFinite(value) && value >= 0 && value <= 100));
    }
    for (const item of [...theme.requirements, ...theme.components])
      assert.ok(Number.isFinite(item.score) && item.score >= 0 && item.score <= 1);
  }
}
assert.deepEqual(
  (await readdir(root)).sort(),
  [...expected].sort(),
  'Nur freigegebene UI-Dateien dürfen veröffentlicht werden.',
);
const taxonomy = await read('taxonomy-map.json');
assert.equal(taxonomy.schema_version, '3.0.0');
assert.deepEqual(
  Object.keys(taxonomy).sort(),
  ['schema_version', 'generated_at', 'stats', 'hierarchy', 'views', 'mappings'].sort(),
);
assert.deepEqual(
  Object.keys(taxonomy.stats).sort(),
  [
    'mapped_total',

    'mapped_components',
    'mapped_groups',
    'mapped_artifacts',
    'mapped_capabilities',
  ].sort(),
);
assert.equal(taxonomy.stats.mapped_total, taxonomy.mappings.length);
assert.equal(
  taxonomy.stats.mapped_components,
  taxonomy.mappings.filter((m) => m.item_type === 'component').length,
);

for (const type of ['artifact', 'group', 'capability'])
  assert.equal(
    taxonomy.stats['mapped_' + (type === 'capability' ? 'capabilities' : type + 's')],
    taxonomy.mappings.filter((m) => m.item_type === type).length,
  );
for (const m of taxonomy.mappings) {
  assert.ok(['catalog', 'component-definition'].includes(m.source_type));
  assert.ok(
    m.source_version &&
      m.source_path.startsWith('documentation/taxonomy_mappings/') &&
      m.source_path.endsWith('.taxonomy.json'),
  );
  assert.ok(
    m.source_url?.endsWith('/' + m.source_path.split('/').map(encodeURIComponent).join('/')),
  );
  assert.ok(m.document_ids.length && m.uuid && m.source_origin === 'public');
  assert.ok(
    (m.source_type === 'catalog'
      ? ['artifact', 'group']
      : ['artifact', 'component', 'capability']
    ).includes(m.item_type),
  );
  assert.equal(Boolean(m.taxonomy.product_group), m.source_type === 'component-definition');
}
const ids = new Set(taxonomy.mappings.map((m) => m.mapping_key));
assert.equal(ids.size, taxonomy.mappings.length);
function walk(node) {
  const entries = node.mapping_ids || [];
  assert.ok(
    entries.every((id) => ids.has(id)),
    `Unbekannte Zuordnung in ${node.id}`,
  );
  assert.equal(
    node.counts.total,

    node.counts.components +
      (node.counts.groups ?? 0) +
      (node.counts.artifacts ?? 0) +
      (node.counts.capabilities ?? 0),
  );
  for (const child of node.children || []) walk(child);
}
walk(taxonomy.hierarchy);
for (const root of [
  ...Object.values(taxonomy.views.domains),
  ...Object.values(taxonomy.views.functions),
])
  walk(root);
for (const mapping of taxonomy.mappings) {
  if (mapping.source_url)
    assert.ok(
      mapping.source_url.startsWith(
        'https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek/blob/',
      ),
    );
}
for (const name of expected) {
  const content = await readFile(`${root}/${name}`, 'utf8');
  assert.ok(
    !/(?:\/Users\/|\/private\/|\/home\/|[A-Z]:\\Users\\)/.test(content),
    `Lokaler Pfad in ${name}`,
  );
}
console.log(
  `Öffentliche Daten geprüft: ${taxonomy.mappings.length} Radar-Vorkommen, ${years.size} Trendjahre.`,
);
