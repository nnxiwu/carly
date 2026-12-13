// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const unusedImports = require("eslint-plugin-unused-imports");

module.exports = defineConfig([
  expoConfig,
  {
    plugins: { "unused-imports": unusedImports },
    rules: {
      // The plugin's version replaces the built-in rule and can auto-delete imports.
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
      // Named functions as declarations; arrows only as inline callbacks.
      "func-style": ["error", "declaration"],
      "react/no-unescaped-entities": ["error", { forbid: [">", "}"] }],
    },
  },
  {
    ignores: ["dist/*"],
  },
]);
