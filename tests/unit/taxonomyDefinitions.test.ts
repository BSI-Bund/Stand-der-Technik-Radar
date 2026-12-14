import { expect, test } from 'vitest';
import taxonomy from '../../data/source/taxonomy/stand-der-technik.json';
import definitions from '../../src/features/radar/taxonomyDefinitions.json';

test('each canonical term has a short definition for its own level', () => {
  const kinds = ['function', 'technology_domain', 'product_category', 'product_group'] as const;
  expect(Object.keys(definitions)).toEqual(kinds);
  expect(Object.values(definitions).map((group) => group.level)).toEqual(
    Object.keys(taxonomy.valid_values),
  );
  for (const kind of kinds) {
    const { level, terms } = definitions[kind];
    const expected = new Set(taxonomy.entries.map((row) => row[level as keyof typeof row]));
    expect(new Set(Object.keys(terms))).toEqual(expected);
    for (const [label, definition] of Object.entries(terms)) {
      expect(definition.trim(), label).not.toBe('');
      expect(definition.length, label).toBeLessThanOrEqual(160);
    }
  }
});
