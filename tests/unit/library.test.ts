import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  buildRadar,
  parseSource,
  eligiblePath,
  vocabularyHash,
  definitionsHash,
  digest,
} from '../../src/infrastructure/library/oscal';
import { synchronize, type Snapshot } from '../../src/infrastructure/library/sync';
import { catalogFiles, componentFiles, sourcePath, mappingPath } from '../libraryFixtures';
const revision = 'a'.repeat(40);
const tree = 'b'.repeat(40);
const blob = 'c'.repeat(40);
const publishedAt = '2026-10-14T12:00:00Z';
function mockNetwork(files: Record<string, unknown>, head = revision, truncated = false) {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      calls.push(url);
      const body = url.includes('/commits?')
        ? { sha: head, commit: { committer: { date: publishedAt }, tree: { sha: tree } } }
        : url.includes('/git/trees/')
          ? {
              truncated,
              tree: [
                { path: 'control_layer', type: 'tree' },
                { path: 'implementation_layer', type: 'tree' },
                ...Object.entries(files).map(([path, value]) => ({
                  path,
                  sha: blob,
                  type: 'blob',
                  size: new TextEncoder().encode(JSON.stringify(value)).length,
                })),
              ],
            }
          : files[decodeURIComponent(url.split(`/${head}/`)[1])];
      if (body === undefined) return new Response('', { status: 404 });
      return new Response(JSON.stringify(url.includes('/commits?') ? [body] : body));
    }),
  );
  return calls;
}
afterEach(() => vi.unstubAllGlobals());
describe('OSCAL public radar import', () => {
  it('resolves all targets without inheriting catalog mappings on L4 or embedded components', async () => {
    mockNetwork({ ...catalogFiles(), ...componentFiles() });
    const { data } = await synchronize();
    expect(data.stats).toMatchObject({
      mapped_total: 6,
      mapped_groups: 1,
      mapped_components: 1,
      mapped_artifacts: 3,
      mapped_capabilities: 1,
    });
    const domains = Object.values(data.views!.domains);
    const leaves = domains.flatMap((d) => d.children!.flatMap((c) => c.children!));
    expect(leaves.reduce((n, l) => n + l.counts.total, 0)).toBe(4);
    expect(domains.reduce((n, d) => n + d.counts.total, 0)).toBe(6);
    expect(data.mappings[0].source_url).toContain(
      '/blob/' + revision + '/documentation/taxonomy_mappings/',
    );
    expect(data.mappings.some((m) => m.title === 'Embedded')).toBe(false);
  });
  it('rejects missing identifiers, malformed hashes, duplicate and invalid targets and wrong depth', async () => {
    for (const patch of [
      { 'document-ids': [{ identifier: '' }] },
      { sha256: 'bad' },
      { version: '' },
      { uuid: 'other' },
    ]) {
      const files = catalogFiles();
      Object.assign(files[mappingPath].artifact, patch);
      mockNetwork(files);
      await expect(synchronize()).rejects.toThrow('Taxonomie');
    }
    for (const patch of [
      { type: 'control' },
      { status: 'review-required' },
      { paths: [{}] },
      { paths: [] },
    ]) {
      const files = catalogFiles();
      Object.assign(files[mappingPath].mappings[1]!, patch);
      mockNetwork(files);
      await expect(synchronize()).rejects.toThrow('Taxonomie');
    }
    const files = catalogFiles();
    files[mappingPath].mappings.push(files[mappingPath].mappings[1]);
    mockNetwork(files);
    await expect(synchronize()).rejects.toThrow('Taxonomie');
  });
  it('distinguishes missing publication from a complete unmapped inventory', async () => {
    const files = catalogFiles();
    mockNetwork({ [sourcePath]: files[sourcePath] });
    await expect(synchronize()).rejects.toThrow('noch keine');
    for (const row of files[mappingPath].mappings)
      Object.assign(row!, { status: 'unmapped', paths: [] });
    mockNetwork(files);
    expect((await synchronize()).data.stats.mapped_total).toBe(0);
  });
  it('ignores other OSCAL models and wrong layers, retaining established archive policy', async () => {
    expect((await parseSource(sourcePath, blob, '{"profile":{}}')).kind).toBeNull();
    expect(
      (
        await parseSource(
          'implementation_layer/wrong.json',
          blob,
          JSON.stringify(catalogFiles()[sourcePath]),
        )
      ).kind,
    ).toBeNull();
    expect(eligiblePath('control_layer/Archiv/a.json')).toBe(false);
    expect(eligiblePath('control_layer/Beispiel/a.json')).toBe(false);
    expect(eligiblePath('implementation_layer/AWS Beispiel-Components/a.json')).toBe(false);
    expect(eligiblePath('control_layer/../secret.json')).toBe(false);
  });
  it('keeps Python-generated stable node IDs and all views for the bundled canonical taxonomy', async () => {
    const baseline = JSON.parse(readFileSync('public/generated/taxonomy-map.json', 'utf8'));
    const data = await buildRadar([], revision, publishedAt);
    function ids(node: { id: string; children?: unknown[] }): string[] {
      return [node.id, ...(node.children ?? []).flatMap((child) => ids(child as typeof node))];
    }
    expect(ids(data.hierarchy)).toEqual(ids(baseline.hierarchy));
    for (const kind of ['functions', 'domains'] as const)
      for (const [key, value] of Object.entries(data.views![kind]))
        expect(ids(value)).toEqual(ids(baseline.views[kind][key]));
  });
});
describe('atomic fresh revision synchronization', () => {
  it('pins requests and source links to a commit and rechecks only HEAD when unchanged', async () => {
    const calls = mockNetwork(catalogFiles());
    const first = await synchronize();
    expect(first.data.stats.mapped_total).toBe(2);
    expect(calls).toHaveLength(3);
    expect(calls[2]).toContain(`/${revision}/`);
    const next = await synchronize(first);
    expect(calls).toHaveLength(4);
    expect(next.data).toBe(first.data);
    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ cache: 'no-store', credentials: 'omit' }),
    );
  });
  it('reuses unchanged blobs, drops deleted files, accepts a valid empty latest snapshot', async () => {
    mockNetwork(catalogFiles());
    const first = await synchronize();
    const calls = mockNetwork(catalogFiles(), 'd'.repeat(40));
    const second = await synchronize(first);
    expect(calls).toHaveLength(2);
    expect(second.data.mappings[0].source_url).toContain('d'.repeat(40));
    mockNetwork({}, 'e'.repeat(40));
    await expect(synchronize(second)).rejects.toThrow('noch keine');
  });
  it('rejects partial trees and failed files instead of passing off partial results as current', async () => {
    mockNetwork(catalogFiles(), revision, true);
    await expect(synchronize()).rejects.toThrow('vollständigen Dateibaum');
    const calls = mockNetwork(catalogFiles());
    const wrapped = fetch;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, options: RequestInit) =>
        url.includes('raw.githubusercontent.com')
          ? Promise.resolve(new Response('', { status: 503 }))
          : wrapped(url, options),
      ),
    );
    await expect(synchronize()).rejects.toThrow('nicht vollständig erreichbar');
    expect(calls).toHaveLength(2);
  });
  it('reports rate limits while leaving a previous snapshot untouched', async () => {
    mockNetwork(catalogFiles());
    const previous = await synchronize();
    const before = JSON.stringify(previous);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 403 })),
    );
    await expect(synchronize(previous)).rejects.toThrow('begrenzt');
    expect(JSON.stringify(previous)).toBe(before);
  });
  it('adds and changes sources without merging old or manual data', async () => {
    mockNetwork(catalogFiles());
    const previous: Snapshot = await synchronize();
    previous.sources.forEach((s) => (s.sha = '0'.repeat(40)));
    mockNetwork({ ...catalogFiles('Updated'), ...componentFiles() }, 'd'.repeat(40));
    const next = await synchronize(previous);
    expect(next.data.mappings.find((m) => m.item_type === 'group')?.title).toBe('Updated');
    expect(next.data.stats.mapped_components).toBe(1);
    expect(next.data.mappings.every((item) => item.source_origin === 'public')).toBe(true);
  });
});
it('rebuilds paths when only the sidecar changes and keeps the previous snapshot immutable', async () => {
  const files = catalogFiles();
  mockNetwork(files);
  const previous = await synchronize();
  const before = JSON.stringify(previous);
  previous.sources.find((s) => s.path === mappingPath)!.sha = '9'.repeat(40);
  Object.assign(files[mappingPath].mappings[0]!, { status: 'unmapped', paths: [] });
  const calls = mockNetwork(files, 'e'.repeat(40));
  const current = await synchronize(previous);
  expect(calls).toHaveLength(3);
  expect(calls[2]).toContain(mappingPath);
  expect(current.data.mappings.map((m) => m.item_type)).toEqual(['group']);
  expect(previous.data).toEqual(JSON.parse(before).data);
  expect(previous.sources.find((s) => s.path === mappingPath)!.mappings).toHaveLength(2);
});
it('matches normalized CRLF and rejects mismatched taxonomy revisions', async () => {
  const files = catalogFiles();
  const raw = JSON.stringify(files[mappingPath], null, 2);
  const sidecar = await parseSource(mappingPath, blob, raw.replaceAll('\n', '\r\n'));
  expect(sidecar.sha256).toBe(await digest(raw, 'SHA-256'));
  files[mappingPath].taxonomy.sha256 = 'f'.repeat(64);
  mockNetwork(files);
  await expect(synchronize()).rejects.toThrow('Taxonomie');
});

