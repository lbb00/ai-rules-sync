import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'docs/**', 'node_modules/**', 'verification/**', 'scripts/**'],
  },
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrors: 'none',
        },
      ],
      'no-console': 'off',
      'prefer-const': 'error',
      'no-var': 'error',
      'eqeqeq': ['error', 'always', { null: 'ignore' }],
    },
  },
  {
    files: [
      'src/generated/**/*.ts',
      'src/dotany/**/*.ts',
      'src/adapters/**/*.ts',
      'src/plugin/**/*.ts', 'src/plugins/**/*.ts',
      'src/sync-engine.ts',
      'src/project-config.ts',
      'src/project-config/**/*.ts',
      'src/config.ts',
      'src/config-schema.ts',
      'src/errors.ts',
      'src/git.ts',
      'src/invariants.ts',
      'src/logger.ts',
      'src/runtime.ts',
      'src/utils.ts',
      'src/verification-contract.ts',
    ],
    rules: {
      'no-console': 'error',
    },
  },
  {
    files: ['src/__tests__/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
);
