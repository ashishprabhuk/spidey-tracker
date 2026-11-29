import { Page, expect } from '@playwright/test';

export const VIEWPORTS = [
  { name: '320x568-small-phone', width: 320, height: 568 },
  { name: '375x667-phone', width: 375, height: 667 },
  { name: '390x844-phone', width: 390, height: 844 },
  { name: '430x932-large-phone', width: 430, height: 932 },
  { name: '768x1024-tablet-portrait', width: 768, height: 1024 },
  { name: '1024x768-tablet-landscape', width: 1024, height: 768 },
  { name: '1366x768-laptop', width: 1366, height: 768 },
  { name: '1920x1080-desktop', width: 1920, height: 1080 },
];

/** Minimum comfortable touch target, matching --tap in index.css. */
export const TAP_MIN = 44;

const MINIMAL_MAP_STYLE = {
  version: 8,
  name: 'test',
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#10265A' } }],
};

/**
 * Makes runs hermetic: no Supabase traffic (so tests never touch the real
 * database) and a self-contained map style (so no tile downloads).
 */
export interface SeedReport {
  id: string;
  category: string;
  description?: string;
  lat: number;
  lng: number;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
}

/** Shapes a seed row the way the `get_signals_in_bbox` RPC returns one. */
function rpcRow(seed: SeedReport) {
  const now = Date.now();
  return {
    id: seed.id,
    owner_id: 'someone-else',
    category: seed.category,
    title: null,
    description: seed.description ?? null,
    priority: seed.priority ?? 'MEDIUM',
    latitude: seed.lat,
    longitude: seed.lng,
    created_at: new Date(now - 60_000).toISOString(),
    expires_at: new Date(now + 60 * 60_000).toISOString(),
    ended_at: null,
    status: 'ACTIVE',
  };
}

export async function stubNetwork(page: Page, seed: SeedReport[] = []) {
  await page.route('**/basemaps.cartocdn.com/**', async (route) => {
    if (route.request().url().includes('style.json')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MINIMAL_MAP_STYLE),
      });
      return;
    }
    await route.abort();
  });

  await page.route('**/*.supabase.co/**', async (route) => {
    const url = route.request().url();

    // The bbox RPC and the table select are the two paths that return
    // reports; everything else (auth, votes) stays an empty array.
    const wantsReports =
      url.includes('get_signals_in_bbox') ||
      url.includes('get_nearby_signals') ||
      url.includes('/rest/v1/signals');

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(wantsReports ? seed.map(rpcRow) : []),
    });
  });
}

/** Loads the app and dismisses the boot screen. */
/**
 * Boots past the start screen. Location is granted by default so the radar
 * and the recentre-on-first-fix path are exercised; pass `location: false`
 * to take the "browse without location" route instead.
 */
export async function bootApp(
  page: Page,
  { location = true, seed = [] }: { location?: boolean; seed?: SeedReport[] } = {}
) {
  await stubNetwork(page, seed);

  if (location) {
    await page.context().grantPermissions(['geolocation']);
    await page.context().setGeolocation({ latitude: 19.076, longitude: 72.8777 });
  } else {
    await page.context().clearPermissions();
  }

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const enter = location
    ? page.getByRole('button', { name: /USE MY LOCATION|OPEN THE MAP$/i })
    : page.getByRole('button', { name: /Browse without location|OPEN THE MAP ANYWAY/i });

  await enter.click({ timeout: 20_000 });
  await expect(enter).toBeHidden();

  await settle(page);
}

/**
 * Settles open/close animations before geometry is measured. Infinite
 * animations (blinking indicators) rule out waiting on getAnimations().
 */
export async function settle(page: Page) {
  await page.waitForTimeout(400);
}

interface Box {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Scrolled out of view inside a scroller — reachable, so not a defect. */
  clipped: boolean;
  /** Lives inside a scrolling container, so partial visibility is intended. */
  inScroller: boolean;
  /** Centre is covered by an unrelated element painted on top. */
  coveredBy: string | null;
}

/**
 * Measures every visible button in one pass: geometry, whether a scrolling
 * ancestor has scrolled it out of view, and what sits on top of its centre.
 */
