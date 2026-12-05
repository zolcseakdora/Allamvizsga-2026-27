// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
  },
  {
    // Node.js-ben futó tesztek, szkriptek és Cloud Functions-kód.
    files: ['tests/**/*', 'scripts/**/*', 'functions/**/*.js', '**/*.test.{js,mjs,cjs}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  {
    // A firebase-admin a functions/ csomag függősége, az alkalmazásé nem.
    files: ['scripts/**/*'],
    rules: {
      'import/no-unresolved': ['error', { ignore: ['^firebase-admin/'] }],
    },
  },
  {
    files: ['src/i18n/index.ts'],
    rules: {
      'import/no-named-as-default-member': 'off',
    },
  },
]);
