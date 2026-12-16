import { test, expect, type BrowserContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { catalogFiles, componentFiles, mappingPath } from '../libraryFixtures';
const baseline = JSON.parse(readFileSync('public/generated/taxonomy-map.json', 'utf8'));
const sha = (letter: string) => letter.repeat(40);
function blobs(files: Record<string, unknown>, letter: string) {
  return Object.fromEntries(
    Object.entries(files).map(([key, body]) => [key, { body, sha: sha(letter) }]),
  );
}
async function library(context: BrowserContext) {
  const state = {
    revision: sha('a'),
    files: blobs(catalogFiles(), 'c'),
    failure: 0,
    broken: false,
    raw: [] as string[],
    api: 0,
  };
  await context.route('https://api.github.com/**', async (route) => {
    state.api++;
    if (state.failure) return route.fulfill({ status: state.failure, body: 'Unavailable' });
    const url = route.request().url();
    const body = url.includes('/commits?')
      ? {
          sha: state.revision,
          commit: { committer: { date: '2026-10-14T12:00:00Z' }, tree: { sha: sha('b') } },
        }
      : {
          truncated: false,
          tree: [
            { path: 'control_layer', type: 'tree' },
            { path: 'implementation_layer', type: 'tree' },
            ...Object.entries(state.files).map(([path, file]) => ({
              path,
              sha: file.sha,
              type: 'blob',
              size: JSON.stringify(file.body).length,
            })),
          ],
        };
    await route.fulfill({ json: url.includes('/commits?') ? [body] : body });
  });
  await context.route('https://raw.githubusercontent.com/**', async (route) => {
    const url = route.request().url();
    state.raw.push(url);
    if (state.broken) return route.fulfill({ status: 503, body: 'Broken file' });
    const path = decodeURIComponent(url.split(`/${state.revision}/`)[1]);
    const file = state.files[path];
    await route.fulfill(file ? { json: file.body } : { status: 404, body: 'Not found' });
  });
  return state;
}
test('Viewer link uses the complete name and correct community address', async ({
  page,
  context,
}) => {
  await library(context);
  await page.goto('./');
  await expect(
    page.getByRole('link', { name: 'Zum Stand der Technik-Viewer ↗', exact: true }),
  ).toHaveAttribute('href', 'https://bsi-community.github.io/Stand-der-Technik-Viewer/');
});
test('loads fresh public contents, keeps them cached and only fetches changes on reopening', async ({
  page,
  context,
}) => {
  const state = await library(context);
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  await expect(page.locator('#radar-details')).toContainText('First published group');
  expect(state.raw).toHaveLength(1);
  expect(state.raw[0]).toContain(`/${sha('a')}/`);
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  expect(state.raw).toHaveLength(1);
  expect(state.api).toBe(3);
  state.revision = sha('d');
  Object.assign(state.files, blobs(componentFiles(), 'e'));
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Quellstand ddddddd');
  await expect(page.locator('#radar-details')).toContainText('Live component');
  expect(state.raw).toHaveLength(2);
  state.revision = sha('f');
  state.files = blobs(catalogFiles('Updated published group'), 'f');
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Quellstand fffffff');
  await expect(page.locator('#radar-details')).toContainText('Updated published group');
  await expect(page.locator('#radar-details')).not.toContainText('Live component');
  expect(state.raw).toHaveLength(3);
});
test('network errors retain the latest complete cache with a visible status and successful retry', async ({
  page,
  context,
}) => {
  const state = await library(context);
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  state.failure = 403;
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Aktualisierung nicht möglich');
  await expect(page.getByRole('status')).toContainText('zuletzt erfolgreich geladene Stand');
  await expect(page.locator('#radar-details')).toContainText('First published group');
  state.failure = 0;
  await page.getByRole('button', { name: 'Erneut prüfen' }).click();
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
});
test('partial downloads and invalid taxonomy never replace a complete snapshot', async ({
  page,
  context,
}) => {
  const state = await library(context);
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  state.revision = sha('d');
  state.files[mappingPath].sha = sha('d');
  state.broken = true;
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Aktualisierung nicht möglich');
  await expect(page.locator('#radar-details')).toContainText('First published group');
  state.broken = false;
  state.files[mappingPath].body = { ...catalogFiles()[mappingPath], mappings: [] };
  await page.getByRole('button', { name: 'Erneut prüfen' }).click();
  await expect(page.getByRole('status')).toContainText('Ungültige Taxonomie');
  await expect(page.locator('#radar-details')).toContainText('First published group');
});
test('empty published mappings replace older results, and trend data never triggers a library update', async ({
  page,
  context,
}) => {
  const state = await library(context);
  await page.goto('./#trendmapping-2025');
  await expect(page.locator('.trend-svg')).toBeVisible();
  expect(state.api).toBe(0);
  expect(state.raw).toHaveLength(0);
  await page.getByRole('link', { name: 'Radar', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  state.revision = sha('d');
  const files = catalogFiles();
  for (const row of files[mappingPath].mappings)
    Object.assign(row!, { status: 'unmapped', paths: [] });
  state.files = blobs(files, 'd');
  await page.getByRole('button', { name: 'Erneut prüfen' }).click();
  await expect(page.getByRole('status')).toContainText('Quellstand ddddddd');
  await expect(page.locator('.stat').first()).toContainText('0');
  await expect(page.locator('#radar-details')).not.toContainText('First published group');
});
// Keep each domain within its own test budget. The same label can occur in several
// NIST functions, and D3 orders segments by weight rather than by source order.
type OuterSegment = { label: string; view_ref: string };
const outerSegments: OuterSegment[] = baseline.views.overview.children.flatMap(
  (group: { children: OuterSegment[] }) => group.children,
);
for (const [label, segments] of Map.groupBy(outerSegments, (node) => node.label)) {
  test(`outer-ring selections keep the diagram scroll position – ${label}`, async ({
    page,
    context,
  }) => {
    await context.route('https://api.github.com/**', (route) =>
      route.fulfill({ status: 503, body: 'offline fixture' }),
    );
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto('./');
    await expect(page.locator('.library-status')).toContainText('Aktualisierung nicht möglich');
    const targets = page.locator('.slice').filter({
      has: page.locator(`path > title`, {
        hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
      }),
    });
    await expect(targets).toHaveCount(segments.length);
    for (const [index, node] of segments.entries()) {
      if (index > 0) {
        await page.getByRole('link', { name: 'Zur Radarübersicht' }).click();
        await expect(page.locator('.core-title')).toContainText('SdT');
      }
      const target = targets.nth(index);
      await target.scrollIntoViewIfNeeded();
      let before = await page.evaluate(() => scrollY);
      const point = await target.locator('path').evaluate((element) => {
        const path = element as SVGPathElement;
        const box = path.getBBox();
        const matrix = path.getScreenCTM()!;
        // Pick a filled point inside this actual ring segment, not its bounding-box hole.
        for (let column = 1; column < 20; column++)
          for (let row = 1; row < 20; row++) {
            const point = new DOMPoint(
              box.x + (box.width * column) / 20,
              box.y + (box.height * row) / 20,
            );
            if (!path.isPointInFill(point)) continue;
            const screen = point.matrixTransform(matrix);
            const x = Math.round(screen.x);
            const y = Math.round(screen.y);
            const target = path.closest('.slice');
            if (
              y > 5 &&
              y < innerHeight - 5 &&
              [-1, 0, 1].every((dx) =>
                [-1, 0, 1].every(
                  (dy) => document.elementFromPoint(x + dx, y + dy)?.closest('.slice') === target,
                ),
              )
            )
              return { x, y };
          }
        return null; // Subpixel empty segments remain keyboard-accessible.
      });
      if (point) await page.mouse.click(point.x, point.y);
      else {
        await target.focus();
        before = await page.evaluate(() => scrollY);
        await page.keyboard.press('Enter');
      }
      await expect(page).toHaveURL(new RegExp(encodeURIComponent(node.view_ref)));
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      expect(
        Math.abs((await page.evaluate(() => scrollY)) - before),
        node.label,
      ).toBeLessThanOrEqual(2);
      await expect(page.locator('.core-title')).toContainText(node.label.split(' ')[0]);
    }
  });
}

test('a damaged browser cache is discarded and rebuilt from the public source', async ({
  page,
  context,
}) => {
  const state = await library(context);
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('sdt-radar-library-v1', 1);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('snapshot', 'readwrite');
          tx.objectStore('snapshot').put(
            {
              version: 1,
              revision: 'a'.repeat(40),
              data: { schema_version: '2.0.0', mappings: [] },
              sources: [],
            },
            'current',
          );
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        request.onerror = () => reject(request.error);
      }),
  );
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  await expect(page.locator('#radar-details')).toContainText('First published group');
  expect(state.raw).toHaveLength(2);
});

