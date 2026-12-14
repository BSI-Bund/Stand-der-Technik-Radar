import { writeFile } from 'node:fs/promises';
import definitions from '../src/features/radar/taxonomyDefinitions.json' with { type: 'json' };

const output = process.argv[2];
if (!output) throw new Error('Zieldatei für die Taxonomie-CSV angeben.');
const rows = [['Level', 'Ebenentitel', 'Begriff', 'Definition']];
for (const { level, title, terms } of Object.values(definitions)) {
  for (const [label, definition] of Object.entries(terms)) {
    rows.push([level, title, label, definition]);
  }
}
const quote = (field) => `"${field.replaceAll('"', '""')}"`;
const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n');
await writeFile(output, `\uFEFF${csv}\r\n`);
