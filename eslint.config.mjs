import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Backend/scripts/tests are plain Node CommonJS/ESM (not browser TS);
    // they are verified by node --test and the integration suite instead.
    "backend/**",
    "scripts/**",
    "tests/**",
    "e2e/**",
    "infrastructure/**",
    "artifacts/**",
    ".aws-sam/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
