// ESLint (flat config): detecta errores y malas prácticas en el JavaScript.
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
      'no-alert': 'error', // usamos toasts y <dialog> propios (src/feedback.js)
      'no-restricted-globals': ['error', { name: 'localStorage', message: 'Usa las funciones de src/storage.js' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "AssignmentExpression[left.property.name='innerHTML']",
          message: 'No uses innerHTML: crea el DOM con h() de src/dom.js'
        }
      ]
    }
  },
  {
    // El único sitio donde se permite innerHTML: iconos SVG definidos en el propio código
    files: ['src/dom.js'],
    rules: { 'no-restricted-syntax': 'off' }
  },
  {
    // storage.js es la única puerta de acceso a localStorage
    files: ['src/storage.js'],
    rules: { 'no-restricted-globals': 'off' }
  },
  {
    files: ['tests/**/*.js', '*.config.{js,mjs}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node, ...globals.browser } }
  },
  prettier
];
