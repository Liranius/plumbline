import { expect, test } from '@playwright/test';

test('keyboard increments', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Count 0' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Count 1' })).toBeVisible();
});
