const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier/flat');

const features = ['auth', 'family', 'household', 'bills', 'store'];

module.exports = [
  ...expoConfig,
  prettier,
  { ignores: ['dist/*', '.expo/*', 'node_modules/*'] },
  // Features may only import another feature through its index.ts (no internals).
  ...features.map((name) => ({
    files: [`src/features/${name}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: features
            .filter((f) => f !== name)
            .map((f) => ({
              regex: `^@/features/${f}/.+`,
              message: `Import from '@/features/${f}' (its index.ts) only.`,
            })),
        },
      ],
    },
  })),
];
