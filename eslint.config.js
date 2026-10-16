// created by Lakshit Desai
const js = require('@eslint/js');
const globals = require('globals');
const hooks = require('eslint-plugin-react-hooks');
const jsx = {
  rules: {
    'uses-vars': {
      create(context) {
        return {
          JSXOpeningElement(node) {
            context.sourceCode.markVariableAsUsed('React', node);
            let name = node.name;
            while (name.type === 'JSXMemberExpression') name = name.object;
            if (name.type === 'JSXIdentifier')
              context.sourceCode.markVariableAsUsed(name.name, node);
          },
        };
      },
    },
  },
};
module.exports = [
  {
    ignores: [
      'node_modules/**',
      'android/**',
      'ios/**',
      'artifacts/**',
      'reports/**',
      'src/config/runtimeConfig.js',
      'src/config/firebase.selected.js',
      'src/designSystem/tokens/themeTokens.js',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,cjs}'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        ...globals.node,
        ...globals.jest,
        ...globals.browser,
        __DEV__: 'readonly',
      },
    },
    plugins: { 'react-hooks': hooks, jsx },
    rules: {
      'jsx/uses-vars': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['scripts/**/*.js', 'scripts/**/*.cjs', '*.config.js'],
    languageOptions: { sourceType: 'commonjs' },
  },
];
