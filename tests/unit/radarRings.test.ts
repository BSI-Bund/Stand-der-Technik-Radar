import { hierarchy } from 'd3-hierarchy';
import { expect, it } from 'vitest';
import { buildRadar, parseSource } from '../../src/infrastructure/library/oscal';
import { withLayoutValue, type ChartNode } from '../../src/features/radar/labels';
import { catalogFiles, componentFiles, definitionPath, mappingPath } from '../libraryFixtures';

async function views(includeComponents: boolean) {
  const files = { ...catalogFiles(), ...componentFiles() };
  const paths: (keyof typeof files)[] = includeComponents
    ? [mappingPath, definitionPath]
    : [mappingPath];
  const sources = await Promise.all(
    paths.map((path) => parseSource(path, 'a'.repeat(40), JSON.stringify(files[path]))),
  );
  return (await buildRadar(sources, 'b'.repeat(40), '2026-12-16T00:00:00Z')).views!;
}

it('keeps the vocabulary intact while pruning empty L4 before partitioning every detail view', async () => {
  const { functions, domains, overview } = await views(false);
  expect(hierarchy(withLayoutValue(overview)).height).toBe(2);
  for (const root of [...Object.values(functions), ...Object.values(domains)]) {
    const tree = hierarchy<ChartNode>(withLayoutValue(root));
    expect(tree.height, root.label).toBe(root.kind === 'function' ? 2 : 1);
    expect(tree.leaves().every((n) => n.data.kind === 'product_category')).toBe(true);
    for (const { data } of tree.leaves())
      expect(data.valueForLayout).toBe(Math.max(0.36, data.counts.total));
    expect(
      hierarchy(root)
        .leaves()
        .every((n) => n.data.kind === 'product_group'),
    ).toBe(true);
  }
});
it('adds only mapped L4 segments in their own branches and counts direct L3 paths once', async () => {
  const { functions, domains } = await views(true);
  for (const root of [...Object.values(functions), ...Object.values(domains)]) {
    const tree = hierarchy<ChartNode>(withLayoutValue(root)).sum((n) => n.valueForLayout ?? 0);
    const groups = tree.descendants().filter((n) => n.data.kind === 'product_group');
    if (root.label === 'Govern' || root.label === 'Governance, Risk & Compliance') {
      expect(groups.map((n) => n.data.label)).toEqual(['GRC Platform', 'ISMS Tool']);
      expect(groups.map((n) => n.value)).toEqual([3, 1]);
      expect(groups[0].parent!.data.valueForLayout).toBe(2);
      expect(groups[0].parent!.value).toBe(6);
    } else expect(groups, root.label).toHaveLength(0);
  }
});
