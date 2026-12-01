import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const APPROVED_PREVIEW_ID = "d5e01c47-658f-4ed3-89c7-7c2189af8819";
const baseline = JSON.parse(
  readFileSync(resolve("scripts/preview-d1-migration-baseline.json"), "utf8"),
);

if (
  baseline.database_id !== APPROVED_PREVIEW_ID ||
  baseline.status !== "verified" ||
  baseline.initial_migration !== "0001_initial.sql" ||
  typeof baseline.verified_at !== "string" ||
  typeof baseline.evidence !== "string"
) {
  console.error(
    "[preview-d1-migration-guard] BLOCKED: the approved Preview D1 already contains the application schema but has no d1_migrations ledger.",
  );
  console.error(
    "Do not run wrangler d1 migrations apply until the existing schema has been formally baselined and the baseline record has been reviewed.",
  );
  process.exit(1);
}

console.log("[preview-d1-migration-guard] PASS: migration baseline is recorded for the approved Preview D1.");
