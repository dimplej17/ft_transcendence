import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  // ── Never lint generated or built files ────────────────────────────────────
  globalIgnores([
    "**/node_modules/**",
    "**/dist/**",
    "**/.next/**",
    "**/coverage/**",
    "**/next-env.d.ts",
    "apps/api/src/generated/**", // Prisma client, re-created by `prisma generate`
  ]),

  // ── Recommended rules for all JavaScript and TypeScript ────────────────────
  js.configs.recommended,
  tseslint.configs.recommended,

  // ── Team rules (apply everywhere) ──────────────────────────────────────────
  {
    name: "team/code-size",
    rules: {
      "max-lines-per-function": ["error", { max: 120, skipBlankLines: true, skipComments: true }],
      complexity: ["error", 10],
      "no-console": "error",
    },
  },

  {
    name: "web/next",
    files: ["apps/web/**/*.{js,jsx,mjs,ts,tsx}"],
    extends: [nextVitals],
    settings: {
      next: { rootDir: "apps/web/" },
      react: { version: "19.2" },
    },
  },

  {
    name: "scripts/node-console",
    files: ["**/scripts/**/*.{js,mjs,cjs,ts}"],
    languageOptions: { globals: globals.node },
    rules: { "no-console": "off" },
  },

  // ── Node.js code: backend, core, and root config files ─────────────────────
  {
    name: "node/globals",
    files: ["apps/api/**/*.ts", "packages/core/**/*.ts", "*.{js,mjs,cjs,ts}"],
    languageOptions: { globals: globals.node },
  },

  {
    name: "web/https-server",
    files: ["apps/web/server.cjs"],
    languageOptions: { globals: globals.node },
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      "no-console": "off",
    },
  },

  // ── Tests: a describe() block is a list of cases, not logic ────────────────
  {
    name: "tests/relaxed-size",
    files: ["**/*.{test,spec,e2e-spec}.ts"],
    rules: { "max-lines-per-function": "off" },
  },
]);
