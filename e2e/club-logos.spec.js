import { test, expect } from '@playwright/test';

test('club wall loads local transparent white artwork without filters', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#competitions');
  await page.getByRole('option', { name: 'TAURON Liga Mężczyzn', exact: true }).click();
  await page.getByRole('tab', { name: 'Drużyny', exact: true }).click();
  const logo = page.locator('.vh-club-wall .vh-team-logo img').first();
  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute('src', /logos\/men\/\d+-[a-f0-9]+\.png$/);
  await expect(logo).toHaveAttribute('loading', 'lazy');
  await expect(logo).toHaveCSS('filter', 'none');
  await expect(logo).toHaveCSS('object-fit', 'contain');
  await expect.poll(() => logo.evaluate(img => img.naturalWidth)).toBe(336);
});
