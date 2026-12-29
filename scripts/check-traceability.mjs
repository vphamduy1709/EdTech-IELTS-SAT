import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const qaDocPath = path.join(repoRoot, "docs/planning/testing-and-quality.md");
const registryPath = path.join(repoRoot, "docs/planning/traceability.json");
const specsDir = path.join(repoRoot, "specs");

const CODE_TEST_DIRS = [
  "backend/src",
  "frontend/src",
  "e2e/tests",
];
const CODE_TEST_EXT_RE = /\.(test|spec)\.(ts|tsx|js|jsx)$/;
const TC_TAG_RE = /\[(TC-\d{3})\]/g;
const AC_TAG_RE = /\[(AC-\d{3}-\d{2})\]/g;
const SPEC_DIR_RE = /^(\d{3})-/;
// Dòng có mã AC, hoặc dòng "**Given**" chưa gắn mã (spec 007 có tiêu chí không viết theo Given/When/Then).
const SCENARIO_LINE_RE = /^\s*\d+\.\s+(?:\*\*\[(AC-\d{3}-\d{2})\]\*\*\s|\*\*Given\*\*)/;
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

function parseSpecAcceptanceCriteria(errors) {
  const specs = [];
  const acById = new Map();
  if (!fs.existsSync(specsDir)) {
    return { specs, acById };
  }

  for (const entry of fs.readdirSync(specsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const dirMatch = entry.name.match(SPEC_DIR_RE);
    if (!dirMatch) continue;
    const specNum = dirMatch[1];
    const specPath = path.join(specsDir, entry.name, "spec.md");
    if (!fs.existsSync(specPath)) continue;

    const relSpec = path.relative(repoRoot, specPath).replaceAll(path.sep, "/");
    const content = fs.readFileSync(specPath, "utf8");
    const lines = content.split(/\r?\n/);
    const hasHistory = /^##\s+History\s*$/m.test(content);
    if (!hasHistory) {
      errors.push(`${relSpec} is missing a \`## History\` section.`);
    }
    const acIds = [];
    let totalScenarios = 0;
    let untaggedScenarios = 0;

    for (let i = 0; i < lines.length; i += 1) {
      const m = lines[i].match(SCENARIO_LINE_RE);
      if (!m) continue;
      totalScenarios += 1;
      const acId = m[1];
      if (!acId) {
        untaggedScenarios += 1;
        continue;
      }
      if (!acId.startsWith(`AC-${specNum}-`)) {
        errors.push(`${relSpec}:${i + 1} uses [${acId}] which does not match spec prefix AC-${specNum}-xx.`);
      }
      if (acById.has(acId)) {
        errors.push(`Duplicate AC ID [${acId}] in ${relSpec}:${i + 1} (already defined in ${acById.get(acId).spec}).`);
      } else {
        acById.set(acId, { id: acId, spec: relSpec, specDir: entry.name, line: i + 1, tests: new Set() });
      }
      acIds.push(acId);
    }

    const adopted = acIds.length > 0;
    if (adopted && untaggedScenarios > 0) {
      errors.push(`${relSpec} has ${acIds.length} tagged AC(s) but ${untaggedScenarios} scenario(s) are still missing [AC-${specNum}-xx].`);
    }

    specs.push({ specDir: entry.name, relSpec, totalScenarios, acIds, adopted });
  }

  return { specs, acById };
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

  // Scan specs/*/spec.md for Acceptance Criteria ([AC-NNN-XX])
  const { specs, acById } = parseSpecAcceptanceCriteria(errors);

  // Scan code test files for [TC-xxx] and [AC-xxx-yy] tags and ensure they are registered cleanly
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

    const acTags = new Set();
    for (const m of content.matchAll(AC_TAG_RE)) {
      acTags.add(m[1]);
    }
    if (acTags.size > 0 && FORBIDDEN_SKIP_OR_ONLY_RE.test(content)) {
      errors.push(`${relTest} contains .skip/.only/.fixme which is disallowed for AC-traced tests.`);
    }
    for (const acTag of acTags) {
      const acEntry = acById.get(acTag);
      if (!acEntry) {
        errors.push(`${relTest} tags [${acTag}], which is not defined in any specs/*/spec.md.`);
      } else {
        acEntry.tests.add(relTest);
      }
    }
  }

  // Validate optional acStatus overrides (manual / pending) in traceability.json
  const acStatusEntries = Array.isArray(registry.acStatus) ? registry.acStatus : [];
  const acStatusById = new Map();
  for (const item of acStatusEntries) {
    if (!item.id) {
      errors.push("`acStatus` entry missing `id`.");
      continue;
    }
    if (acStatusById.has(item.id)) {
      errors.push(`Duplicate \`acStatus\` entry for ${item.id}.`);
      continue;
    }
    if (!["manual", "pending"].includes(item.status)) {
      errors.push(`acStatus for ${item.id} has invalid status "${item.status}" (expected manual|pending).`);
      continue;
    }
    if (!item.reason || typeof item.reason !== "string" || item.reason.trim().length === 0) {
      errors.push(`acStatus for ${item.id} must include a non-empty \`reason\`.`);
      continue;
    }
    if (!acById.has(item.id)) {
      errors.push(`acStatus references ${item.id}, which is not defined in any specs/*/spec.md.`);
      continue;
    }
    acStatusById.set(item.id, item);
  }

  // Every AC in an adopted spec must be covered by at least one test file, or explicitly declared in acStatus
  for (const ac of acById.values()) {
    const override = acStatusById.get(ac.id);
    if (ac.tests.size === 0 && !override) {
      errors.push(`${ac.id} (${ac.spec}:${ac.line}) has no test referencing [${ac.id}] and is not declared in \`acStatus\`.`);
    } else if (ac.tests.size > 0 && override && override.status === "pending") {
      errors.push(`${ac.id} is marked "pending" in \`acStatus\` but is already covered by ${[...ac.tests].join(", ")}. Remove it from \`acStatus\`.`);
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

  // Print AC coverage summary
  const adoptedSpecs = specs.filter((s) => s.adopted);
  const pendingSpecs = specs.filter((s) => !s.adopted && s.totalScenarios > 0);
  if (adoptedSpecs.length > 0 || pendingSpecs.length > 0) {
    let totalAutomated = 0;
    let totalManual = 0;
    let totalPending = 0;
    const pendingList = [];

    console.log(`\nAC traceability (${adoptedSpecs.length}/${adoptedSpecs.length + pendingSpecs.length} specs with scenarios adopted):`);
    for (const s of adoptedSpecs) {
      let automated = 0;
      let manual = 0;
      let pending = 0;
      for (const id of s.acIds) {
        const ac = acById.get(id);
        const override = acStatusById.get(id);
        if (ac.tests.size > 0) {
          automated += 1;
        } else if (override?.status === "manual") {
          manual += 1;
        } else if (override?.status === "pending") {
          pending += 1;
          pendingList.push(`${id} (${s.relSpec}:${ac.line}) — ${override.reason}`);
        }
      }
      totalAutomated += automated;
      totalManual += manual;
      totalPending += pending;
      const parts = [`${automated} automated`];
      if (manual > 0) parts.push(`${manual} manual`);
      if (pending > 0) parts.push(`${pending} pending`);
      console.log(`  ${s.specDir}: ${parts.join(", ")} (total ${s.acIds.length})`);
    }
    const totalAcs = totalAutomated + totalManual + totalPending;
    console.log(`  Total: ${totalAutomated} automated, ${totalManual} manual, ${totalPending} pending (total ${totalAcs})`);
    if (pendingList.length > 0) {
      console.log("  Pending ACs (gaps to test):");
      for (const line of pendingList) {
        console.log(`    - ${line}`);
      }
    }
    if (pendingSpecs.length > 0) {
      const remainingScenarios = pendingSpecs.reduce((sum, s) => sum + s.totalScenarios, 0);
      console.log(`  Not yet tagged (${pendingSpecs.length} specs, ${remainingScenarios} scenarios): ${pendingSpecs.map((s) => s.specDir).join(", ")}`);
    }
  }
}

main();
