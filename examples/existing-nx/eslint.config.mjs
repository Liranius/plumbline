import parser from '@typescript-eslint/parser';
import playwright from 'eslint-plugin-playwright';

export default [
  {
    files: ['apps/web-e2e/src/**/*.spec.ts'],
    languageOptions: { parser },
    plugins: { playwright },
    rules: { 'playwright/no-focused-test': 'error' },
  },
];
