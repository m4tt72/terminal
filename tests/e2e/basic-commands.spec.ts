import { test, expect } from '@playwright/test';

test.describe('Basic Commands', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/terminal');
    await page.locator('.full #command-input').fill('clear');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
  });

  test('should display banner on load', async ({ page }) => {
    await page.goto('/terminal');
    const banner = await page.locator('.full').textContent();
    expect(banner).toContain('Type \'help\' to see list of available commands.');
  });

  test('should show help command output', async ({ page }) => {
    await page.locator('.full #command-input').fill('help');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('Available commands:');
    await expect(page.locator('.full')).toContainText('System:');
    await expect(page.locator('.full')).toContainText('Productivity:');
  });

  test('should echo text', async ({ page }) => {
    await page.locator('.full #command-input').fill('echo hello world');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('hello world');
  });

  test('should show current date', async ({ page }) => {
    await page.locator('.full #command-input').fill('date');
    await page.keyboard.press('Enter');

    const output = await page.locator('.full').textContent();
    expect(output).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
  });

  test('should show hostname', async ({ page }) => {
    await page.locator('.full #command-input').fill('hostname');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('localhost');
  });

  test('should show whoami output', async ({ page }) => {
    await page.locator('.full #command-input').fill('whoami');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('guest');
  });

  test('should clear history', async ({ page }) => {
    await page.locator('.full #command-input').fill('echo test');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('test');

    await page.locator('.full #command-input').fill('clear');
    await page.keyboard.press('Enter');

    const output = await page.locator('.full').textContent();
    expect(output).not.toContain('test');
  });

  test('should show vi suggestion', async ({ page }) => {
    await page.locator('.full #command-input').fill('vi');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('why use vi? try \'emacs\'');
  });

  test('should show vim suggestion', async ({ page }) => {
    await page.locator('.full #command-input').fill('vim');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('why use vim? try \'emacs\'');
  });

  test('should show emacs suggestion', async ({ page }) => {
    await page.locator('.full #command-input').fill('emacs');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('why use emacs? try \'vim\'');
  });

  test('should show exit message', async ({ page }) => {
    await page.locator('.full #command-input').fill('exit');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('Please close the tab to exit.');
  });

  test('should handle unknown command', async ({ page }) => {
    await page.locator('.full #command-input').fill('unknowncommand');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('unknowncommand: command not found');
  });

  test('should handle empty command', async ({ page }) => {
    await page.keyboard.press('Enter');

    const main = await page.locator('.full').textContent();
    expect(main).not.toContain('command not found');
  });
});
