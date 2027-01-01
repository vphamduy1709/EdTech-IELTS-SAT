import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  EXAMS,
  get,
  createExam,
  saveDraft,
  mcq,
  tfng,
  gap,
  group,
  passage,
  numbering,
  setupExamTest,
} from "../helpers.js";

setupExamTest();

describe("[UC-04][US-EXM-03][FR-EXM-05] đánh số câu liên tục", () => {
  /** Lưu nháp rồi kiểm số câu ở phản hồi, API đọc lại và DB. */
  async function check(examId: string, passages: object[], ids: string[]) {
    const res = await saveDraft(examId, { passages });
    expect(res.status).toBe(200);
    const expected = ids.map((id, i) => [id, i + 1]);
    expect(numbering(res.body.data)).toEqual(expected);
    expect(numbering((await get(`${EXAMS}/${examId}`)).body.data)).toEqual(expected);
    const rows = await prisma.question.findMany({ where: { examId }, orderBy: { number: "asc" } });
    expect(rows.map((r) => [r.id, r.number])).toEqual(expected);
  }

  it("[TC-011][AC1-US-EXM-03] renumbers the remaining questions 1..12 after deleting question 4 of 13", async () => {
    const { examId } = await createExam("READING");
    const questions = Array.from({ length: 13 }, () => tfng());
    const all = group(questions);
    const p = passage([all]);
    await check(examId, [p], questions.map((q) => q.id));
    const left = questions.filter((_, i) => i !== 3);
    await check(examId, [{ ...p, groups: [{ ...all, questions: left }] }], left.map((q) => q.id));
  });

  it("[TC-120][AC1-US-EXM-03] renumbers 1..N across passages after adding and reordering questions and groups", async () => {
    const { examId } = await createExam("READING");
    const [a, b, c, d, e] = [mcq(), tfng(), gap(), tfng(), mcq()];
    const g1 = group([a, b]);
    const g2 = group([c]);
    const g3 = group([d]);
    const p1 = passage([g1, g2]);
    const p2 = passage([g3]);

    await check(examId, [p1, p2], [a.id, b.id, c.id, d.id]);
    // thêm câu giữa nhóm
    await check(examId, [{ ...p1, groups: [{ ...g1, questions: [a, e, b] }, g2] }, p2], [a.id, e.id, b.id, c.id, d.id]);
    // đổi thứ tự câu
    await check(examId, [{ ...p1, groups: [{ ...g1, questions: [b, a] }, g2] }, p2], [b.id, a.id, c.id, d.id]);
    // đổi thứ tự nhóm
    await check(examId, [{ ...p1, groups: [g2, g1] }, p2], [c.id, a.id, b.id, d.id]);
    // xóa câu, xóa nhóm, chuyển nhóm sang passage khác
    await check(examId, [{ ...p1, groups: [{ ...g1, questions: [b] }] }, { ...p2, groups: [g3, g2] }], [b.id, d.id, c.id]);
  });
});
