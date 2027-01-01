// Sinh docs/planning/ac-tc-table.md (US → AC → TC → file test) từ user-stories.md,
// testing-and-quality.md và traceability.json. Chạy: node scripts/generate-ac-tc-table.mjs
// check-traceability.mjs gọi buildAcTcTable() để báo lỗi khi bảng đã commit bị cũ.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repoRoot = path.resolve(import.meta.dirname, "..");
export const acTcTablePath = path.join(repoRoot, "docs/planning/ac-tc-table.md");

const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8").split(/\r?\n/);
const splitRow = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim());
const cell = (text) => text.replace(/(?<!\\)\|/g, "\\|");

/** User Story theo thứ tự trong user-stories.md, kèm các AC đã có mã. */
function readStories() {
  const stories = [];
  for (const line of read("docs/requirements/user-stories.md")) {
    const us = line.match(/^\*\*(US-[A-Z]+-\d{2}) – (.+?)\s*\\\[/);
    if (us) {
      stories.push({ id: us[1], title: us[2], ucs: [...new Set(line.match(/UC-\d{2}/g) ?? [])], acs: [] });
      continue;
    }
    const ac = line.match(/^- \*\*(AC\d+-US-[A-Z]+-\d{2})(?: \((.+?)\))?: Given/);
    if (ac) stories.at(-1).acs.push({ id: ac[1], name: ac[2] ?? "" });
  }
  return stories;
}

/** TC trong testing-and-quality.md, ghép với trạng thái và file test trong traceability.json. */
function readTestCases() {
  const registry = new Map(JSON.parse(read("docs/planning/traceability.json").join("\n")).testCases.map((e) => [e.id, e]));
  const rows = read("docs/planning/testing-and-quality.md").filter((l) => l.startsWith("|")).map(splitRow);
  const header = rows.find((r) => r[0] === "Test Case ID") ?? [];
  const at = (row, name) => row[header.indexOf(name)] ?? "";
  return rows.filter((r) => /^TC-\d{3}$/.test(r[0])).map((r) => ({
    id: r[0],
    relatedAc: at(r, "Related AC"),
    requirement: at(r, "Related Requirement"),
    scenario: at(r, "Test Scenario"),
    expected: at(r, "Expected Result"),
    type: at(r, "Test Type"),
    ...registry.get(r[0]),
  }));
}

function testLinks(tc) {
  if (!tc.tests?.length) return "Chưa có test";
  return tc.tests.map((file) => `[${path.posix.basename(file)}](../../${file})`).join("<br>");
}

export function buildAcTcTable() {
  const stories = readStories();
  const testCases = readTestCases();
  const byAc = new Map();
  for (const tc of testCases) {
    if (tc.ac) byAc.set(tc.ac, [...(byAc.get(tc.ac) ?? []), tc]);
  }
  const coded = stories.filter((s) => s.acs.length > 0);
  const others = testCases.filter((tc) => !tc.ac);
  const acCount = coded.reduce((sum, s) => sum + s.acs.length, 0);

  const out = [
    "<!-- File sinh tự động, không sửa tay. Chạy: node scripts/generate-ac-tc-table.mjs -->",
    "",
    "# Bảng tra US → AC → TC → file test",
    "",
    "Muốn biết một AC có những TC nào, tìm mã AC (ví dụ `AC3-US-CLS-01`) trong file này. Mỗi dòng là một TC; một AC có nhiều TC thì có nhiều dòng liền nhau.",
    "",
    "Bảng được sinh từ [`user-stories.md`](../requirements/user-stories.md), [`testing-and-quality.md`](testing-and-quality.md) và [`traceability.json`](traceability.json). Sửa ở ba file đó rồi chạy `node scripts/generate-ac-tc-table.mjs`; CI báo lỗi nếu bảng bị cũ.",
    "",
    `Hiện có ${coded.length} User Story, ${acCount} AC có mã, ${testCases.length - others.length} TC gắn AC và ${others.length} TC chưa gắn hoặc không gắn AC (mục cuối).`,
  ];
  for (const story of coded) {
    out.push("", `## ${story.id} – ${story.title}`, "", `Use Case: ${story.ucs.join(", ") || "—"}`, "");
    out.push("| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |", "| --- | --- | --- | --- | --- | --- |");
    for (const ac of story.acs) {
      for (const tc of byAc.get(ac.id) ?? [null]) {
        const tail = tc ? [tc.id, tc.scenario, tc.expected, testLinks(tc)] : ["Chưa có TC", "", "", ""];
        out.push(`| ${[ac.id, cell(ac.name), ...tail].join(" | ")} |`);
      }
    }
  }
  out.push(
    "", "## TC chưa gắn hoặc không gắn AC", "",
    "`—` là TC phi chức năng hoặc nghiệm thu chung, không thuộc AC nào. Mã dạng `US-TAKE-10/AC2*` là AC dự kiến của story chưa được cấp mã; khi làm story đó phải cấp mã và tách TC.", "",
    "| TC | AC dự kiến | Yêu cầu | Loại | Tình huống | File test |", "| --- | --- | --- | --- | --- | --- |",
  );
  for (const tc of others) out.push(`| ${[tc.id, tc.relatedAc, tc.requirement, tc.type, tc.scenario, testLinks(tc)].join(" | ")} |`);
  return `${out.join("\n")}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.writeFileSync(acTcTablePath, buildAcTcTable());
  console.log(`Wrote ${path.relative(repoRoot, acTcTablePath)}`);
}