export async function visibleButtons(page: Page): Promise<Box[]> {
  return page.evaluate(() => {
    const scrollState = (el: Element): { clipped: boolean; inScroller: boolean } => {
      const rect = el.getBoundingClientRect();
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      let node: Element | null = el.parentElement;
      let clipped = false;
      let inScroller = false;

      while (node && node !== document.documentElement) {
        const style = getComputedStyle(node);
        if (/(auto|scroll|hidden)/.test(`${style.overflowX} ${style.overflowY}`)) {
          const r = node.getBoundingClientRect();
          if (cx < r.left - 1 || cx > r.right + 1 || cy < r.top - 1 || cy > r.bottom + 1) {
            clipped = true;
          }
          if (
            node.scrollWidth > node.clientWidth + 1 ||
            node.scrollHeight > node.clientHeight + 1
          ) {
            inScroller = true;
          }
        }
        node = node.parentElement;
      }

      return { clipped, inScroller };
    };

    const describe = (el: Element): string =>
      el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 28) || el.tagName.toLowerCase();

    // While a modal is open, controls behind it are meant to be unreachable.
    // Audit only what is inside the dialog so the inert background does not
    // read as a defect.
    const dialog = document.querySelector('[role="dialog"]');
    const scope: ParentNode = dialog ?? document;

    const out: Box[] = [];

    for (const el of Array.from(scope.querySelectorAll('button'))) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      if (parseFloat(style.opacity || '1') < 0.05) continue;

      const { clipped, inScroller } = scrollState(el);
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;

      let coveredBy: string | null = null;
      const centreOnScreen =
        cx >= 0 && cy >= 0 && cx <= window.innerWidth && cy <= window.innerHeight;

      if (!clipped && centreOnScreen) {
        const topMost = document.elementFromPoint(cx, cy);
        if (topMost && el !== topMost && !el.contains(topMost) && !topMost.contains(el)) {
          coveredBy = describe(topMost);
        }
      }

      out.push({
        label: describe(el),
        x: rect.x,
        y: rect.y,
        w: rect.width,
        h: rect.height,
        clipped,
        inScroller,
        coveredBy,
      });
    }

    return out;
  }) as Promise<Box[]>;
}

export async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(
    overflow.scrollWidth,
    `horizontal overflow: scrollWidth ${overflow.scrollWidth} > clientWidth ${overflow.clientWidth}`
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

export async function assertTouchTargets(page: Page) {
  const buttons = await visibleButtons(page);
  const undersized = buttons.filter((b) => b.w < TAP_MIN - 0.5 || b.h < TAP_MIN - 0.5);

  expect(
    undersized.map((b) => `${b.label} (${Math.round(b.w)}x${Math.round(b.h)})`),
    'controls below the 44px touch minimum'
  ).toEqual([]);
}

/**
 * Hit-tests each control's centre. This catches the real failure a user sees —
 * a button painted over by something else — which comparing bounding boxes
 * cannot distinguish from harmless nesting.
 */
export async function assertControlsClickable(page: Page) {
  const buttons = await visibleButtons(page);
  const covered = buttons
    .filter((b) => b.coveredBy)
    .map((b) => `"${b.label}" is covered by "${b.coveredBy}"`);

  expect(covered, 'controls hidden beneath other elements').toEqual([]);
}

/** Every control that is not inside a scroller must sit within the viewport. */
export async function assertControlsInViewport(page: Page) {
  const size = page.viewportSize();
  if (!size) return;

  const buttons = await visibleButtons(page);
  const outside = buttons.filter(
    (b) =>
      // Items in a scroller are reachable by scrolling, and a partially
      // visible item at the scroller's edge is the affordance, not a defect.
      !b.clipped &&
      !b.inScroller &&
      (b.x < -1 || b.y < -1 || b.x + b.w > size.width + 1 || b.y + b.h > size.height + 1)
  );

  expect(
    outside.map(
      (b) => `${b.label} at (${Math.round(b.x)},${Math.round(b.y)}) ${Math.round(b.w)}x${Math.round(b.h)}`
    ),
    'controls clipped by or outside the viewport'
  ).toEqual([]);
}

export async function runLayoutAudit(page: Page) {
  await settle(page);
  await assertNoHorizontalOverflow(page);
  await assertTouchTargets(page);
  await assertControlsInViewport(page);
  await assertControlsClickable(page);
}