test('separates artifacts and contents, groups paths, searches document IDs and excludes legacy controls', async ({
  page,
  context,
}) => {
  const state = await library(context);
  Object.assign(state.files, blobs(componentFiles(), 'e'));
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  const details = page.locator('#radar-details');
  await expect(details.locator('h3')).toHaveText([
    'Component Definitions',
    'Catalogs',
    'Groups aus Catalogs',
    'Components aus Component Definitions',
    'Capabilities aus Component Definitions',
  ]);
  await expect(details.locator('tbody tr')).toHaveCount(5);
  await expect(details.locator('tbody').first().locator('.mapping-path')).toHaveCount(2);
  await expect(details).toContainText('Live capability');
  await expect(details).not.toContainText('Zusatzkatalog');
  const search = details.getByRole('searchbox').first();
  await search.fill('555555555552');
  await expect(details.locator('tbody').first()).toContainText('Keine Einträge');
  await expect(details.locator('tbody').nth(1)).toContainText('Live Catalog');
  await search.fill('555555555555');
  await expect(details.locator('tbody').first()).toContainText('Live Components');
  for (const width of [320, 375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await search.clear();
    await search.blur();
    await details.screenshot({
      path: 'artifacts/' + test.info().project.name + '-details-' + width + '.png',
    });
  }
});
test('zoom uses the full panel width while retaining height, scale and circular proportions', async ({
  page,
  context,
}) => {
  await context.route('https://api.github.com/**', (route) =>
    route.fulfill({ status: 503, body: 'offline fixture' }),
  );
  await page.setViewportSize({ width: 1920, height: 1100 });
  await page.goto('./');
  await expect(page.locator('.library-status')).toContainText('Aktualisierung nicht möglich');
  const geometry = () =>
    page.locator('.chart-wrap').evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const panel = element.parentElement!;
      const style = getComputedStyle(panel);
      const available =
        panel.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const svg = element.querySelector('svg')!;
      const circle = svg.querySelector('circle')!.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        available,
        viewWidth: svg.viewBox.baseVal.width,
        viewHeight: svg.viewBox.baseVal.height,
        circleWidth: circle.width,
        circleHeight: circle.height,
      };
    });
  const before = await geometry();
  expect(before.width).toBeGreaterThan(1000);
  expect(Math.abs(before.width - before.available)).toBeLessThan(2);
  expect(before.height).toBe(860);
  await page.getByRole('button', { name: 'Hineinzoomen' }).click();
  await page.getByRole('button', { name: 'Hineinzoomen' }).click();
  const after = await geometry();
  expect(after.height).toBe(before.height);
  expect(after.width).toBe(before.width);
  expect(after.viewWidth / after.viewHeight).toBeCloseTo(after.width / after.height, 3);
  expect(after.circleWidth / after.circleHeight).toBeCloseTo(1, 3);
  expect(after.circleWidth / before.circleWidth).toBeCloseTo(1.36, 2);
  await page
    .locator('.map-panel')
    .screenshot({ path: `artifacts/${test.info().project.name}-wide-zoom.png` });
});
test('waits for publication and switches automatically to L3 and L4 without inheritance', async ({
  page,
  context,
}) => {
  const state = await library(context);
  delete state.files[mappingPath];
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('noch keine Taxonomie-Zuordnungen');
  expect(state.raw).toHaveLength(0);
  state.revision = sha('d');
  state.files = blobs({ ...catalogFiles(), ...componentFiles() }, 'd');
  await page.getByRole('button', { name: 'Erneut prüfen' }).click();
  await expect(page.getByRole('status')).toContainText('Quellstand ddddddd');
  const tree = page.getByRole('navigation', { name: 'Taxonomie-Themen' });
  const details = page.locator('#radar-details');
  for (const label of ['Govern', 'Governance, Risk & Compliance', 'Governance Tooling']) {
    const node = tree.locator('.tree-node').filter({ hasText: label }).first();
    await node.click();
  }
  await expect(details.locator('.selected-summary h2')).toHaveText('Governance Tooling');
  await expect(details).toContainText('First published group');
  await tree.locator('.tree-node').filter({ hasText: 'GRC Platform' }).first().click();
  await expect(details.locator('.selected-summary h2')).toHaveText('GRC Platform');
  await expect(details).not.toContainText('Live Catalog');
  await expect(details).toContainText('Live capability');
});

