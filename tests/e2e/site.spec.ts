import { test, expect } from '@playwright/test';

const miniInput = '.term-slot #command-input';

const runInMini = async (page, command: string) => {
  await page.locator('.term-slot .body').click();
  await page.locator(miniInput).fill(command);
  await page.keyboard.press('Enter');
};

test.describe('homepage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('a terminal theme repaints the page, and the light/dark button brings the formal design back', async ({ page }) => {
    const pageBg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const formal = await pageBg();

    await runInMini(page, 'theme set dracula');
    await expect(page.locator('.term-slot')).toContainText('Theme set to dracula');
    await expect.poll(pageBg).not.toBe(formal);

    await page.reload();
    await expect.poll(pageBg).not.toBe(formal);

    await page.locator('.toggle').click();
    await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--bg'))).toBe('');
  });

  test('games open the full terminal and start there', async ({ page }) => {
    await runInMini(page, 'trex');
    await expect(page).toHaveURL(/\/terminal$/);
    await expect(page.locator('.full').getByRole('application', { name: 'trex game' })).toBeVisible();
  });

  test('restoring from the dock glides back to the terminal', async ({ page }) => {
    await page.locator('.term-slot .minimize').click();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.locator('.dock').click();

    await expect.poll(() => page.locator('.term-slot .window').evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight;
    })).toBe(true);
  });

  test('Esc shrinks the full terminal, but first closes a running game', async ({ page }) => {
    await page.goto('/terminal');
    await page.locator('.full #command-input').fill('trex');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('application', { name: 'trex game' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('application', { name: 'trex game' })).toHaveCount(0);
    await expect(page.locator('.full')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('.full')).toHaveCount(0);
    await expect(page).not.toHaveURL(/terminal/);
  });

  test('minimize is disabled in full screen', async ({ page }) => {
    await page.locator('.term-slot .zoom').click();
    await expect(page.locator('.full .minimize')).toBeDisabled();
  });
});
