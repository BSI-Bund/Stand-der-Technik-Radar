import { expect, test } from '@playwright/test';
import definitions from '../../src/features/radar/taxonomyDefinitions.json' with { type: 'json' };

test.beforeEach(async ({ context, page }) => {
  await context.route('https://api.github.com/**', (route) =>
    route.fulfill({ status: 503, body: 'offline fixture' }),
  );
  await page.goto('./');
  await expect(page.locator('.tree-node').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
});

test('components precede controls and both filters are independent', async ({ page }) => {
  const details = page.locator('#radar-details');
  if (await details.evaluate((el) => el.classList.contains('modern-details'))) {
    await expect(details.locator('h3')).toHaveText([
      'Component Definitions',
      'Catalogs',
      'Groups aus Catalogs',
      'Components aus Component Definitions',
      'Capabilities aus Component Definitions',
    ]);
    return;
  }
  await expect(details.locator('h3')).toHaveText(['Components', 'Controls']);
  await expect(details.locator('.summary-counts span')).toHaveText([
    /Vorkommen/,
    /Components/,
    /Controls/,
  ]);
  await details.getByRole('searchbox').first().fill('does-not-exist-xyz');
  await expect(details.getByRole('region', { name: 'Components: Treffertabelle' })).toContainText(
    'Keine Einträge',
  );
  await expect(
    details.getByRole('region', { name: 'Controls: Treffertabelle' }).locator('tbody tr').first(),
  ).not.toContainText('Keine Einträge');
});

test('definitions for all four levels appear above the term and support Escape', async ({
  page,
}) => {
  const tree = page.getByRole('navigation', { name: 'Taxonomie-Themen' });
  const tooltip = tree.getByRole('tooltip');
  const path = [
    ['Govern', definitions.function.terms.Govern],
    [
      'Governance, Risk & Compliance',
      definitions.technology_domain.terms['Governance, Risk & Compliance'],
    ],
    ['Governance Tooling', definitions.product_category.terms['Governance Tooling']],
    ['GRC Platform', definitions.product_group.terms['GRC Platform']],
  ];
  for (const [index, [label, text]] of path.entries()) {
    const button = tree.locator('.tree-node').filter({ hasText: label }).first();
    await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await button.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip.locator('.tooltip-title')).toHaveText('Definition:');
    await expect(tooltip).toContainText(text);
    await expect(button).toHaveAccessibleDescription('Definition: ' + text);
    const box = (await tooltip.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual((await button.boundingBox())!.y + 1);
    if (index === 0) {
      await page.evaluate(() => window.scrollBy({ top: 16, behavior: 'instant' }));
      await expect.poll(async () => (await tooltip.boundingBox())?.y).toBeCloseTo(box.y - 16, 0);
    }
    await tooltip.hover();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tooltip).toHaveCount(0);
    if (index < path.length - 1) {
      await tree.getByRole('button', { name: label + ': Unterthemen öffnen', exact: true }).click();
    }
  }
  await tree.locator('.tree-node').filter({ hasText: 'GRC Platform' }).click();
  await expect(page.locator('#radar-details .selected-summary h2')).toHaveText('GRC Platform');
  await expect(page.locator('#radar-details h3').first()).toHaveText(
    /Components|Component Definitions/,
  );
});

test('keyboard focus and viewport edges keep the definition readable in dark mode', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.getByRole('button', { name: 'Dunkle Ansicht' }).click();
  const first = page.locator('.tree-node').first();
  const tooltip = page.getByRole('tooltip');
  await first.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await first.hover();
  await expect(tooltip).toBeVisible();
  const box = (await tooltip.boundingBox())!;
  const term = (await first.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.y).toBeGreaterThanOrEqual(term.y + term.height - 1);
  await page.mouse.move(1, 1);
  await expect(tooltip).toHaveCount(0);
  await page.locator('.tree-expander').first().focus();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
  await expect(first).toBeFocused();
  await expect(tooltip).toContainText(definitions.function.terms.Govern);
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
  await expect(first).toBeFocused();
});
