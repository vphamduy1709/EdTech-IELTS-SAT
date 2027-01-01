import fs from "node:fs";
import path from "node:path";
import { isAcTcTableCurrent } from "./generate-ac-tc-table.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..");
const qaDocPath = path.join(repoRoot, "docs/planning/testing-and-quality.md");
const registryPath = path.join(repoRoot, "docs/planning/traceability.json");
const userStoriesPath = path.join(repoRoot, "docs/requirements/user-stories.md");
const businessRulesPath = path.join(repoRoot, "docs/requirements/business-rules.md");
const matrixPath = path.join(repoRoot, "docs/planning/traceability-matrix.md");
const specsDir = path.join(repoRoot, "specs");

const CODE_TEST_DIRS = [
  "backend/src",
  "frontend/src",
  "e2e/tests",
];
const CODE_TEST_EXT_RE = /\.(test|spec)\.(ts|tsx|js|jsx)$/;
// Code sản phẩm ghi AC ở hàm chính bằng comment, ví dụ "// AC: AC2-US-CLS-01".
const CODE_DIRS = ["backend/src", "frontend/src"];
const CODE_EXT_RE = /\.(ts|tsx|css)$/;
const TC_ID_RE = /^TC-\d{3}$/;
// Mã AC do user-stories.md cấp: AC<n>-US-<MODULE>-<STT>.
const AC_ID_RE = /^AC\d+-(US-[A-Z]+-\d{2})$/;
const OLD_AC_TAG_RE = /\[AC-\d{3}-\d{2}\]/g;
// Chuỗi tiêu đề bắt đầu bằng một dãy tag, ví dụ "[TC-005][AC2-US-CLS-01] ...".
const TAGGED_TITLE_RE = /(["'`])((?:\[[A-Za-z][\w-]*\])+)/g;
const SPEC_DIR_RE = /^(\d{3})-/;
// Dòng có mã AC, hoặc dòng "**Given**" chưa gắn mã (spec 007 có tiêu chí không viết theo Given/When/Then).
const SCENARIO_LINE_RE = /^\s*\d+\.\s+(?:\*\*\[([^\]]+)\]\*\*\s|\*\*Given\*\*)/;
// Test của một User Story nằm ở UC-<nn>-<mô-tả>/US-<MODULE>-<nn>-<mô-tả>.test.ts(x).
const US_FILE_RE = /^(US-[A-Z]+-\d{2})-[a-z0-9-]+\.test\.tsx?$/;
const UC_DIR_RE = /^(UC-\d{2})-[a-z0-9-]+$/;
const E2E_FILE_RE = /^UC-\d{2}-[a-z0-9-]+\.spec\.ts$/;
// smoke không thuộc Use Case nào.
const E2E_NAME_EXCEPTIONS = new Set(["smoke.spec.ts"]);
// Lời gọi it/test kèm tiêu đề, gồm cả it.each([...])("...").
const TEST_TITLE_RE = /^[ \t]*(?:it|test)(?:\(|\.each\b[\s\S]*?\)\()\s*(["'`])((?:\\.|(?!\1)[\s\S])*)\1/gm;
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

/** Tách một dòng bảng Markdown thành các ô, bỏ qua dấu \| đã escape. */
function splitRow(line) {
  return line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim());
}

const listCell = (cell = "") => (cell === "—" ? [] : cell.split(",").map((item) => item.trim()).filter(Boolean));
const sameSet = (a, b) => a.length === b.length && new Set([...a, ...b]).size === a.length;

/**
 * Cột Related AC của bảng test case phải khớp `ac` trong traceability.json và mã trong user-stories.md.
 * Một TC có tối đa một AC (CR-14), kể cả TC của story chưa làm (CR-15).
 */
function checkRelatedAcColumn(byId, issued, errors) {
  const rows = fs.readFileSync(qaDocPath, "utf8").split(/\r?\n/).filter((l) => l.startsWith("|")).map(splitRow);
  const col = rows.find((r) => r[0] === "Test Case ID")?.indexOf("Related AC") ?? -1;
  if (col < 0) {
    errors.push("testing-and-quality.md: the test case table has no `Related AC` column.");
    return;
  }
  for (const row of rows.filter((r) => TC_ID_RE.test(r[0]))) {
    const [tc] = row;
    if (!row[col]) errors.push(`testing-and-quality.md: ${tc} has an empty Related AC cell (use — when no AC applies).`);
    const items = listCell(row[col]);
    for (const item of items) {
      if (!issued.has(item)) {
        errors.push(`testing-and-quality.md: ${tc} lists "${item}" in Related AC, which is not defined in user-stories.md.`);
      }
    }
    const entry = byId.get(tc);
    if (!entry) continue;
    if (items.length > 1) errors.push(`testing-and-quality.md: ${tc} lists ${items.length} ACs; one test case checks at most one AC, so split it.`);
    if ((items[0] ?? null) !== (entry.ac ?? null)) {
      errors.push(`testing-and-quality.md: Related AC of ${tc} is ${items[0] ?? "—"}, but \`ac\` in traceability.json is ${entry.ac ?? "null"}.`);
    }
  }
}

/** Đọc các mã BR trong một đoạn, kể cả dạng rút gọn "BR-AUTH-01..04" và "BR-EXM-08, 09". */
function expandBrCodes(text) {
  const codes = [];
  for (const [, prefix, rest] of text.matchAll(/(BR-[A-Z]+)-(\d{2}(?:(?:\.\.|, ?)\d{2}\b)*)/g)) {
    for (const part of rest.split(/, ?/)) {
      const [from, to = from] = part.split("..").map(Number);
      for (let n = from; n <= to; n += 1) codes.push(`${prefix}-${String(n).padStart(2, "0")}`);
    }
  }
  return codes;
}

/** Hai bảng UC → BR và BR → UC phải đủ BR, khớp nguồn và là nghịch đảo của nhau. */
function checkBrUcMapping(stories, errors) {
  const doc = "traceability-matrix.md";
  const cited = new Map(); // BR -> UC ghi ở cột Nguồn tham chiếu
  for (const line of fs.readFileSync(businessRulesPath, "utf8").split(/\r?\n/)) {
    const br = line.match(/^\| \*\*(BR-[A-Z]+-\d{2})\*\* \|/)?.[1];
    if (br) cited.set(br, splitRow(line).at(-1).match(/UC-\d{2}/g) ?? []);
  }
  const brStories = new Map(); // BR -> US dẫn BR đó
  let us = null;
  for (const line of fs.readFileSync(userStoriesPath, "utf8").split(/\r?\n/)) {
    us = line.match(/^\*\*(US-[A-Z]+-\d{2}) – /)?.[1] ?? us;
    if (!line.startsWith("**Ràng buộc & Truy vết")) continue;
    for (const br of expandBrCodes(line.split(" | ")[0])) {
      if (!cited.has(br)) errors.push(`user-stories.md: ${us} cites ${br}, which is not defined in business-rules.md.`);
      brStories.set(br, [...(brStories.get(br) ?? []), us]);
    }
  }

  const brToUc = new Map();
  const ucToBr = new Map();
  // Phần AC-TC sinh tự động ở cuối file không thuộc hai bảng UC ↔ BR.
  const manual = fs.readFileSync(matrixPath, "utf8").split("<!-- BEGIN AC-TC")[0];
  for (const line of manual.split(/\r?\n/)) {
    if (!/^\| (BR-[A-Z]+-\d{2}|UC-\d{2}) \|/.test(line)) continue;
    const row = splitRow(line);
    const table = row[0].startsWith("BR") ? brToUc : ucToBr;
    if (table.has(row[0])) errors.push(`${doc}: ${row[0]} is mapped twice.`);
    table.set(row[0], listCell(row[2]));
    if (table === brToUc && !sameSet(listCell(row[3]), brStories.get(row[0]) ?? [])) {
      errors.push(`${doc}: User Story of ${row[0]} must be [${(brStories.get(row[0]) ?? []).join(", ")}], as cited in user-stories.md.`);
    }
  }
  for (const [br, ucs] of cited) {
    const mapped = brToUc.get(br);
    if (!mapped?.length) {
      errors.push(`${doc}: ${br} is not mapped to any use case.`);
      continue;
    }
    const required = new Set([...ucs, ...(brStories.get(br) ?? []).flatMap((id) => [...(stories.get(id) ?? [])])]);
    for (const uc of required) {
      if (!mapped.includes(uc)) errors.push(`${doc}: ${br} must include ${uc} (from business-rules.md or user-stories.md).`);
    }
  }
  for (const [br, ucs] of brToUc) {
    if (!cited.has(br)) errors.push(`${doc}: ${br} is not defined in business-rules.md.`);
    for (const uc of ucs) {
      if (!ucToBr.get(uc)?.includes(br)) errors.push(`${doc}: BR → UC maps ${br} to ${uc}, but UC → BR does not.`);
    }
  }
  for (const [uc, brs] of ucToBr) {
    for (const br of brs) {
      if (!brToUc.get(br)?.includes(uc)) errors.push(`${doc}: UC → BR maps ${uc} to ${br}, but BR → UC does not.`);
    }
  }
  return { mappedBrs: brToUc.size, brStories: new Map([...cited.keys()].map((br) => [br, brStories.get(br) ?? []])) };
}

/**
 * `businessRules` trong traceability.json: mỗi BR phải có TC kiểm nó, hoặc ghi rõ phần còn thiếu ở `gap`.
 * TC được chọn theo nội dung kiểm, không suy từ User Story; ít nhất một AC phải thuộc US có dẫn BR.
 */
function checkBrTestCases(rules, brStories, byId, errors) {
  const seen = new Set();
  for (const { id, testCases = [], gap } of rules) {
    if (!brStories.has(id)) errors.push(`traceability.json: ${id} in \`businessRules\` is not defined in business-rules.md.`);
    if (seen.has(id)) errors.push(`traceability.json: ${id} is listed twice in \`businessRules\`.`);
    seen.add(id);
    for (const tc of testCases) {
      if (!byId.has(tc)) errors.push(`traceability.json: ${id} lists ${tc}, which does not exist.`);
    }
    if (testCases.length === 0) {
      if (!gap) errors.push(`${id} has no test case; add one or explain what is missing in \`gap\`.`);
      continue;
    }
    const acs = testCases.map((tc) => byId.get(tc)?.ac).filter(Boolean);
    const us = brStories.get(id) ?? [];
    if (!acs.some((ac) => us.some((story) => ac.endsWith(`-${story}`)))) {
      errors.push(`${id}: none of its test cases belongs to a user story that cites it in user-stories.md ([${us.join(", ")}]).`);
    }
  }
  for (const br of brStories.keys()) {
    if (!seen.has(br)) errors.push(`${br} is missing from \`businessRules\` in traceability.json.`);
  }
}

function collectFiles(dirRel, matches) {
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
      } else if (matches(entry.name)) {
        results.push(path.relative(repoRoot, fullPath).replaceAll(path.sep, "/"));
      }
    }
  }
  return results.sort();
}

