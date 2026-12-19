import { configDefaults, defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
export default defineConfig({
  plugins: [vue()],
  test: {
    include: ['tests/**/*.test.ts', '**/src/**/__tests__/**/*.test.ts'],
    exclude: [...configDefaults.exclude, '**/.validation/**'],
    testTimeout: 30000,
  },
});
