// ESLint (flat config): catches bugs and bad practices in the JavaScript.
import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['dist/', 'coverage/', 'node_modules/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.browser },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-implicit-globals': 'error',
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
      'no-var': 'error',
      'no-alert': 'error', // we use our own toasts and <dialog> (src/feedback.js)
      'no-restricted-globals': ['error', { name: 'localStorage', message: 'Use the helpers in src/storage.js' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "AssignmentExpression[left.property.name='innerHTML']",
          message: 'Do not use innerHTML: build the DOM with h() from src/dom.js'
        }
      ]
    }
  },
  {
    // The only place where innerHTML is allowed: SVG icons defined in the code itself
    files: ['src/dom.js'],
    rules: { 'no-restricted-syntax': 'off' }
  },
  {
    // storage.js is the only gateway to localStorage
    files: ['src/storage.js'],
    rules: { 'no-restricted-globals': 'off' }
  },
  {
    files: ['tests/**/*.js', '*.config.{js,mjs}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node, ...globals.browser } }
  },
  prettier
];
