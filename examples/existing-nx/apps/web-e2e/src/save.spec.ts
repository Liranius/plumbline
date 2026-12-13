import { expect, test } from '@playwright/test';

test('save a book', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();
});
