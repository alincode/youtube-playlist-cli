const js = require('@eslint/js')
const globals = require('globals')

module.exports = [
  js.configs.recommended,
  {
    // Without these, ESLint treats every .js file as an ES module with no
    // globals, and reports require, module, process, console, ... as undefined.
    languageOptions: {
      sourceType: 'commonjs',
      globals: globals.node,
    },
  },
]