it('pins the taxonomy and definitions hashes to the bundled vocabulary and CSV export', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'radar-csv-'));
  try {
    const csv = join(folder, 'definitions.csv');
    execFileSync(process.execPath, ['scripts/export-taxonomy.mjs', csv]);
    for (const [path, expected] of [
      ['data/source/taxonomy/stand-der-technik.json', vocabularyHash],
      [csv, definitionsHash],
    ]) {
      expect(await digest(readFileSync(path, 'utf8').replaceAll('\r\n', '\n'), 'SHA-256')).toBe(
        expected,
      );
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

it('imports document-id named mappings even when the public OSCAL revision is older or missing', async () => {
  const files = catalogFiles();
  const mapping = files[mappingPath];
  const path =
    'documentation/taxonomy_mappings/' +
    mapping.artifact['document-ids'][0].identifier +
    '.taxonomy.json';
  files[sourcePath].catalog.metadata.version = 'old';
  files[sourcePath].catalog.uuid = 'old';
  const calls = mockNetwork({ [path]: mapping, [sourcePath]: files[sourcePath] });
  const result = await synchronize();
  expect(calls.filter((u) => u.includes('raw.githubusercontent.com'))).toHaveLength(1);
  expect(result.data.mappings[0]).toMatchObject({
    source_version: '1',
    source_uuid: mapping.artifact.uuid,
    source_path: path,
  });
  mockNetwork({ [path]: mapping });
  expect((await synchronize()).data).toEqual(result.data);
  mapping.artifact['document-ids'] = [{ identifier: 'wrong' }];
  mockNetwork({ [path]: mapping });
  await expect(synchronize()).rejects.toThrow('Taxonomie');
});
