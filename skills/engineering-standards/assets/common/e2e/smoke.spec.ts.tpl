import { expect, test } from '@playwright/test';

test('production app is interactive', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Count 0' }).click();
  await expect(page.getByRole('button', { name: 'Count 1' })).toBeVisible();
});
