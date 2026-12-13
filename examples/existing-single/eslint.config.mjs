import parser from '@typescript-eslint/parser';
import playwright from 'eslint-plugin-playwright';

export default [
  {
    files: ['e2e/**/*.spec.ts'],
    languageOptions: { parser },
    plugins: { playwright },
    rules: { 'playwright/no-focused-test': 'error' },
  },
];
