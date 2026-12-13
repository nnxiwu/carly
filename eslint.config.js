const { defineConfig, globalIgnores } = require("eslint/config");
const tseslint = require("typescript-eslint");
const unusedImports = require("eslint-plugin-unused-imports");

module.exports = defineConfig([
  // The mobile app has its own config.
  globalIgnores([
    "apps/mobile/**",
    "**/node_modules/**",
    "**/dist/**",
    "supabase/**",
  ]),
  {
    files: ["apps/api/**/*.ts", "packages/domain/**/*.ts"],
    extends: [tseslint.configs.recommended],
    plugins: { "unused-imports": unusedImports },
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "func-style": ["error", "declaration"],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@carly/domain/*"],
              message: "Import from @carly/domain, not from its files.",
            },
          ],
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "inline-type-imports" },
      ],
    },
  },
]);
