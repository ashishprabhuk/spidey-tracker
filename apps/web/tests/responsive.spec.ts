import { test, expect } from '@playwright/test';
import {
  VIEWPORTS,
  bootApp,
  runLayoutAudit,
  assertNoHorizontalOverflow,
  assertControlsInViewport,
  assertControlsClickable,
  assertTouchTargets,
  stubNetwork,
  settle,
} from './helpers';

/* ---------------------------------------------------------------------------
   Layout audit across every supported viewport
   --------------------------------------------------------------------------- */

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test('start screen keeps both of its choices reachable', async ({ page }) => {
      await stubNetwork(page);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await settle(page);

      // Both routes out of the start screen must be tappable without
      // scrolling guesswork, at every size.
      const locate = page.getByRole('button', { name: /USE MY LOCATION/i });
      const skip = page.getByRole('button', { name: /Browse without location/i });
      await expect(locate).toBeVisible();
      await expect(skip).toBeVisible();

      await assertNoHorizontalOverflow(page);
      await assertTouchTargets(page);
      await assertControlsClickable(page);

      await page.screenshot({ path: `test-results/shots/boot-${viewport.name}.png` });
    });

    test('opening without location still yields a usable map', async ({ page }) => {
      await bootApp(page, { location: false });
      await expect(page.getByRole('button', { name: 'REPORT' })).toBeVisible();
      await runLayoutAudit(page);
    });

    test('map view has no overflow, clipping or overlapping controls', async ({ page }) => {
      await bootApp(page);
      await runLayoutAudit(page);
      await page.screenshot({ path: `test-results/shots/map-${viewport.name}.png` });
    });

    test('list view is usable and offers a way back to the map', async ({ page }) => {
      await bootApp(page);

      await page.getByRole('button', { name: 'NEARBY' }).click();

      const back = page.getByRole('button', { name: 'Back to the map' });
      await expect(back).toBeVisible();

      await runLayoutAudit(page);
      await page.screenshot({ path: `test-results/shots/list-${viewport.name}.png` });

      await back.click();
      await expect(page.getByRole('button', { name: 'REPORT' })).toBeVisible();
    });

    test('report composer fits the viewport with its actions reachable', async ({ page }) => {
      await bootApp(page);

      await page.getByRole('button', { name: 'REPORT' }).click();
      // Centre of the map is the one spot no overlay occupies at any size.
      await page.locator('.px-map-surface').click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await settle(page);

      // The sticky footer keeps the primary action on screen at every size.
      await expect(page.getByRole('button', { name: 'REVIEW' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Close' })).toBeVisible();

      const box = await dialog.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y).toBeGreaterThanOrEqual(-1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);

      await assertNoHorizontalOverflow(page);
      await assertTouchTargets(page);
      await assertControlsInViewport(page);

      await page.screenshot({ path: `test-results/shots/composer-${viewport.name}.png` });
    });

    test('typing in a dialog text field keeps focus in that field', async ({ page }) => {
      await bootApp(page);

      await page.getByRole('button', { name: 'REPORT' }).click();
      await page.locator('.px-map-surface').click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await settle(page);

      // Scoped to the dialog: the same category names exist as filter chips
      // on the map behind it. Checkpoints deliberately take no free text, so
      // pick one that does.
      await dialog.getByRole('button', { name: 'TRAFFIC', exact: true }).click();

      const details = dialog.getByRole('textbox', { name: /Details/i });
      await expect(details).toBeVisible();
      await details.click();

      // Regression: the dialog's focus trap used to re-run on every render and
      // pull focus to the close button, so only the first character landed.
      await page.keyboard.type('Long queue past the junction');

      await expect(details).toBeFocused();
      await expect(details).toHaveValue('Long queue past the junction');
    });

    test('about dialog is readable and dismissable', async ({ page }) => {
      await bootApp(page);
      await page.getByRole('button', { name: 'About and privacy' }).click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await settle(page);

      const close = page.getByRole('button', { name: 'Close' });
      await expect(close).toBeVisible();

      const box = await close.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(43.5);
      expect(box!.height).toBeGreaterThanOrEqual(43.5);

      await assertNoHorizontalOverflow(page);
      await assertControlsInViewport(page);
      await assertControlsClickable(page);

      await close.click();
      await expect(dialog).toBeHidden();
    });

    test('marker key dialog opens and closes', async ({ page }) => {
      await bootApp(page);
      await page.getByRole('button', { name: 'What the markers mean' }).click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await settle(page);

      await assertNoHorizontalOverflow(page);
      await assertControlsInViewport(page);
      await assertControlsClickable(page);

      await page.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();
    });
  });
}

/* ---------------------------------------------------------------------------
   Behaviour that does not need repeating at every size
   --------------------------------------------------------------------------- */

test.describe('dialog behaviour', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('Escape closes an open dialog', async ({ page }) => {
    await bootApp(page);
    await page.getByRole('button', { name: 'About and privacy' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('dialogs are proper modals and take focus', async ({ page }) => {
    await bootApp(page);
    await page.getByRole('button', { name: 'ARCHIVE' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');

    // Focus must land inside the dialog, not remain on the page behind it.
    const focusInside = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      return !!d && d.contains(document.activeElement);
    });
    expect(focusInside).toBe(true);
  });

  test('clicking the backdrop closes the dialog', async ({ page }) => {
    await bootApp(page);
    await page.getByRole('button', { name: 'About and privacy' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  });

  test('category filters scroll without overflowing the page', async ({ page }) => {
    await bootApp(page);
    await page.getByRole('button', { name: /^WATER$/i }).click();
    await assertNoHorizontalOverflow(page);
  });
});

test.describe('orientation', () => {
  test('landscape phone keeps controls on screen', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await bootApp(page);
    await runLayoutAudit(page);
    await page.screenshot({ path: 'test-results/shots/map-844x390-landscape.png' });
  });
});
