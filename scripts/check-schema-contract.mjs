/**
 * Cross-layer contract check: verifies that every frontend ResourceSchema
 * (`src/app/schemas/*.schema.ts`) stays aligned with its corresponding backend
 * GAS schema (`api/tinya/schemas/*.schema.js`).
 *
 * Invariants enforced:
 *  1. Every non-`omitFromPayload` top-level field in the frontend schema exists
 *     in the backend schema (prevents 422 `unknown field` rejections).
 *  2. Every backend field with restricted `access.write` (excluding `staff`)
 *     declares `access` or `readonly` on the frontend field (prevents 403s).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const FRONT_DIR = path.join(ROOT, 'src', 'app', 'schemas');
const BACK_DIR = path.join(ROOT, 'api', 'tinya', 'schemas');

/** Extracts the array body of the top-level `fields: [...]` property inside `export const ...Schema = { ... }`. */
function extractTopLevelFieldsBlock(source) {
  const exportIdx = source.search(/export\s+const\s+\w+Schema\s*:/);
  if (exportIdx === -1) return '';
  const tail = source.slice(exportIdx);

  // Track brace depth inside the schema object so we ignore nested `fields: [...]` (e.g. inside `actions[]` or `tabs[]`).
  const openBraceIdx = tail.indexOf('{');
  if (openBraceIdx === -1) return '';
  let depth = 0;
  for (let i = openBraceIdx; i < tail.length; i++) {
    const ch = tail[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) break;
    } else if (depth === 1 && tail.slice(i, i + 6) === 'fields') {
      const rest = tail.slice(i + 6);
      const colonMatch = /^\s*:\s*\[/.exec(rest);
      if (colonMatch) {
        const arrStart = i + 6 + colonMatch[0].length - 1;
        let arrDepth = 0;
        for (let j = arrStart; j < tail.length; j++) {
          if (tail[j] === '[') arrDepth++;
          else if (tail[j] === ']') {
            arrDepth--;
            if (arrDepth === 0) {
              return tail.slice(arrStart + 1, j);
            }
          }
        }
      }
    }
  }
  return '';
}

/** Splits top-level object literals `{ ... }` inside the extracted `fields` array. */
function extractFieldObjects(fieldsBlock) {
  const objects = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < fieldsBlock.length; i++) {
    const ch = fieldsBlock[i];
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        objects.push(fieldsBlock.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return objects;
}

function parseFrontFields(source) {
  const block = extractTopLevelFieldsBlock(source);
  const objects = extractFieldObjects(block);
  const fields = [];
  for (const obj of objects) {
    const keyMatch = /\bkey\s*:\s*['"]([^'"]+)['"]/.exec(obj);
    if (!keyMatch) continue;
    fields.push({
      key: keyMatch[1],
      omitFromPayload: /\bomitFromPayload\s*:\s*true\b/.test(obj),
      hasAccessOrReadonly:
        /\baccess\s*:/.test(obj) ||
        /\breadonly\s*:\s*true\b/.test(obj) ||
        /\breadonlyOn\s*:\s*['"](?:always|update)['"]/.test(obj) ||
        /\btype\s*:\s*['"]readonly-text['"]/.test(obj),
    });
  }
  return fields;
}

async function main() {
  const backFiles = readdirSync(BACK_DIR)
    .filter((f) => f.endsWith('.schema.js'))
    .sort();

  const errors = [];
  const summary = [];

  for (const backFile of backFiles) {
    const resourceBase = backFile.replace('.schema.js', '');
    const frontFile = `${resourceBase.replace(/_/g, '-')}.schema.ts`;
    const frontPath = path.join(FRONT_DIR, frontFile);
    if (!existsSync(frontPath)) continue;

    const backMod = await import(pathToFileURL(path.join(BACK_DIR, backFile)).href);
    const backSchema = Object.values(backMod).find(
      (v) => v && typeof v === 'object' && v.fields && typeof v.fields === 'object',
    );
    if (!backSchema) continue;

    const frontFields = parseFrontFields(readFileSync(frontPath, 'utf8'));
    const frontByKey = new Map(frontFields.map((f) => [f.key, f]));
    const backKeys = new Set(Object.keys(backSchema.fields));

    // Invariant 1: every non-omitFromPayload front field exists in back schema
    for (const ff of frontFields) {
      if (ff.omitFromPayload) continue;
      if (!backKeys.has(ff.key)) {
        errors.push(`[${resourceBase}] FRONT field '${ff.key}' is missing in backend schema (${backFile}).`);
      }
    }

    // Invariant 2: backend write-restricted fields (not writable by staff) must be guarded in front
    for (const [key, def] of Object.entries(backSchema.fields)) {
      const writeRoles = def?.access?.write;
      if (!Array.isArray(writeRoles)) continue;
      const staffCanWrite = writeRoles.includes('staff') || writeRoles.includes('*');
      if (staffCanWrite) continue;
      const ff = frontByKey.get(key);
      if (ff && !ff.omitFromPayload && !ff.hasAccessOrReadonly) {
        errors.push(
          `[${resourceBase}] BACK field '${key}' restricts write to [${writeRoles.join(', ')}] but FRONT field lacks access/readonly.`,
        );
      }
    }

    summary.push({
      resource: resourceBase,
      frontFields: frontFields.filter((f) => !f.omitFromPayload).length,
      backFields: backKeys.size,
    });
  }

  console.log('=== Front <-> Back Schema Contract Check ===');
  for (const row of summary) {
    console.log(`  OK  ${row.resource} (front=${row.frontFields}, back=${row.backFields})`);
  }

  if (errors.length > 0) {
    console.error('\nContract violations detected:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(`\nAll ${summary.length} resource schemas satisfy front<->back contracts.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
