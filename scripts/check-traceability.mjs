import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const qaDocPath = path.join(repoRoot, "docs/planning/testing-and-quality.md");
const registryPath = path.join(repoRoot, "docs/planning/traceability.json");

const CODE_TEST_DIRS = [
  "backend/src",
  "frontend/src",
  "e2e/tests",
];
const CODE_TEST_EXT_RE = /\.(test|spec)\.(ts|tsx|js|jsx)$/;
const TC_TAG_RE = /\[(TC-\d{3})\]/g;
const FORBIDDEN_SKIP_OR_ONLY_RE =
  /\b(it|test|describe)\.(skip|only|fixme)\s*\(|\b(xit|xtest|xdescribe|fit|fdescribe)\s*\(/;

function fail(errors) {
  console.error("Traceability check FAILED:\n");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

function parseSourceTestCaseIds() {
  const text = fs.readFileSync(qaDocPath, "utf8");
  const ids = new Set();
  for (const line of text.splitlines ? text.splitlines() : text.split(/\r?\n/)) {
    const match = line.match(/^\|\s*(TC-\d{3})\s*\|/);
    if (match) {
      ids.add(match[1]);
    }
  }
  return ids;
}

function collectTestFiles(dirRel) {
  const absDir = path.join(repoRoot, dirRel);
  if (!fs.existsSync(absDir)) return [];
  const results = [];
  const stack = [absDir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "coverage") {
        continue;
      }
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (CODE_TEST_EXT_RE.test(entry.name)) {
        results.push(path.relative(repoRoot, fullPath).replaceAll(path.sep, "/"));
      }
    }
  }
  return results.sort();
}

function main() {
  const errors = [];

  if (!fs.existsSync(qaDocPath)) {
    fail([`Missing source QA doc: ${qaDocPath}`]);
  }
  if (!fs.existsSync(registryPath)) {
    fail([`Missing traceability registry: ${registryPath}`]);
  }

  const sourceIds = parseSourceTestCaseIds();
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  const entries = Array.isArray(registry.testCases) ? registry.testCases : [];
  const byId = new Map();

  for (const entry of entries) {
    if (!entry.id) {
      errors.push("Registry entry missing `id`.");
      continue;
    }
    if (byId.has(entry.id)) {
      errors.push(`Duplicate registry entry for ${entry.id}.`);
      continue;
    }
    byId.set(entry.id, entry);

    if (!sourceIds.has(entry.id)) {
      errors.push(`${entry.id} exists in traceability.json but not in testing-and-quality.md.`);
    }

    if (!["pending", "implemented", "manual"].includes(entry.status)) {
      errors.push(`${entry.id} has invalid status "${entry.status}" (expected pending|implemented|manual).`);
    }

    if (entry.status === "implemented") {
      if (!Array.isArray(entry.tests) || entry.tests.length === 0) {
        errors.push(`${entry.id} is marked "implemented" but has no files in \`tests\`.`);
        continue;
      }
      for (const relTest of entry.tests) {
        const absTest = path.join(repoRoot, relTest);
        if (!fs.existsSync(absTest)) {
          errors.push(`${entry.id} references missing test file: ${relTest}`);
          continue;
        }
        if (CODE_TEST_EXT_RE.test(relTest)) {
          const content = fs.readFileSync(absTest, "utf8");
          if (!content.includes(`[${entry.id}]`) && !content.includes(entry.id)) {
            errors.push(`${entry.id} is mapped to ${relTest}, but ${relTest} does not reference [${entry.id}].`);
          }
          if (FORBIDDEN_SKIP_OR_ONLY_RE.test(content)) {
            errors.push(`${relTest} contains .skip/.only/.fixme which is disallowed for traced tests.`);
          }
        }
      }
    }
  }

  for (const srcId of sourceIds) {
    if (!byId.has(srcId)) {
      errors.push(`${srcId} exists in testing-and-quality.md but is missing from traceability.json.`);
    }
  }

  // Scan code test files for [TC-xxx] tags and ensure they are registered cleanly
  const testFiles = CODE_TEST_DIRS.flatMap(collectTestFiles);
  for (const relTest of testFiles) {
    const content = fs.readFileSync(path.join(repoRoot, relTest), "utf8");
    const tags = new Set();
    for (const m of content.matchAll(TC_TAG_RE)) {
      tags.add(m[1]);
    }
    for (const tag of tags) {
      const entry = byId.get(tag);
      if (!entry) {
        errors.push(`${relTest} tags [${tag}], which is not defined in traceability.json.`);
      } else if (entry.status !== "implemented" || !entry.tests.includes(relTest)) {
        errors.push(
          `${relTest} tags [${tag}], so traceability.json must mark ${tag} as "implemented" and include "${relTest}" in \`tests\`.`,
        );
      }
    }
  }

  if (errors.length > 0) {
    fail(errors);
  }

  // Print concise summary by sprint
  const counts = {};
  for (const entry of entries) {
    const s = entry.plannedSprint || "Unknown";
    counts[s] ??= { total: 0, implemented: 0, manual: 0, pending: 0 };
    counts[s].total += 1;
    counts[s][entry.status] += 1;
  }

  console.log(`Traceability check PASSED (${entries.length} test cases verified, ${testFiles.length} test files scanned).`);
  for (const [sprint, c] of Object.entries(counts)) {
    console.log(`  ${sprint}: ${c.implemented} implemented, ${c.manual} manual, ${c.pending} pending (total ${c.total})`);
  }
}

main();
