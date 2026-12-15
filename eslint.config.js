import js from '@eslint/js';
import oxlint from 'eslint-plugin-oxlint';
import { globalIgnores } from 'eslint/config';
import globals from 'globals';

export default [
  globalIgnores([
    'examples/**',
    '.trial/**',
    '.validation/**',
    'scripts/bundle/.runtime/**',
    '.idea/**',
  ]),
  {
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: { globals: globals.node },
    rules: { ...js.configs.recommended.rules, 'no-duplicate-imports': 'error' },
  },
  ...oxlint.buildFromOxlintConfigFile('.oxlintrc.json'),
];