const collectTestFiles = (dirRel) => collectFiles(dirRel, (name) => CODE_TEST_EXT_RE.test(name));

/** AC ghi trong code sản phẩm phải có thật; AC đã có test thì phải có ít nhất một comment ở code. */
function checkCodeAcComments(issued, acById, errors) {
  const inCode = new Set();
  const files = CODE_DIRS.flatMap((dir) => collectFiles(dir, (name) => CODE_EXT_RE.test(name) && !CODE_TEST_EXT_RE.test(name)))
    .filter((file) => !file.includes("/__tests__/"));
  for (const file of files) {
    fs.readFileSync(path.join(repoRoot, file), "utf8").split(/\r?\n/).forEach((line, i) => {
      for (const old of line.match(/\bAC-\d{3}-\d{2}\b|\bUS-[A-Z]+-\d{2} AC\d+\b/g) ?? []) {
        errors.push(`${file}:${i + 1} uses the old code "${old}"; write AC<n>-US-<MODULE>-<nn>.`);
      }
      const codes = line.match(/\bAC\d+-US-[A-Z]+-\d+\b/g) ?? [];
      if (/^\s*(\/\/|\/\*) AC:/.test(line) && codes.length === 0) errors.push(`${file}:${i + 1} has an "AC:" comment without a valid code.`);
      for (const ac of codes) {
        if (!issued.has(ac)) errors.push(`${file}:${i + 1} mentions ${ac}, which is not defined in user-stories.md.`);
        inCode.add(ac);
      }
    });
  }
  for (const ac of acById.values()) {
    if (ac.tests.size > 0 && !inCode.has(ac.id)) {
      errors.push(`${ac.id} has tests but no "// AC: ${ac.id}" comment in ${CODE_DIRS.join(" or ")}.`);
    }
  }
  return inCode.size;
}

