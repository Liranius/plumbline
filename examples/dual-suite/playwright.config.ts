import { defineConfig } from '@playwright/test';
import { shared } from './playwright.shared';

export default defineConfig({
  ...shared,
  testDir: './e2e',
  forbidOnly: true,
});
