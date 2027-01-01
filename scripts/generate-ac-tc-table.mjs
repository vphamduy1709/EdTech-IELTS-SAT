// Sinh hai bảng US → AC → TC → file test và BR → AC → TC ở cuối docs/planning/traceability-matrix.md từ user-stories.md,
// testing-and-quality.md và traceability.json. Chạy: node scripts/generate-ac-tc-table.mjs
// Chỉ thay nội dung giữa hai dòng đánh dấu. check-traceability.mjs gọi isAcTcTableCurrent() để báo lỗi khi bảng bị cũ.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repoRoot = path.resolve(import.meta.dirname, "..");
const matrixPath = path.join(repoRoot, "docs/planning/traceability-matrix.md");
const BEGIN = "<!-- BEGIN AC-TC: sinh tự động, không sửa tay. Chạy: node scripts/generate-ac-tc-table.mjs -->";
const END = "<!-- END AC-TC -->";

const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8").split(/\r?\n/);
const splitRow = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim());
const cell = (text) => text.replace(/(?<!\\)\|/g, "\\|");

const readRegistry = () => JSON.parse(read("docs/planning/traceability.json").join("\n"));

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
  const registry = new Map(readRegistry().testCases.map((e) => [e.id, e]));
  const rows = read("docs/planning/testing-and-quality.md").filter((l) => l.startsWith("|")).map(splitRow);
  const header = rows.find((r) => r[0] === "Test Case ID") ?? [];
  const at = (row, name) => row[header.indexOf(name)] ?? "";
  return rows.filter((r) => /^TC-\d{3}$/.test(r[0])).map((r) => ({
    id: r[0],
    requirement: at(r, "Related Requirement"),
    scenario: at(r, "Test Scenario"),
    expected: at(r, "Expected Result"),
    type: at(r, "Test Type"),
    ...registry.get(r[0]),
  }));
}

/** Bảng BR → AC → TC, lấy từ `businessRules` trong traceability.json. */
function buildBrTable(testCases) {
  const byId = new Map(testCases.map((tc) => [tc.id, tc]));
  const names = new Map(read("docs/requirements/business-rules.md")
    .map((line) => line.match(/^\| \*\*(BR-[A-Z]+-\d{2})\*\* \| \*\*(.+?)\*\*/))
    .filter(Boolean).map((m) => [m[1], m[2].split(":")[0].replace(/ \(`CR-.*$/, "").trim()]));
  const count = { "Đã có test": 0, "Một phần": 0, "Chưa có test": 0 };
  const rows = readRegistry().businessRules.map(({ id, testCases: ids, gap }) => {
    const tcs = ids.map((tc) => byId.get(tc)).filter(Boolean);
    const tested = tcs.filter((tc) => tc.status === "implemented").length;
    const state = tested === 0 ? "Chưa có test" : tested < tcs.length || gap ? "Một phần" : "Đã có test";
    count[state] += 1;
    const byAc = new Map();
    for (const tc of tcs) byAc.set(tc.ac ?? "Không thuộc AC", [...(byAc.get(tc.ac ?? "Không thuộc AC") ?? []), tc]);
    const links = [...byAc].map(([ac, list]) => `${ac}: ${list.map((tc) => tc.id + (tc.status === "implemented" ? "" : "\\*")).join(", ")}`);
    return `| ${[id, cell(names.get(id) ?? ""), state, links.join("<br>"), cell(gap ?? "")].join(" | ")} |`;
  });
  return [
    "## Ánh xạ Business Rule, AC và TC", "",
    "Bảng cho biết từng BR được kiểm bằng TC nào, lấy từ `businessRules` trong [`traceability.json`](traceability.json). TC được chọn theo nội dung kiểm, không suy từ User Story. Dấu `*` là TC chưa có test tự động.", "",
    `Trong ${rows.length} BR: ${count["Đã có test"]} đã có test, ${count["Một phần"]} có một phần, ${count["Chưa có test"]} chưa có test.`, "",
    "| BR | Quy tắc | Tình trạng | AC: TC | Phần BR chưa có TC |", "| --- | --- | --- | --- | --- |", ...rows,
  ];
}

function testLinks(tc) {
  if (!tc.tests?.length) return "Chưa có test";
  return tc.tests.map((file) => `[${path.posix.basename(file)}](../../${file})`).join("<br>");
}

function buildAcTcTable() {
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
    "## Ánh xạ User Story, AC và TC",
    "",
    "> Phần này chỉ có trong repo, không đồng bộ từ Google Sheet; khi đồng bộ lại phải giữ nguyên.",
    "",
    "Muốn biết một AC có những TC nào, tìm mã AC (ví dụ `AC3-US-CLS-01`) trong phần này. Mỗi dòng là một TC; một AC có nhiều TC thì có nhiều dòng liền nhau.",
    "",
    "Bảng được sinh từ [`user-stories.md`](../requirements/user-stories.md), [`testing-and-quality.md`](testing-and-quality.md) và [`traceability.json`](traceability.json). Sửa ở ba file đó rồi chạy `node scripts/generate-ac-tc-table.mjs`; CI báo lỗi nếu bảng bị cũ.",
    "",
    `Hiện có ${coded.length} User Story, ${acCount} AC có mã, ${testCases.length - others.length} TC gắn AC và ${others.length} TC không gắn AC (mục cuối của phần này).`,
  ];
  for (const story of coded) {
    out.push("", `### ${story.id} – ${story.title}`, "", `Use Case: ${story.ucs.join(", ") || "—"}`, "");
    out.push("| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |", "| --- | --- | --- | --- | --- | --- |");
    for (const ac of story.acs) {
      for (const tc of byAc.get(ac.id) ?? [null]) {
        const tail = tc ? [tc.id, tc.scenario, tc.expected, testLinks(tc)] : ["Chưa có TC", "", "", ""];
        out.push(`| ${[ac.id, cell(ac.name), ...tail].join(" | ")} |`);
      }
    }
  }
  out.push(
    "", "### TC không gắn AC", "",
    "`—` là TC phi chức năng hoặc nghiệm thu chung, không thuộc AC nào.", "",
    "| TC | Yêu cầu | Loại | Tình huống | File test |", "| --- | --- | --- | --- | --- |",
  );
  for (const tc of others) out.push(`| ${[tc.id, tc.requirement, tc.type, tc.scenario, testLinks(tc)].join(" | ")} |`);
  out.push("", ...buildBrTable(testCases));
  return out.join("\n");
}

/** Nội dung ma trận (xuống dòng LF) với phần AC → TC được sinh lại. */
function renderMatrix(text) {
  const begin = text.indexOf(BEGIN);
  const end = text.indexOf(END);
  if (begin < 0 || end < begin) throw new Error("traceability-matrix.md: missing the BEGIN/END AC-TC markers.");
  return `${text.slice(0, begin)}${BEGIN}\n\n${buildAcTcTable()}\n\n${text.slice(end)}`;
}

export function isAcTcTableCurrent() {
  const text = fs.readFileSync(matrixPath, "utf8").replace(/\r\n/g, "\n");
  return text.includes(BEGIN) && text.includes(END) && renderMatrix(text) === text;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raw = fs.readFileSync(matrixPath, "utf8");
  const next = renderMatrix(raw.replace(/\r\n/g, "\n"));
  fs.writeFileSync(matrixPath, raw.includes("\r\n") ? next.replace(/\n/g, "\r\n") : next);
  console.log("Updated docs/planning/traceability-matrix.md");
}