/** Đọc các User Story và mã AC đã cấp trong user-stories.md. */
function parseUserStories(errors) {
  const stories = new Map();
  const issued = new Set();
  let current = null;
  fs.readFileSync(userStoriesPath, "utf8").split(/\r?\n/).forEach((line, i) => {
    const heading = line.match(/^\*\*(US-[A-Z]+-\d{2}) – /);
    if (heading) {
      current = heading[1];
      stories.set(current, new Set(line.match(/UC-\d{2}/g) ?? []));
      return;
    }
    const plain = line.match(/^- \*\*(AC\d+)\b(?!-)/);
    if (plain) errors.push(`user-stories.md:${i + 1} must write ${plain[1]} as ${plain[1]}-${current}.`);
    const ac = line.match(/^- \*\*(AC\d+-US-[A-Z]+-\d{2})\b/);
    if (!ac) return;
    if (ac[1].match(AC_ID_RE)[1] !== current) {
      errors.push(`user-stories.md:${i + 1} defines ${ac[1]} under ${current}.`);
    }
    if (issued.has(ac[1])) errors.push(`user-stories.md:${i + 1} defines ${ac[1]} twice.`);
    issued.add(ac[1]);
  });
  return { stories, issued };
}

/** Các tiêu đề describe/it/test có tag trong một file test. */
function parseTaggedTitles(content) {
  return [...content.matchAll(TAGGED_TITLE_RE)].map((m) => ({
    line: content.slice(0, m.index).split("\n").length,
    isDescribe: /\bdescribe(?:\.\w+)*\(\s*$/.test(content.slice(0, m.index)),
    tags: [...m[2].matchAll(/\[([^\]]+)\]/g)].map((t) => t[1]),
  }));
}

