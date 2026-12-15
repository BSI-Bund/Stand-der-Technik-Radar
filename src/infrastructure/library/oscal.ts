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
  kind: 'catalog' | 'component-definition' | 'control' | null;
  inventory?: Inventory;
  sidecar?: ObjectValue;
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
const mappingDir = 'documentation/taxonomy_mappings/';
export function eligiblePath(path: string): boolean {
  const parts = path.split('/');
  return (
    (/^(control_layer|implementation_layer)\/.+\.json$/i.test(path) ||
      (path.startsWith(mappingDir) && path.endsWith('.taxonomy.json'))) &&
    !parts.some((part) => ['archiv', 'beispiel'].includes(part.toLowerCase())) &&
    !parts.some((part) => ['.', '..', ''].includes(part))
  );
}

type Target = { type: TaxonomyMapping['item_type']; uuid: string; title: string; id: string };
type Inventory = { header: ObjectValue; targets: Target[] };
const uuidPattern =
  /^(?!00000000-0000-0000-0000-000000000000$)[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/;
const uuid = (value: unknown) => text(value).toLowerCase();
function groupId(group: ObjectValue) {
  const ids = list(group.props)
    .map(object)
    .filter((p) => p.name === 'alt-identifier' && (!p.ns || p.ns === 'https://bsi.bund.de/ns/sdt'))
    .map((p) => uuid(p.value))
    .filter((value) => uuidPattern.test(value));
  const id = uuid(group.id).replace(/^_/, '');
  if (uuidPattern.test(id)) ids.push(id);
  if (group.uuid) ids.push(uuid(group.uuid));
  return new Set(ids).size === 1 ? ids[0] : '';
}

function inventory(body: ObjectValue, type: string): Inventory {
  const meta = object(body.metadata ?? {});
  const header = {
    type,
    uuid: uuid(body.uuid),
    title: meta.title,
    version: meta.version,
    'document-ids': meta['document-ids'],
    'last-modified': meta['last-modified'],
    'oscal-version': meta['oscal-version'],
  };
  const targets: Target[] = [
    { type: 'artifact', uuid: header.uuid, title: text(meta.title), id: header.uuid },
  ];
  if (type === 'catalog') {
    for (const group of list(body.groups).map(object)) {
      const key = groupId(group);
      targets.push({
        type: 'group',
        uuid: key,
        id: text(group.id) || key,
        title: text(group.title),
      });
    }
  } else {
    const embedded = new Set<string>();
    for (const cap of list(body.capabilities).map(object)) {
      targets.push({
        type: 'capability',
        uuid: uuid(cap.uuid),
        id: uuid(cap.uuid),
        title: text(cap.name),
      });
      for (const ref of list(cap['incorporates-components']).map(object))
        embedded.add(uuid(ref['component-uuid']));
    }
    for (const component of list(body.components).map(object)) {
      const key = uuid(component.uuid);
      if (!embedded.has(key))
        targets.push({ type: 'component', uuid: key, id: key, title: text(component.title) });
    }
  }
  return { header, targets };
}

export async function parseSource(path: string, sha: string, raw: string): Promise<Source> {
  const doc = object(JSON.parse(raw.replace(/^\uFEFF/, '')));
  const sha256 = await digest(raw.replace(/\r\n/g, '\n'), 'SHA-256');
  const source: Source = {
    path,
    sha,
    sha256,
    kind: null,
    objects: 0,
    withoutTaxonomy: 0,
    mappings: [],
  };
  if (path.startsWith(mappingDir)) {
    if (doc['schema-version'] !== '2.0')
      throw new Error('Unbekannte Version der Taxonomie-Zuordnungen.');
    const type = object(doc.artifact).type;
    if (type === 'profile') return source;
    if (type !== 'catalog' && type !== 'component-definition')
      throw new Error('Unbekannter Artefakttyp.');
    const vocabulary = object(doc.taxonomy);
    if (
      vocabulary.name !== taxonomy.name ||
      vocabulary.sha256 !== vocabularyHash ||
      object(vocabulary.definitions).sha256 !== definitionsHash
    )
      throw new Error('Unbekannte Taxonomie oder Definitionsfassung in ' + path + '.');
    source.sidecar = doc;
  } else {
    const type = path.startsWith('control_layer/') ? 'catalog' : 'component-definition';
    if (doc[type]) {
      source.kind = type;
      source.inventory = inventory(object(doc[type]), type);
      source.objects = source.inventory.targets.length;
      source.withoutTaxonomy = source.objects;
    }
  }
  return source;
}

function identifiers(header: ObjectValue) {
  return list(header['document-ids'])
    .map(object)
    .map((id) => [text(id.scheme), text(id.identifier)])
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
const prefixes = new Set(
  taxonomy.entries.map((row) => pathKey(LEVELS.slice(0, 3).map((level) => row[level]))),
);

/** Rejoin even cached files on every changed revision. Never inherit paths across targets. */
async function resolveMappings(sources: Source[]) {
  const artifacts = sources.filter((s) => s.inventory);
  for (const source of artifacts) {
    source.mappings = [];
    source.withoutTaxonomy = source.objects;
  }
  if (!sources.some((s) => s.sidecar))
    throw new Error('Keine Zuordnungen für Catalogs oder Component Definitions vorhanden.');
  const seen = new Set<string>();
  for (const file of sources) {
    const doc = file.sidecar;
    if (!doc) continue;
    const header = object(doc.artifact);
    const ids = identifiers(header);
    const key = header.type + ':' + uuid(header.uuid);
    const source = artifacts.find(
      (s) =>
        s.kind === header.type &&
        s.inventory!.header.uuid === uuid(header.uuid) &&
        s.sha256 === header.sha256,
    );
    const fail = new Error(
      'Ungültige Taxonomie oder veralteter Artefaktbezug in ' + file.path + '.',
    );
    if (
      !source?.inventory ||
      !uuidPattern.test(uuid(header.uuid)) ||
      seen.has(key) ||
      !ids.length ||
      ids.some((id) => !id[1]) ||
      JSON.stringify(ids) !== JSON.stringify(identifiers(source.inventory.header)) ||
      ['version', 'title', 'last-modified', 'oscal-version'].some(
        (field) => !text(header[field]) || header[field] !== source.inventory!.header[field],
      )
    )
      throw fail;
    seen.add(key);
    const targets = new Map(source.inventory.targets.map((t) => [t.type + ':' + t.uuid, t]));
    if (new Set(source.inventory.targets.map((t) => t.uuid)).size !== source.objects) throw fail;
    const catalog = header.type === 'catalog';
    for (const entry of list(doc.mappings).map(object)) {
      const targetKey = text(entry.type) + ':' + uuid(entry.uuid);
      const target = targets.get(targetKey);
      if (!target || !uuidPattern.test(target.uuid) || !Array.isArray(entry.paths)) throw fail;
      if (
        target.type !== 'artifact' &&
        target.title !== entry[target.type === 'capability' ? 'name' : 'title']
      )
        throw fail;
      if (target.type === 'group' && entry.id !== undefined && target.id !== entry.id) throw fail;
      targets.delete(targetKey);
      if (entry.status === 'unmapped' && !entry.paths.length) continue;
      if (entry.status !== 'mapped' || !entry.paths.length) throw fail;
      source.withoutTaxonomy--;
      const used = new Set<string>();
      for (const path of entry.paths.map(object)) {
        const values = LEVELS.slice(0, catalog ? 3 : 4).map((level) => text(path[level]));
        const hash = pathKey(values);
        if (
          values.some((v) => !v || v.includes('\x1f')) ||
          Object.keys(path).length !== values.length ||
          !(catalog ? prefixes : valid).has(hash) ||
          used.has(hash)
        )
          throw fail;
        used.add(hash);
        const [l1, l2, l3, l4] = values;
        const leaf_id = (catalog ? 'function-domain-category:' : 'leaf:') + (await slug(...values));
        source.mappings.push({
          mapping_key: key + ':' + targetKey + ':' + leaf_id,
          item_type: target.type,
          identity: key + ':' + targetKey,
          uuid: target.uuid,
          id: target.id,
          title: target.title,
          source_type: catalog ? 'catalog' : 'component-definition',
          document_ids: ids.map((id) => id[1]),
          source_title: text(header.title),
          source_uuid: uuid(header.uuid),
          source_path: source.path,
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
    if (targets.size) throw fail;
  }
}
export async function buildRadar(
  sources: Source[],
  revision: string,
  publishedAt: string,
): Promise<TaxonomyMapData> {
  const modern = sources.some((s) => s.sidecar || s.inventory || s.path.startsWith(mappingDir));
  if (modern) await resolveMappings(sources);
  const mappings = sources.flatMap((source) =>
    source.mappings.map((mapping) => ({
      ...mapping,
      source_url:
        mapping.source_origin === 'manual'
          ? null
          : `https://github.com/${REPOSITORY}/blob/${revision}/${mapping.source_path.split('/').map(encodeURIComponent).join('/')}`,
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
    const controls = items.filter((item) => item.item_type === 'control').length;
    return {
      id,
      label,
      level,
      kind,
      ...(color ? { color } : {}),
      ...(details ? { details } : {}),
      counts: {
        controls,
        components: items.filter((i) => i.item_type === 'component').length,
        total: items.length,
        ...(modern
          ? {
              groups: items.filter((i) => i.item_type === 'group').length,
              artifacts: items.filter((i) => i.item_type === 'artifact').length,
              capabilities: items.filter((i) => i.item_type === 'capability').length,
            }
          : {}),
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
  const mappedControls = mappings.filter((item) => item.item_type === 'control').length;
  return {
    schema_version: modern ? '3.0.0' : '2.0.0',
    generated_at: publishedAt,
    stats: {
      mapped_total: mappings.length,
      mapped_controls: mappedControls,
      mapped_components: overview.counts.components,
      ...(modern
        ? {
            mapped_groups: overview.counts.groups,
            mapped_artifacts: overview.counts.artifacts,
            mapped_capabilities: overview.counts.capabilities,
          }
        : {}),
    },
    hierarchy: overview,
    views: { overview, functions, domains },
    mappings,
  };
}