test('catalog-only Respond and domain charts stop at product categories', async ({
  page,
  context,
}) => {
  await library(context);
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  const chart = page.locator('.sunburst');
  const legend = page.locator('.ring-legend');
  await chart
    .locator('.slice')
    .filter({ has: page.locator('path > title', { hasText: /^Respond$/ }) })
    .press('Enter');
  await expect(chart.locator('.core-title')).toHaveText('Respond');
  await expect(chart).toHaveAccessibleName('Taxonomie-Kreisdiagramm mit zwei Ringen');
  await expect(legend.locator('strong')).toHaveText([
    'NIST-Funktion',
    'Technologiedomänen',
    'Produktkategorien',
  ]);
  await expect(chart.locator('[data-level="4"]')).toHaveCount(0);
  await expect(chart.locator('.slice')).toHaveCount(11);
  await page.setViewportSize({ width: 320, height: 800 });
  await expect
    .poll(() =>
      chart.evaluate((svg) => {
        const frame = svg.getBoundingClientRect();
        return [...svg.querySelectorAll('.slice path')].every((path) => {
          const box = path.getBoundingClientRect();
          return box.left >= frame.left - 1 && box.right <= frame.right + 1;
        });
      }),
    )
    .toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole('button', { name: 'Zur Übersicht', exact: true }).click();
  await chart
    .locator('.slice')
    .filter({ has: page.locator('path > title', { hasText: /^Incident & Crisis Management$/ }) })
    .first()
    .press('Enter');
  await expect(chart).toHaveAccessibleName('Taxonomie-Kreisdiagramm mit einem Ring');
  await expect(legend.locator('strong')).toHaveText(['Technologiedomäne', 'Produktkategorien']);
  await expect(chart.locator('[data-level="4"]')).toHaveCount(0);
  await chart.locator('.slice').first().dispatchEvent('mousemove', { clientX: 150, clientY: 100 });
  await expect(page.locator('.map-panel .tooltip')).toContainText('Level 3');
});

