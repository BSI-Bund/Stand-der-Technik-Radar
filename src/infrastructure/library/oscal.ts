import taxonomy from '../../../data/source/taxonomy/stand-der-technik.json' with { type: 'json' };
import type { TaxonomyMapData, TaxonomyMapping, TaxonomyNode } from '../../domain/types';

export const REPOSITORY = 'BSI-Bund/Stand-der-Technik-Bibliothek';
const LEVELS = ['Taxonomy-L1', 'Taxonomy-L2', 'Taxonomy-L3', 'Taxonomy-L4'] as const;
const PALETTE = ['#265DFF', '#0E8F8E', '#7654C8', '#B86500', '#BB3241', '#4262A6'];
type ObjectValue = Record<string, unknown>;
export type Source = {
  path: string;
  sha: string;
  sha256: string;
  kind: 'catalog' | 'component-definition' | null;
  artifactKey?: string;
  objects: number;
  withoutTaxonomy: number;
  mappings: TaxonomyMapping[];
};
export function object(value: unknown): ObjectValue {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Ungültige OSCAL-Struktur.');
  return value as ObjectValue;
}
function list(value: unknown): unknown[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error('Ungültige OSCAL-Liste.');
  return value;
}
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const pathKey = (values: string[]) => values.join('\x1f');
const valid = new Set(taxonomy.entries.map((row) => pathKey(LEVELS.map((level) => row[level]))));
export async function digest(value: string, algorithm = 'SHA-1'): Promise<string> {
  const bytes = await crypto.subtle.digest(algorithm, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
const slugs = new Map<string, Promise<string>>();
function slug(...parts: string[]) {
  const key = pathKey(parts);
  if (!slugs.has(key))
    slugs.set(
      key,
      digest(key).then((hash) => hash.slice(0, 14)),
    );
  return slugs.get(key)!;
}
// Fingerprints of the canonical skill files after CRLF normalization.
export const vocabularyHash = 'e38e12003592e5502872b35189578a61dfcdf084c0487a3dfd5c77afbcd90067';
export const definitionsHash = '8c7175b0a0f292ebb5563bfcf290cb2b63adf31009ff003384053e5ebf9ea538';
export const mappingDir = 'documentation/taxonomy_mappings/';
export function eligiblePath(path: string) {
  return (
    path.startsWith(mappingDir) &&
    path.endsWith('.taxonomy.json') &&
    !path
      .split('/')
      .some((part) => ['archiv', 'beispiel', '.', '..', ''].includes(part.toLowerCase()))
  );
}

const uuidPattern =
  /^(?!00000000-0000-0000-0000-000000000000$)[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/;
const uuid = (value: unknown) => text(value).toLowerCase();
const prefixes = new Set(
  taxonomy.entries.map((row) => pathKey(LEVELS.slice(0, 3).map((level) => row[level]))),
);

/** A mapping describes its own artifact revision, which may differ from the published OSCAL file. */
export async function parseSource(path: string, sha: string, raw: string): Promise<Source> {
  const doc = object(JSON.parse(raw.replace(/^\uFEFF/, '')));
  const source: Source = {
    path,
    sha,
    sha256: await digest(raw.replace(/\r\n/g, '\n'), 'SHA-256'),
    kind: null,
    objects: 0,
    withoutTaxonomy: 0,
    mappings: [],
  };
  if (!eligiblePath(path)) return source;
  const fail = new Error('Ungültige Taxonomie-Zuordnung in ' + path + '.');
  if (doc['schema-version'] !== '2.0')
    throw new Error('Unbekannte Version der Taxonomie-Zuordnungen.');
  const header = object(doc.artifact);
  const type = header.type;
  if (type === 'profile') return source;
  if (type !== 'catalog' && type !== 'component-definition') throw fail;
  const vocabulary = object(doc.taxonomy);
  if (
    vocabulary.name !== taxonomy.name ||
    vocabulary.sha256 !== vocabularyHash ||
    object(vocabulary.definitions).sha256 !== definitionsHash
  )
    throw new Error('Unbekannte Taxonomie oder Definitionsfassung in ' + path + '.');
  const ids = list(header['document-ids']).map((id) => text(object(id).identifier));
  const root = uuid(header.uuid);
  const filename = path.split('/').at(-1)!.slice(0, -'.taxonomy.json'.length).toLowerCase();
  if (
    !uuidPattern.test(root) ||
    !ids.length ||
    ids.some((id) => !id.trim()) ||
    (uuidPattern.test(filename) && !ids.some((id) => id.toLowerCase() === filename)) ||
    !/^[a-f0-9]{64}$/.test(text(header.sha256)) ||
    ['version', 'title', 'last-modified', 'oscal-version'].some(
      (field) => !text(header[field]).trim(),
    )
  )
    throw fail;
  source.kind = type;
  source.artifactKey = type + ':' + root;
  const catalog = type === 'catalog';
  const seen = new Set<string>();
  for (const entry of list(doc.mappings).map(object)) {
    const target = entry.type;
    if (
      target !== 'artifact' &&
      target !== 'group' &&
      target !== 'component' &&
      target !== 'capability'
    )
      throw fail;
    const id = uuid(entry.uuid);
    if (!uuidPattern.test(id) || seen.has(id) || !Array.isArray(entry.paths)) throw fail;
    if (target === 'artifact') {
      if (id !== root) throw fail;
    } else if (
      id === root ||
      (catalog ? target !== 'group' : target !== 'capability' && target !== 'component')
    )
      throw fail;
    const title = text(
      target === 'artifact' ? header.title : target === 'capability' ? entry.name : entry.title,
    );
    if (!title.trim()) throw fail;
    seen.add(id);
    source.objects++;
    if (entry.status === 'unmapped' && !entry.paths.length) {
      source.withoutTaxonomy++;
      continue;
    }
    if (entry.status !== 'mapped' || !entry.paths.length) throw fail;
    const used = new Set<string>();
    const identity = source.artifactKey + ':' + target + ':' + id;
    for (const p of entry.paths.map(object)) {
      const values = LEVELS.slice(0, catalog ? 3 : 4).map((level) => text(p[level]));
      const hash = pathKey(values);
      if (
        values.some((v) => !v || v.includes('\x1f')) ||
        Object.keys(p).length !== values.length ||
        !(catalog ? prefixes : valid).has(hash) ||
        used.has(hash)
      )
        throw fail;
      used.add(hash);
      const [l1, l2, l3, l4] = values;
      const leaf_id = (catalog ? 'function-domain-category:' : 'leaf:') + (await slug(...values));
      source.mappings.push({
        mapping_key: identity + ':' + leaf_id,
        item_type: target,
        identity,
        uuid: id,
        id: text(entry.id) || id,
        title,
        source_type: type,
        document_ids: ids,
        source_title: text(header.title),
        source_uuid: root,
        source_version: text(header.version),
        source_path: path,
        source_origin: 'public',
        source_url: null,
        taxonomy: {
          leaf_id,
          level1: l1,
          level2: l2,
          product_category: l3,
          product_group: l4,
          level3: l4 ?? l3,
        },
      });
    }
  }
  if (!seen.has(root)) throw fail;
  return source;
}
export async function buildRadar(
  sources: Source[],
  revision: string,
  publishedAt: string,
): Promise<TaxonomyMapData> {
  const keys = sources.flatMap((s) => (s.artifactKey ? [s.artifactKey] : []));
  if (sources.length && !keys.length)
    throw new Error('Keine Zuordnungen für Catalogs oder Component Definitions vorhanden.');
  if (new Set(keys).size !== keys.length)
    throw new Error('Doppelte Taxonomie-Zuordnung eines Artefakts.');
  const mappings = sources.flatMap((source) =>
    source.mappings.map((mapping) => ({
      ...mapping,
      source_url: `https://github.com/${REPOSITORY}/blob/${revision}/${mapping.source_path.split('/').map(encodeURIComponent).join('/')}`,
    })),
  );
  const byNode = new Map<string, TaxonomyMapping[]>();
  for (const mapping of mappings) {
    const t = mapping.taxonomy;
    const [f, fd, fc, d, dc] = await Promise.all([
      slug(t.level1),
      slug(t.level1, t.level2),
      slug(t.level1, t.level2, t.product_category!),
      slug(t.level2),
      slug(t.level2, t.product_category!),
    ]);
    for (const key of [
      'root',
      `function:${f}`,
      `function-domain:${fd}`,
      `function-domain-category:${fc}`,
      `domain:${d}`,
      `domain-category:${dc}`,
      ...(t.product_group ? [t.leaf_id] : []),
    ]) {
      if (!byNode.has(key)) byNode.set(key, []);
      byNode.get(key)!.push(mapping);
    }
  }
  const node = (
    id: string,
    label: string,
    level: number,
    kind: TaxonomyNode['kind'],
    color?: string,
    details?: string,
  ): TaxonomyNode => {
    const items = byNode.get(id) ?? [];

    return {
      id,
      label,
      level,
      kind,
      ...(color ? { color } : {}),
      ...(details ? { details } : {}),
      counts: {
        components: items.filter((i) => i.item_type === 'component').length,
        total: items.length,

        groups: items.filter((i) => i.item_type === 'group').length,
        artifacts: items.filter((i) => i.item_type === 'artifact').length,
        capabilities: items.filter((i) => i.item_type === 'capability').length,
      },
      mapping_ids: items.map((item) => item.mapping_key),
      children: [],
    };
  };
  const overview = node('root', 'SdT Taxonomie', 0, 'overview');
  const functions: Record<string, TaxonomyNode> = {};
  const domains: Record<string, TaxonomyNode> = {};
  const overviewFunctions = new Map<string, TaxonomyNode>();
  const functionDomains = new Map<string, TaxonomyNode>();
  const functionCategories = new Map<string, TaxonomyNode>();
  const domainCategories = new Map<string, TaxonomyNode>();
  for (const row of taxonomy.entries) {
    const [l1, l2, l3, l4] = LEVELS.map((level) => row[level]);
    const [f, fd, fc, d, dc, leaf] = await Promise.all([
      slug(l1),
      slug(l1, l2),
      slug(l1, l2, l3),
      slug(l2),
      slug(l2, l3),
      slug(l1, l2, l3, l4),
    ]);
    const [fk, fdk, fck, dk, dck, lk] = [
      `function:${f}`,
      `function-domain:${fd}`,
      `function-domain-category:${fc}`,
      `domain:${d}`,
      `domain-category:${dc}`,
      `leaf:${leaf}`,
    ];
    if (!overviewFunctions.has(fk)) {
      const n = node(fk, l1, 1, 'function', PALETTE[overviewFunctions.size % PALETTE.length]);
      n.view_ref = fk;
      overviewFunctions.set(fk, n);
      overview.children!.push(n);
      functions[fk] = node(fk, l1, 0, 'function');
    }
    const color = overviewFunctions.get(fk)!.color;
    if (!functionDomains.has(fdk)) {
      const n = node(fdk, l2, 2, 'technology_domain', color);
      n.view_ref = dk;
      n.display_weight = Math.max(0.36, n.counts.total);
      overviewFunctions.get(fk)!.children!.push(n);
      const branch = node(fdk, l2, 1, 'technology_domain', color);
      functionDomains.set(fdk, branch);
      functions[fk].children!.push(branch);
    }
    if (!functionCategories.has(fck)) {
      const n = node(fck, l3, 2, 'product_category', color);
      functionCategories.set(fck, n);
      functionDomains.get(fdk)!.children!.push(n);
    }
    functionCategories
      .get(fck)!
      .children!.push(node(lk, l4, 3, 'product_group', color, row.details));
    domains[dk] ??= node(dk, l2, 0, 'technology_domain');
    if (!domainCategories.has(dck)) {
      const n = node(
        dck,
        l3,
        1,
        'product_category',
        PALETTE[domains[dk].children!.length % PALETTE.length],
      );
      domainCategories.set(dck, n);
      domains[dk].children!.push(n);
    }
    const category = domainCategories.get(dck)!;
    category.children!.push(node(lk, l4, 2, 'product_group', category.color, row.details));
  }
  slugs.clear();

  return {
    schema_version: '3.0.0',
    generated_at: publishedAt,
    stats: {
      mapped_total: mappings.length,

      mapped_components: overview.counts.components,

      mapped_groups: overview.counts.groups,
      mapped_artifacts: overview.counts.artifacts,
      mapped_capabilities: overview.counts.capabilities,
    },
    hierarchy: overview,
    views: { overview, functions, domains },
    mappings,
  };
}
