// Use the same parser and node IDs in the offline build and in the browser worker.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { buildRadar, eligiblePath, parseSource } from '../src/infrastructure/library/oscal.ts';

const [, , root, revision, date] = process.argv;
const sources = [];
const skipped_files = [];
for (const folder of ['control_layer', 'implementation_layer', 'documentation/taxonomy_mappings']) {
  const files = await readdir(join(root, folder), { recursive: true, withFileTypes: true });
  const paths = files
    .filter((f) => f.isFile() && /\.json$/i.test(f.name))
    .map((f) => relative(root, join(f.parentPath, f.name)).split(sep).join('/'))
    .sort();
  for (const path of paths) {
    if (!eligiblePath(path)) {
      skipped_files.push({ path, reason: 'excluded' });
      continue;
    }
    const source = await parseSource(path, '', await readFile(join(root, path), 'utf8'));
    if (!source.inventory && !source.sidecar) skipped_files.push({ path, reason: 'other_model' });
    else sources.push(source);
  }
}
if (!sources.some((s) => s.sidecar))
  throw new Error('Keine Taxonomie-Zuordnungen für das Radar vorhanden.');
const result = await buildRadar(sources, revision, date);
result.stats.sources = sources.map((s) => ({
  path: s.path,
  sha256: s.sha256,
  item_type: s.kind ?? 'mapping',
  objects: s.objects,
  mapped: s.objects - s.withoutTaxonomy,
  without_taxonomy: s.withoutTaxonomy,
  paths: s.mappings.length,
}));
result.stats.skipped_files = skipped_files;
result.source_roots = { revision };
process.stdout.write(JSON.stringify(result));
