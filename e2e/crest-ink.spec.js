import { test, expect } from '@playwright/test';

test('detailed crests use white contour ink and dark wordmarks use solid white', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/data/*.json', route => route.fulfill({ json:
    route.request().url().includes('/tauron.json')
      ? { teams: [
          { name: 'Test Shield', logo: '/crest-shield.svg' },
          { name: 'Test Gradient', logo: '/crest-gradient.svg' },
          { name: 'Valsa Group Modena', logo: '/crest-mark.svg' }
        ], matches: [] }
      : { teams: [], matches: [], groups: [] }
  }));
  await page.route('**/crest-*.svg', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: route.request().url().endsWith('/crest-gradient.svg')
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><defs><linearGradient id="g"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect x="10" y="10" width="80" height="80" fill="url(#g)"/></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" fill="#222"/><rect x="40" y="25" width="20" height="50" fill="#fff"/></svg>'
  }));
  await page.goto('/#competitions');
  await page.getByRole('option', { name: 'TAURON Liga Mężczyzn', exact: true }).click();
  await page.getByRole('tab', { name: 'Drużyny', exact: true }).click();
  const shield = page.locator('.vh-club-wall__row').filter({ hasText: 'Test Shield' }).locator('.vh-team-logo');
  const gradient = page.locator('.vh-club-wall__row').filter({ hasText: 'Test Gradient' }).locator('.vh-team-logo');
  const mark = page.locator('.vh-club-wall__row').filter({ hasText: 'Valsa Group Modena' }).locator('.vh-team-logo');
  await expect(shield).toHaveAttribute('data-crest-ink', 'outline');
  await expect(mark).toHaveAttribute('data-crest-ink', 'solid');
  await expect(shield.locator('img')).toHaveCSS('filter', /ks-crest-outline/);
  await expect(mark.locator('img')).toHaveCSS('filter', /brightness\(0\).*invert\(1\)/);
  // Sample the rendered DOM rather than trusting computed CSS alone.
  async function pixels(logo) {
    await logo.scrollIntoViewIfNeeded();
    await expect.poll(() => logo.locator('img').evaluate(img => img.naturalWidth)).toBe(100);
    const png = await logo.screenshot({ scale: 'css', animations: 'disabled' });
    return page.evaluate(async (base64) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + base64;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let white = 0, dark = 0, centerLit = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 235 && pixels[i+1] > 235 && pixels[i+2] > 235) white++;
        if (pixels[i] < 30 && pixels[i+1] < 30 && pixels[i+2] < 30) dark++;
        const x = (i / 4) % canvas.width, y = Math.floor(i / 4 / canvas.width);
        if (x > canvas.width * .25 && x < canvas.width * .75 && y > canvas.height * .25 && y < canvas.height * .75 && pixels[i] > 45) centerLit++;
      }
      return { white, dark, centerLit, total: canvas.width * canvas.height };
    }, png.toString('base64'));
  }
  const outlined = await pixels(shield);
  const solid = await pixels(mark);
  expect(outlined.white).toBeGreaterThan(outlined.total * .01);
  expect(outlined.dark).toBeGreaterThan(outlined.total * .5);
  expect(solid.white).toBeGreaterThan(solid.total * .5);
  expect(outlined.centerLit).toBeGreaterThan(0);
  const smooth = await pixels(gradient);
  expect(smooth.white).toBeGreaterThan(smooth.total * .01);
  // No false central stripe where a smooth gradient crosses mid-grey.
  expect(smooth.centerLit).toBeLessThan(smooth.total * .005);
});
