import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const APPROVED_PREVIEW = {
  id: "d5e01c47-658f-4ed3-89c7-7c2189af8819",
  name: "opeclax-pr1-c67178a-preview",
};
const LEGACY_DEFAULT = {
  id: "f9a63ad9-c3db-472f-8662-0a86250b86b0",
  name: "okk-preview-isolated",
};

function readConfig(file) {
  try {
    return JSON.parse(readFileSync(resolve(file), "utf8"));
  } catch (error) {
    console.error(`[preview-d1-guard] Cannot parse ${file}: ${error.message}`);
    process.exit(1);
  }
}

function assertD1Binding(label, bindings, bindingName, expected) {
  if (!Array.isArray(bindings)) {
    throw new Error(`${label}: d1_databases is missing or is not an array`);
  }

  const matches = bindings.filter((entry) => entry.binding === bindingName);
  if (matches.length !== 1) {
    throw new Error(`${label}: expected exactly one ${bindingName} binding; found ${matches.length}`);
  }

  const actual = matches[0];
  if (actual.database_id !== expected.id) {
    throw new Error(
      `${label}: ${bindingName} database_id mismatch. Expected ${expected.id}, got ${actual.database_id ?? "<missing>"}`,
    );
  }
  if (actual.database_name !== expected.name) {
    throw new Error(
      `${label}: ${bindingName} database_name mismatch. Expected ${expected.name}, got ${actual.database_name ?? "<missing>"}`,
    );
  }
  if (actual.migrations_dir !== "migrations") {
    throw new Error(`${label}: ${bindingName} migrations_dir must be "migrations"`);
  }
}

try {
  const main = readConfig("wrangler.jsonc");
  const migration = readConfig("wrangler.preview-migrations.jsonc");
  const prPreview = readConfig("wrangler.pr1-preview.jsonc");

  assertD1Binding(
    "wrangler.jsonc default worker",
    main.d1_databases,
    "DB",
    LEGACY_DEFAULT,
  );
  assertD1Binding(
    "wrangler.jsonc Preview",
    main.previews?.d1_databases,
    "DB",
    APPROVED_PREVIEW,
  );
  assertD1Binding(
    "wrangler.preview-migrations.jsonc",
    migration.d1_databases,
    "PREVIEW_DB",
    APPROVED_PREVIEW,
  );
  assertD1Binding(
    "wrangler.pr1-preview.jsonc",
    prPreview.d1_databases,
    "DB",
    APPROVED_PREVIEW,
  );

  if (prPreview.name !== APPROVED_PREVIEW.name) {
    throw new Error(
      `wrangler.pr1-preview.jsonc Worker name mismatch. Expected ${APPROVED_PREVIEW.name}, got ${prPreview.name ?? "<missing>"}`,
    );
  }

  console.log(
    `[preview-d1-guard] PASS: PR Preview deploy and migration configs target ${APPROVED_PREVIEW.name} (${APPROVED_PREVIEW.id}).`,
  );
  console.log(
    `[preview-d1-guard] Default "okk" worker remains isolated on ${LEGACY_DEFAULT.name} (${LEGACY_DEFAULT.id}).`,
  );
} catch (error) {
  console.error(`[preview-d1-guard] BLOCKED: ${error.message}`);
  process.exit(1);
}
