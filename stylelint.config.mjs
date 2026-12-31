/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // Tailwind CSS v4 uses string imports (`@import "tailwindcss";`).
    'import-notation': 'string',
    // Tailwind CSS v4 directives are not CSS standard at-rules.
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'tailwind',
          'apply',
          'theme',
          'screen',
          'variants',
          'responsive',
          'utility',
          'custom-variant',
          'source',
          'config',
        ],
      },
    ],
    // Prettier owns whitespace/blank-line formatting. These three stylistic
    // rules conflict with Prettier's CSS output (Prettier does not insert
    // blank lines before rules/at-rules/comments). All other rules stay on.
    'rule-empty-line-before': null,
    'at-rule-empty-line-before': null,
    'comment-empty-line-before': null,
  },
}