test('the L4 ring follows new and removed mappings without reloading the view', async ({
  page,
  context,
}) => {
  const state = await library(context);
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Mit öffentlicher Bibliothek abgeglichen');
  const chart = page.locator('.sunburst');
  const groups = chart.locator('.slice[data-level="4"]');
  await chart
    .locator('.slice')
    .filter({ has: page.locator('path > title', { hasText: /^Govern$/ }) })
    .press('Enter');
  await expect(chart.locator('.core-title')).toHaveText('Govern');
  await expect(groups).toHaveCount(0);
  state.revision = sha('d');
  Object.assign(state.files, blobs(componentFiles(), 'e'));
  const refresh = page.getByRole('button', { name: 'Erneut prüfen' });
  await refresh.click();
  await expect(chart).toHaveAccessibleName('Taxonomie-Kreisdiagramm mit drei Ringen');
  await expect(page.locator('.ring-legend')).toContainText('Produktgruppen');
  await expect(groups.locator('path > title')).toHaveText(['GRC Platform', 'ISMS Tool']);
  await groups.first().dispatchEvent('mousemove', { clientX: 150, clientY: 100 });
  await expect(page.locator('.map-panel .tooltip')).toContainText('Level 4');
  state.revision = sha('f');
  state.files = blobs(catalogFiles(), 'c');
  await refresh.click();
  await expect(chart).toHaveAccessibleName('Taxonomie-Kreisdiagramm mit zwei Ringen');
  await expect(groups).toHaveCount(0);
  await expect(page.locator('.ring-legend')).not.toContainText('Produktgruppen');
});
