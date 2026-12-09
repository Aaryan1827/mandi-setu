import js from '@eslint/js';
import importPlugin from 'eslint-plugin-import';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.strict, sonarjs.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      import: importPlugin,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      complexity: ['error', 10],
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'no-magic-numbers': ['error', { ignore: [0, 1, 2, -1], ignoreArrayIndexes: true }],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'import/order': ['error', { alphabetize: { order: 'asc', caseInsensitive: true } }],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      'max-lines': 'off',
      'max-lines-per-function': 'off',
      'no-magic-numbers': 'off',
      'sonarjs/no-duplicate-string': 'off',
    },
  },
  {
    files: ['src/config/**/*.ts', 'src/data/**/*.ts', 'src/lib/commodities.ts'],
    rules: {
      'no-magic-numbers': 'off',
    },
  },
  {
    files: ['src/components/Icons.tsx', 'src/components/HeaderSketchBg.tsx'],
    rules: {
      'max-lines-per-function': 'off',
    },
  },
  {
    files: [
      'src/components/RatesTab.tsx',
      'src/components/GroupPoolTab.tsx',
      'src/components/MySalesTab.tsx',
      'src/components/MandiResultCard.tsx',
      'src/components/AdviceSplitSection.tsx',
      'src/components/VoiceMicFab.tsx',
      'src/components/WeightStepper.tsx',
      'src/components/LogisticsPanel.tsx',
      'src/components/Header.tsx',
      'src/components/CropSelector.tsx',
      'src/App.tsx',
    ],
    rules: {
      // JSX markup blocks in React components naturally exceed 50 lines while keeping logic minimal
      'max-lines-per-function': ['error', { max: 130, skipBlankLines: true, skipComments: true }],
    },
  },
);