/** Kiểm tra tên file test; trả về mã US nếu file thuộc riêng một User Story. */
function checkTestFileName(relTest, stories, errors) {
  const parts = relTest.split("/");
  const name = parts.at(-1);
  if (relTest.startsWith("e2e/")) {
    if (!E2E_FILE_RE.test(name) && !E2E_NAME_EXCEPTIONS.has(name)) {
      errors.push(`${relTest}: E2E files must be named UC-<nn>-<description>.spec.ts.`);
    }
    return null;
  }
  const uc = parts.at(-2).match(UC_DIR_RE)?.[1];
  const us = name.match(US_FILE_RE)?.[1];
  if (!uc && !us && !/^U[CS]-/.test(name) && !/^UC-/.test(parts.at(-2))) return null;
  if (!uc || !us) {
    errors.push(`${relTest}: user story tests must be at UC-<nn>-<description>/US-<MODULE>-<nn>-<description>.test.ts(x).`);
    return null;
  }
  if (!stories.has(us)) {
    errors.push(`${relTest}: ${us} is not defined in user-stories.md.`);
  } else if (!stories.get(us).has(uc)) {
    errors.push(`${relTest}: ${us} belongs to ${[...stories.get(us)].join(", ")}, not ${uc}.`);
  }
  return us;
}

