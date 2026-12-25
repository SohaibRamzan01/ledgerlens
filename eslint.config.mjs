import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores(["node_modules/**", ".next/**", ".next-preview/**", "public/pdf.worker.min.mjs", "out/**", "build/**", "next-env.d.ts"]),
]);
