import { test, expect } from '@playwright/test';
import { pauseClockAt } from './helpers/clock.js';

test('home card opens a court page, supports back and a direct match URL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pauseClockAt(page, new Date('2026-12-21T11:00:00Z'));
  const scheduled = { id: 'court-one', date: '21.12.2026', home: 'ZAKSA', away: 'Skra', status: 'scheduled', time: '17:30' };
  const final = { id: 'court-two', date: '21.12.2026', home: 'Resovia', away: 'Trefl', status: 'finished', time: '12:00', home_sets: 3, away_sets: 1, set_scores: ['25:20','25:22','21:25','25:19'] };
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [], matches: [scheduled, final] } : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#home');
  await page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' }).click();
  const detail = page.getByRole('main', { name: 'Strona meczu' });
  await expect(detail).toBeVisible();
  await expect(detail.locator('.vh-court-drawing')).toBeVisible();
  await expect(detail.locator('[data-court-line="boundary"]')).toHaveCount(1);
  await expect(detail.locator('[data-court-line="attack"]')).toHaveCount(1);
  await expect(detail.locator('[data-court-line="centre"]')).toHaveCount(1);
  const geometry = await detail.locator('.vh-court-drawing').evaluate(svg => {
    // Measure rendered coordinates, including the floor's SVG transform.
    const point = (node, x, y) => new DOMPoint(x, y).matrixTransform(node.getCTM());
    const slope = (a, b) => (b.x - a.x) / (b.y - a.y);
    const floor = [...svg.querySelectorAll('rect')].map(rect => {
      const { x, y, width, height } = rect.getBBox();
      const top = [x, x + width].map(edge => point(rect, edge, y));
      const bottom = [x, x + width].map(edge => point(rect, edge, y + height));
      return {
        straight: !rect.rx.baseVal.value && !rect.ry.baseVal.value,
        top: top.map(p => p.x), bottom: bottom.map(p => p.x),
        slopes: top.map((p, i) => slope(p, bottom[i]))
      };
    });
    const centre = svg.querySelector('[data-court-line="centre"]');
    const start = node => point(node, node.x1.baseVal.value, node.y1.baseVal.value);
    const end = node => point(node, node.x2.baseVal.value, node.y2.baseVal.value);
    const [far, near] = svg.querySelectorAll('[data-court-net] line');
    return {
      floor, centre: slope(start(centre), end(centre)),
      net: slope(end(far), end(near)), posts: slope(start(far), start(near)),
      alignment: slope(start(far), end(centre))
    };
  });
  expect(geometry.net).toBeLessThan(0);
  expect(geometry.floor).toHaveLength(4);
  const [base, apron] = geometry.floor;
  for (const side of [0, 1]) expect(base.top[side]).toBeCloseTo(apron.bottom[side], 4);
  for (const layer of geometry.floor) {
    expect(layer.straight).toBe(true);
    for (const angle of layer.slopes) expect(angle).toBeCloseTo(geometry.net, 4);
  }
  for (const angle of [geometry.centre, geometry.posts, geometry.alignment]) {
    expect(angle).toBeCloseTo(geometry.net, 4);
  }
  await expect(detail.getByRole('heading', { name: '17:30' })).toBeVisible();
  await expect(detail.locator('.vh-match-detail__score')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Główna nawigacja' })).toHaveCount(0);
  await detail.getByRole('button', { name: 'Wróć do meczów' }).click();
  await expect(page.getByRole('button', { name: 'Otwórz mecz: Resovia – Trefl' })).toBeVisible();
  await page.getByRole('button', { name: 'Otwórz mecz: Resovia – Trefl' }).click();
  await expect(detail.locator('.vh-match-detail__score-home')).toHaveText('3');
  await expect(detail.locator('.vh-match-detail__score-away')).toHaveText('1');
  await expect(detail.locator('.vh-match-detail__sets strong')).toHaveCount(4);
  const url = page.url();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(detail.locator('.vh-match-detail__score-home')).toHaveText('3');
  await detail.getByRole('button', { name: 'Wróć do meczów' }).click();
  await expect(page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' })).toBeVisible();
});

test('court entrance is short, directional, and disabled for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => sessionStorage.setItem('vh-intro-seen', '1'));
  const scheduled = { id: 'animated-court', date: '21.12.2026', home: 'ZAKSA', away: 'Skra', status: 'scheduled', time: '17:30' };
  await pauseClockAt(page, new Date('2026-12-21T11:00:00Z'));
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [], matches: [scheduled] } : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#home');
  await page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' }).click();
  const detail = page.getByRole('main', { name: 'Strona meczu' });
  await expect(detail.locator('.vh-match-detail__court')).toHaveCSS('animation-name', 'vh-court-arrive');
  await expect(detail.locator('.vh-match-detail__team').first()).toHaveCSS('animation-name', 'vh-court-home-arrive');
  await expect(detail.locator('.vh-match-detail__team').last()).toHaveCSS('animation-name', 'vh-court-away-arrive');
  await expect(detail.locator('.vh-match-detail__kickoff')).toHaveCSS('animation-name', 'vh-court-score-arrive');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(detail.locator('.vh-match-detail__court')).toHaveCSS('animation-name', 'none');
  await expect(detail.locator('.vh-match-detail__team').first()).toHaveCSS('opacity', '1');
  await detail.getByRole('button', { name: 'Wróć do meczów' }).click();
  await expect(page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' })).toBeVisible();
});

test('portrait scoreboard and clubs stay aligned over a full-width court', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const match = {
    id: 'hero', date: '21.12.2026', status: 'live', current_points: '18:16',
    home: 'ZAKSA Kędzierzyn-Koźle', away: 'PGE GiEK SKRA Bełchatów', home_sets: 2, away_sets: 1
  };
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [{ id: '21', name: match.home }, { id: '61', name: match.away }], matches: [match] }
    : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#match/' + encodeURIComponent(JSON.stringify(['men', '', match.id])));
  const hero = page.locator('.vh-match-detail__hero');
  await expect(hero.getByRole('heading', { name: 'Wynik w setach: 2 do 1' })).toBeVisible();
  await expect(hero.getByText('18:16')).toBeVisible();
  await expect(hero.locator('.vh-match-detail__score-home [data-won="true"]')).toHaveCount(2);
  await expect(hero.locator('.vh-match-detail__score-away [data-won="true"]')).toHaveCount(1);
  await expect(hero.locator('.vh-team-logo img')).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 390, 393, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const [home, score, away, court] = await hero.evaluate(section =>
      [...section.querySelectorAll('.vh-team-logo, h1, .vh-court-drawing')].map(node => {
        const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
        return { left, right, top, bottom, width, height, center: (left + right) / 2 };
      }));
    expect(court.width).toBeGreaterThanOrEqual(width * .96);
    expect(court.height).toBeLessThan(court.width * .35);
    expect(Math.abs(score.center - width / 2)).toBeLessThan(2);
    expect(home.right).toBeLessThan(score.left);
    expect(away.left).toBeGreaterThan(score.right);
    expect(score.bottom).toBeLessThan(court.top);
    const [left, points, right] = await hero.locator('.vh-match-detail__score > span, .vh-match-detail__board strong').evaluateAll(nodes => {
      const [home, away, current] = nodes.map(node => node.getBoundingClientRect());
      return [home.right, { left: current.left, right: current.right }, away.left];
    });
    expect(left).toBeLessThan(points.left);
    expect(points.right).toBeLessThan(right);
    expect(Math.abs(home.center - width * .19)).toBeLessThan(2);
    expect(Math.abs(away.center - width * .81)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
