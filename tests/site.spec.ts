import { test, expect, type Page } from '@playwright/test';
import data from '../src/data/projects.json' with { type: 'json' };
import site from '../src/data/site.json' with { type: 'json' };

const pages = ['/', '/about/', '/projects/', '/skills/', '/contact/', ...data.projects.map((p) => `/projects/${p.id}/`)];

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test('desktop shows the name, the about window and every project', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page).toHaveTitle(new RegExp(site.name));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.name);
  await expect(page.getByText(site.role).first()).toBeVisible();
  await expect(page.getByText(site.themes).first()).toBeVisible();

  const projects = page.getByRole('tabpanel', { name: 'Projects' });
  for (const p of data.projects) {
    await expect(projects.getByRole('link', { name: p.title, exact: true })).toHaveAttribute('href', `/projects/${p.id}/`);
  }
  await expect(page.locator(`a[href="mailto:${site.contact.email}"]`).first()).toBeVisible();
  await expect(page.locator(`a[href="${site.contact.github}"]`).first()).toBeVisible();
  await expect(page.locator(`a[href="${site.contact.linkedin}"]`).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('every project window shows its text and all its links', async ({ page }) => {
  for (const p of data.projects) {
    const errors = trackErrors(page);
    await page.goto(`/projects/${p.id}/`);
    await expect(page).toHaveTitle(new RegExp(`${p.title}.*${site.name}`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.title);
    await expect(page.getByText(p.tagline)).toBeVisible();
    for (const h of p.highlights) await expect(page.getByText(h)).toBeAttached();
    for (const l of p.links) {
      const a = page.locator(`main a[href="${l.url}"]`);
      await expect(a).toHaveCount(1);
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
    expect(errors).toEqual([]);
  }
});

test('folders, back and close lead to the right windows', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'projects' }).click();
  await expect(page).toHaveURL(/\/projects\/$/);

  const first = data.projects[0];
  await page.getByRole('link', { name: first.title, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${first.id}/$`));

  await page.getByRole('link', { name: '← Back' }).click();
  await expect(page).toHaveURL(/\/projects\/$/);

  await page.getByRole('link', { name: first.title, exact: true }).click();
  await page.getByRole('link', { name: `Close ${first.title}, back to the projects folder` }).click();
  await expect(page).toHaveURL(/\/projects\/$/);

  await page.getByRole('link', { name: /Close the projects folder/ }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/contact/');
  await page.getByRole('link', { name: site.name }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('explorer tabs switch in place, by mouse and keyboard, and old anchors still work', async ({ page }) => {
  await page.goto('/');
  const skillsTab = page.getByRole('tab', { name: 'skills.txt' });
  await skillsTab.click();
  await expect(skillsTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'skills.txt' })).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: 'Projects' })).toBeHidden();
  await expect(page).toHaveURL(/#skills$/);

  await skillsTab.press('ArrowRight');
  const contactTab = page.getByRole('tab', { name: 'contact.txt' });
  await expect(contactTab).toBeFocused();
  await expect(contactTab).toHaveAttribute('aria-selected', 'true');

  await page.goto('/#contact');
  await expect(page.getByRole('tabpanel', { name: 'contact.txt' })).toBeVisible();
});

test('desktop windows close and come back from the taskbar', async ({ page }) => {
  await page.goto('/');
  const about = page.getByRole('region', { name: `about.txt — ${site.name}` });
  await expect(about).toBeVisible();
  await page.getByRole('button', { name: 'Close the about window' }).click();
  await expect(about).toBeHidden();
  const task = page.getByRole('button', { name: `about.txt — ${site.name}` });
  await expect(task).toHaveAttribute('aria-pressed', 'false');
  await expect(task).toBeFocused();
  await task.click();
  await expect(about).toBeVisible();
});

test('theme toggle switches and remembers the theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: /switch to (dark|light) theme/i });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('keyboard users can skip to the content', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
});

test('no page scrolls sideways', async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('meta tags, sitemap, robots and 404 are in place', async ({ page, request }) => {
  await page.goto('/');
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(og).toMatch(/\/og\.png\?v=[0-9a-f]{8}$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', new RegExp(site.name));
  expect(await page.locator('meta[name="generator"]').count()).toBe(0);

  expect((await request.get('/og.png')).ok()).toBeTruthy();
  expect((await request.get('/sitemap-index.xml')).ok()).toBeTruthy();
  expect((await request.get('/robots.txt')).ok()).toBeTruthy();
  expect((await request.get('/favicon.svg')).ok()).toBeTruthy();

  const missing = await page.goto('/this-page-does-not-exist');
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('every link on every page answers', async ({ request, page }) => {
  test.skip(test.info().project.name !== 'desktop', 'checked once');
  const hrefs = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    for (const h of await page.locator('a[href^="http"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) {
      if (!h.startsWith(new URL(page.url()).origin)) hrefs.add(h);
    }
  }
  expect(hrefs.size).toBeGreaterThan(0);
  for (const href of hrefs) {
    const res = await request.get(href, { maxRedirects: 10, timeout: 30_000 });
    // LinkedIn answers automated clients with its non-standard status 999.
    if (new URL(href).hostname.endsWith('linkedin.com') && res.status() === 999) continue;
    // SSRN puts automated clients behind a 403 bot challenge; the DOI itself must still resolve.
    if (new URL(res.url()).hostname.endsWith('ssrn.com') && res.status() === 403) continue;
    expect.soft(res.status(), href).toBeLessThan(400);
  }
});
