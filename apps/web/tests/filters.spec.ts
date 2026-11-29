import { test, expect } from '@playwright/test';
import { bootApp, settle, type SeedReport } from './helpers';

/** Three reports around the default test location (Mumbai). */
const SEED: SeedReport[] = [
  { id: 'r-traffic', category: 'TRAFFIC_CONGESTION', lat: 19.078, lng: 72.879 },
  { id: 'r-water', category: 'WATERLOGGING', lat: 19.074, lng: 72.876 },
  { id: 'r-hazard', category: 'ROAD_HAZARD', lat: 19.08, lng: 72.874 },
];

const markers = (page: import('@playwright/test').Page) => page.locator('.px-marker');

test.use({ viewport: { width: 1024, height: 768 } });

test('seeded reports actually reach the map', async ({ page }) => {
  await bootApp(page, { seed: SEED });
  await expect(markers(page)).toHaveCount(3);
});

test('category chips narrow the map to that category', async ({ page }) => {
  await bootApp(page, { seed: SEED });
  await expect(markers(page)).toHaveCount(3);

  await page.getByRole('button', { name: 'WATER', exact: true }).click();
  await settle(page);
  await expect(markers(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'ALL', exact: true }).click();
  await settle(page);
  await expect(markers(page)).toHaveCount(3);
});

test('searching for a place moves the map without hiding every report', async ({ page }) => {
  await bootApp(page, { seed: SEED });
  await expect(markers(page)).toHaveCount(3);

  // "mumbai" is a place, not report text. Typing it should navigate, not
  // filter the reports away to nothing.
  await page.getByRole('textbox', { name: /Search a city or area/i }).fill('mumbai');
  await page.getByRole('button', { name: 'Go to this place' }).click();
  await settle(page);

  await expect(markers(page)).toHaveCount(3);
});

test('the FILTER button opens something the user can act on', async ({ page }) => {
  await bootApp(page, { seed: SEED });

  await page.getByRole('button', { name: /^FILTER$/ }).click();
  await settle(page);

  // Pressing FILTER with nothing filtered must do something visible.
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('the filter panel narrows by category and by text, and clears', async ({ page }) => {
  await bootApp(page, {
    seed: [
      ...SEED,
      {
        id: 'r-desc',
        category: 'ROAD_CLOSURE',
        description: 'Flyover shut near the junction',
        lat: 19.077,
        lng: 72.881,
      },
    ],
  });
  await expect(markers(page)).toHaveCount(4);

  await page.getByRole('button', { name: /^FILTER$/ }).click();
  const panel = page.getByRole('dialog');
  await expect(panel).toBeVisible();

  // Text filter matches the report's details.
  await panel.getByRole('textbox', { name: /Words in the report/i }).fill('flyover');
  await expect(panel.getByRole('button', { name: /SHOW 1/ })).toBeVisible();
  await panel.getByRole('button', { name: /SHOW 1/ }).click();
  await expect(markers(page)).toHaveCount(1);

  // The console key reflects that filters are on.
  await expect(page.getByRole('button', { name: 'FILTERED' })).toBeVisible();

  // Clearing restores everything.
  await page.getByRole('button', { name: 'FILTERED' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'CLEAR ALL' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /SHOW 4/ }).click();
  await expect(markers(page)).toHaveCount(4);
});

test('a place search and a report filter do not interfere', async ({ page }) => {
  await bootApp(page, { seed: SEED });

  await page.getByRole('button', { name: /^FILTER$/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'WATER', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: /SHOW 1/ }).click();
  await expect(markers(page)).toHaveCount(1);

  // Navigating elsewhere must not disturb the active report filter.
  await page.getByRole('textbox', { name: /Search a city or area/i }).fill('pune');
  await page.getByRole('button', { name: 'Go to this place' }).click();
  await settle(page);

  await expect(page.getByRole('button', { name: 'FILTERED' })).toBeVisible();
});