function parseSpecAcceptanceCriteria(issued, errors) {
  const specs = [];
  const acById = new Map();
  if (!fs.existsSync(specsDir)) {
    return { specs, acById };
  }

  for (const entry of fs.readdirSync(specsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const dirMatch = entry.name.match(SPEC_DIR_RE);
    if (!dirMatch) continue;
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
      if (!issued.has(acId)) {
        errors.push(`${relSpec}:${i + 1} uses [${acId}], which is not defined in user-stories.md.`);
        continue;
      }
      // Một AC được có nhiều kịch bản, kể cả ở nhiều spec; giữ vị trí đầu tiên để báo lỗi.
      if (!acById.has(acId)) {
        acById.set(acId, { id: acId, spec: relSpec, line: i + 1, tests: new Set() });
      }
      if (!acIds.includes(acId)) acIds.push(acId);
    }

    const adopted = acIds.length > 0;
    if (adopted && untaggedScenarios > 0) {
      errors.push(`${relSpec} has ${acIds.length} tagged AC(s) but ${untaggedScenarios} scenario(s) are still missing [AC<n>-US-<MODULE>-<nn>].`);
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
  for (const required of [userStoriesPath, businessRulesPath, matrixPath]) {
    if (!fs.existsSync(required)) fail([`Missing source doc: ${required}`]);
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
        }
      }
    }
  }

  for (const srcId of sourceIds) {
    if (!byId.has(srcId)) {
      errors.push(`${srcId} exists in testing-and-quality.md but is missing from traceability.json.`);
    }
  }

  const { stories, issued } = parseUserStories(errors);
  checkRelatedAcColumn(byId, issued, errors);
  const { mappedBrs, brStories } = checkBrUcMapping(stories, errors);
  checkBrTestCases(registry.businessRules ?? [], brStories, byId, errors);
  const { specs, acById } = parseSpecAcceptanceCriteria(issued, errors);

  // Đọc tag trên tiêu đề test: [TC-xxx] và [AC<n>-US-...] phải nằm ở it/test, không ở describe.
  const testFiles = CODE_TEST_DIRS.flatMap(collectTestFiles);
  for (const relTest of testFiles) {
    const content = fs.readFileSync(path.join(repoRoot, relTest), "utf8");
    const fileUs = checkTestFileName(relTest, stories, errors);
    const fileTcs = new Set();
    let traced = false;

    for (const old of new Set(content.match(OLD_AC_TAG_RE) ?? [])) {
      errors.push(`${relTest} still uses the old code ${old}; see docs/planning/ac-code-mapping.md.`);
    }

    const isE2e = relTest.startsWith("e2e/");
    if (isE2e || fileUs) {
      for (const match of content.matchAll(TEST_TITLE_RE)) {
        if (/^(\[TC-\d{3}\]|\[TECH\])/.test(match[2])) continue;
        const line = content.slice(0, match.index).split("\n").length;
        errors.push(`${relTest}:${line} must start with [TC-xxx], or [TECH] for a technical test.`);
      }
    }

    for (const { line, isDescribe, tags } of parseTaggedTitles(content)) {
      const tcs = tags.filter((t) => TC_ID_RE.test(t));
      const acs = tags.filter((t) => AC_ID_RE.test(t));
      const malformed = tags.filter((t) => /^(TC|AC)/.test(t) && !TC_ID_RE.test(t) && !AC_ID_RE.test(t) && !/^AC-\d{3}-\d{2}$/.test(t));
      for (const t of malformed) errors.push(`${relTest}:${line} has a malformed tag [${t}].`);
      if (tcs.length + acs.length === 0) continue;
      traced = true;
      if (isDescribe) {
        errors.push(`${relTest}:${line} puts ${[...tcs, ...acs].join(", ")} on a describe; put them on each it/test.`);
        continue;
      }
      if (tags.includes("TECH")) errors.push(`${relTest}:${line} is [TECH], so it must not carry TC or AC tags.`);
      if (!isE2e && (tcs.length > 1 || acs.length > 1)) {
        errors.push(`${relTest}:${line} carries ${[...tcs, ...acs].join(", ")}; a unit or integration test has one TC and its AC, so split it.`);
      }
      if (acs.length > 0 && tcs.length === 0) errors.push(`${relTest}:${line} tags ${acs.join(", ")} without a [TC-xxx].`);
      // AC trên test phải đúng bằng AC của các TC được khai.
      const expected = [...new Set(tcs.map((tc) => byId.get(tc)?.ac).filter(Boolean))];
      if (tcs.length > 0 && !sameSet(acs, expected)) {
        errors.push(`${relTest}:${line} tags [${acs.join(", ")}], but the ACs of ${tcs.join(", ")} are [${expected.join(", ")}].`);
      }
      if (tags.slice(0, tcs.length + acs.length).join() !== [...tcs, ...acs].join()) {
        errors.push(`${relTest}:${line} must start with [TC-xxx] tags, then [AC<n>-US-...] tags.`);
      }
      if (fileUs && acs.length > 0 && !acs[0].endsWith(`-${fileUs}`)) {
        errors.push(`${relTest}:${line} starts with ${acs[0]}, but the file belongs to ${fileUs}.`);
      }
      for (const ac of acs) {
        if (acById.has(ac)) acById.get(ac).tests.add(relTest);
        else errors.push(`${relTest}:${line} tags [${ac}], which is not defined in ${issued.has(ac) ? "any specs/*/spec.md" : "user-stories.md"}.`);
      }
      for (const tc of tcs) {
        fileTcs.add(tc);
      }
    }

    if (traced && FORBIDDEN_SKIP_OR_ONLY_RE.test(content)) {
      errors.push(`${relTest} contains .skip/.only/.fixme which is disallowed for traced tests.`);
    }
    for (const tag of fileTcs) {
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

  const codeAcs = checkCodeAcComments(issued, acById, errors);

  // `ac` của mỗi TC là một mã đã cấp hoặc null; mỗi AC có mã phải có ít nhất một TC.
  const acsWithTc = new Set();
  for (const entry of byId.values()) {
    if (entry.acs !== undefined) errors.push(`${entry.id} uses \`acs\`; write \`ac\` with one code or null (CR-14).`);
    if (entry.ac === undefined) {
      errors.push(`${entry.id} has no \`ac\` (use null when it covers no acceptance criterion).`);
      continue;
    }
    if (entry.ac === null) continue;
    if (typeof entry.ac !== "string" || !issued.has(entry.ac)) {
      errors.push(`${entry.id} has \`ac\` ${JSON.stringify(entry.ac)}, which is not one code defined in user-stories.md.`);
    }
    acsWithTc.add(entry.ac);
  }
  for (const ac of issued) {
    if (!acsWithTc.has(ac)) errors.push(`${ac} has no test case in traceability.json.`);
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
      errors.push(`${ac.id} (${ac.spec}:${ac.line}) has no test tagged [${ac.id}] and is not declared in \`acStatus\`.`);
    } else if (ac.tests.size > 0 && override && override.status === "pending") {
      errors.push(`${ac.id} is marked "pending" in \`acStatus\` but is already covered by ${[...ac.tests].join(", ")}. Remove it from \`acStatus\`.`);
    }
  }

  // Bảng tra AC → TC được sinh tự động, phải khớp với các file nguồn.
  if (!isAcTcTableCurrent()) {
    errors.push("traceability-matrix.md: the generated US/BR → AC → TC section is out of date. Run: node scripts/generate-ac-tc-table.mjs");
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

  console.log(`  ACs marked in code: ${codeAcs}`);
  console.log(`  Business rules mapped to use cases: ${mappedBrs}`);

  // Print AC coverage summary
  const adoptedSpecs = specs.filter((s) => s.adopted);
  const pendingSpecs = specs.filter((s) => !s.adopted && s.totalScenarios > 0);
  if (adoptedSpecs.length > 0 || pendingSpecs.length > 0) {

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
        }
      }
      const parts = [`${automated} automated`];
      if (manual > 0) parts.push(`${manual} manual`);
      if (pending > 0) parts.push(`${pending} pending`);
      console.log(`  ${s.specDir}: ${parts.join(", ")} (total ${s.acIds.length})`);
    }
    // Một AC có thể nằm ở nhiều spec nên tổng được đếm theo mã, không cộng các dòng trên.
    const totalAcs = acById.size;
    const uncovered = [...acById.values()].filter((ac) => ac.tests.size === 0);
    const totalManual = uncovered.filter((ac) => acStatusById.get(ac.id).status === "manual").length;
    const totalPending = uncovered.length - totalManual;
    const totalAutomated = totalAcs - uncovered.length;
    const pendingList = uncovered
      .filter((ac) => acStatusById.get(ac.id).status === "pending")
      .map((ac) => `${ac.id} (${ac.spec}:${ac.line}) — ${acStatusById.get(ac.id).reason}`);
    console.log(`  Unique ACs: ${totalAutomated} automated, ${totalManual} manual, ${totalPending} pending (total ${totalAcs})`);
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
