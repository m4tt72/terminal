import { test, expect } from '@playwright/test';

test.describe('trex', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/terminal');
    const input = page.locator('.full #command-input');
    await input.fill('clear');
    await page.keyboard.press('Enter');
    await input.fill('echo before');
    await page.keyboard.press('Enter');
    await input.fill('trex');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('application', { name: 'trex game' })).toBeVisible();
    await expect(input).toBeHidden();
  });

  test('plays inside the terminal and returns on Escape', async ({ page }) => {
    await expect(page.locator('.full canvas')).toBeVisible();
    await page.keyboard.press('Escape');

    await expect(page.getByRole('application', { name: 'trex game' })).toHaveCount(0);
    await expect(page.locator('.full')).toContainText('before');
    await expect(page.locator('.full')).toContainText('Game Over! Score: 0 | HI: 0');
    await expect(page.locator('.full #command-input')).toBeFocused();
  });

  test('exits with the exit button', async ({ page }) => {
    await page.getByRole('button', { name: 'Exit game' }).click();

    await expect(page.getByRole('application', { name: 'trex game' })).toHaveCount(0);
    await expect(page.locator('.full')).toContainText('Game Over!');
  });

  test('exits on browser back and keeps the terminal history', async ({ page }) => {
    await page.goBack();

    await expect(page.getByRole('application', { name: 'trex game' })).toHaveCount(0);
    await expect(page.locator('.full')).toContainText('before');
    await expect(page.locator('.full')).toContainText('Game Over!');
    expect(page.url()).toContain('localhost');
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('the exit control is a big tap target and does not reopen the keyboard', async ({ page }) => {
      const exit = page.getByRole('button', { name: 'Exit game' });
      const box = (await exit.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);

      await exit.tap();

      await expect(page.getByRole('application', { name: 'trex game' })).toHaveCount(0);
      await expect(page.locator('.full #command-input')).not.toBeFocused();
    });
  });
});
