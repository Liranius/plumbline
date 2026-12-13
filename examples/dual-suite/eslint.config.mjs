import parser from '@typescript-eslint/parser';
import playwright from 'eslint-plugin-playwright';

export default [
  {
    files: ['**/*.ts'],
    languageOptions: { parser },
  },
  {
    files: ['e2e/**/*.spec.ts'],
    plugins: { playwright },
    rules: { 'playwright/no-focused-test': 'error' },
  },
];
