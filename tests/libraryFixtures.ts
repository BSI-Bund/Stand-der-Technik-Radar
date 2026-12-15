import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const taxonomy = JSON.parse(readFileSync('data/source/taxonomy/stand-der-technik.json', 'utf8'));
export const sourcePath = 'control_layer/New/Live-catalog.json';
export const componentPath = 'implementation_layer/New/Live-component_definition.json';
export const mappingPath = 'documentation/taxonomy_mappings/sub/other.taxonomy.json';
export const definitionPath = 'documentation/taxonomy_mappings/component.taxonomy.json';
const id = (n: number) => '11111111-2222-4333-8444-55555555555' + n;
const metadata = (title: string, n: number) => ({
  title,
  version: '1',
  'oscal-version': '1.2.3',
  'last-modified': '2026-10-14T12:00:00Z',
  'document-ids': [{ identifier: id(n) }],
});
const path = (depth: number, i = 0) =>
  Object.fromEntries(
    Array.from({ length: depth }, (_, j) => {
      const key = 'Taxonomy-L' + (j + 1);
      return [key, taxonomy.entries[i][key]];
    }),
  );
function sidecar(
  type: string,
  uuid: string,
  meta: ReturnType<typeof metadata>,
  source: unknown,
  mappings: unknown[],
) {
  return {
    'schema-version': '2.0',
    artifact: {
      type,
      uuid,
      ...meta,
      sha256: createHash('sha256').update(JSON.stringify(source)).digest('hex'),
    },
    taxonomy: {
      name: taxonomy.name,
      sha256: 'e38e12003592e5502872b35189578a61dfcdf084c0487a3dfd5c77afbcd90067',
      namespace:
        'https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek/tree/main/documentation/namespaces',
      definitions: {
        sha256: '8c7175b0a0f292ebb5563bfcf290cb2b63adf31009ff003384053e5ebf9ea538',
        source: 'documentation/namespaces/SdT-Taxonomie-Definitionen.csv',
        href: 'https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek/blob/main/documentation/namespaces/SdT-Taxonomie-Definitionen.csv',
      },
    },
    mappings,
  };
}
export function catalogFiles(title = 'First published group') {
  const catalog = {
    uuid: id(1),
    metadata: metadata('Live Catalog', 2),
    groups: [
      {
        id: 'ASST',
        title,
        props: [{ name: 'alt-identifier', value: id(3) }],
        controls: [{ id: 'test', props: [{ name: 'Taxonomy-L1', value: 'Ignored' }] }],
      },
    ],
  };
  const source = { catalog };
  return {
    [sourcePath]: source,
    [mappingPath]: sidecar('catalog', id(1), catalog.metadata, source, [
      { type: 'artifact', uuid: id(1), status: 'mapped', paths: [path(3)] },
      {
        type: 'group',
        id: 'ASST',
        title,
        uuid: id(3),
        'uuid-source': 'alt-identifier',
        status: 'mapped',
        paths: [path(3)],
      },
    ]),
  };
}
export function componentFiles() {
  const body = {
    uuid: id(4),
    metadata: metadata('Live Components', 5),
    components: [
      { uuid: id(6), title: 'Live component' },
      { uuid: id(7), title: 'Embedded' },
    ],
    capabilities: [
      {
        uuid: id(8),
        name: 'Live capability',
        'incorporates-components': [{ 'component-uuid': id(7) }],
      },
    ],
  };
  const source = { 'component-definition': body };
  return {
    [componentPath]: source,
    [definitionPath]: sidecar('component-definition', id(4), body.metadata, source, [
      { type: 'artifact', uuid: id(4), status: 'mapped', paths: [path(4), path(4, 1)] },
      {
        type: 'component',
        title: 'Live component',
        uuid: id(6),
        status: 'mapped',
        paths: [path(4)],
      },
      {
        type: 'capability',
        name: 'Live capability',
        uuid: id(8),
        status: 'mapped',
        paths: [path(4)],
      },
    ]),
  };
}
