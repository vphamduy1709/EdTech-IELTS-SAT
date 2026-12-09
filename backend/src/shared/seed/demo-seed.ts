import type { PrismaClient } from "@prisma/client";
import { DEFAULT_ORG_SLUG } from "../../modules/auth/auth.service.js";
import { hashPassword } from "../../modules/auth/password.js";
import { buildReadingRows } from "../../modules/exam/exam.draft.js";
import type { DraftReading } from "../../modules/exam/exam.schema.js";
import { ACADEMIC_READING_13, DEFAULT_BAND_SCALES } from "./band-scales.js";

/**
 * Script khởi tạo dữ liệu demo idempotent cho T-038 / NFR-DEP-01:
 * tối thiểu 1 giáo viên, 2 lớp, 15 học sinh, 3 đề thi (kèm ghi danh, lịch học và bài giao).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

function demoUuid(namespaceHex: string, index: number): string {
  return `de000000-${namespaceHex}-4000-8000-${String(index).padStart(12, "0")}`;
}

export const DEMO_DEFAULT_PASSWORD = "DemoPassword123!";

export const DEMO_TEACHER = {
  id: demoUuid("0001", 1),
  email: "teacher.demo@edtech.local",
  fullName: "Nguyễn Minh Anh",
};

const STUDENT_NAMES = [
  "Trần Gia Bảo",
  "Lê Khánh Linh",
  "Phạm Đức Huy",
  "Hoàng Minh Thư",
  "Vũ Quang Hải",
  "Đỗ Thảo Nguyên",
  "Bùi Tuấn Kiệt",
  "Ngô Hà My",
  "Dương Bảo Long",
  "Lý Ngọc Ánh",
  "Trịnh Quốc Khánh",
  "Phan Phương Anh",
  "Tạ Nhật Minh",
  "Đặng Hải Yến",
  "Nguyễn Đức Anh",
];

export const DEMO_STUDENTS = STUDENT_NAMES.map((fullName, index) => ({
  id: demoUuid("0002", index + 1),
  email: `student${String(index + 1).padStart(2, "0")}.demo@edtech.local`,
  fullName,
}));

export const DEMO_CLASSES = [
  {
    id: demoUuid("0003", 1),
    name: "IELTS Intensive 6.5 — K12",
    description: "Lớp luyện thi IELTS Academic Reading & Writing mục tiêu 6.5.",
    targetBand: 6.5,
    joinCode: "IELTS1",
    studentIndices: [0, 1, 2, 3, 4, 5, 6, 7], // 8 học sinh (HS 01..08)
    meetingUrl: "https://meet.google.com/demo-ielts-k12",
    sessionOffsetsDays: [2, 5],
  },
  {
    id: demoUuid("0003", 2),
    name: "IELTS Writing & Reading 7.0 — K14",
    description: "Lớp tăng tốc kỹ năng đọc hiểu học thuật và viết luận Task 2 mục tiêu 7.0.",
    targetBand: 7.0,
    joinCode: "IELTS2",
    studentIndices: [7, 8, 9, 10, 11, 12, 13, 14], // 8 học sinh (HS 08..15; HS 08 học cả 2 lớp)
    meetingUrl: "https://zoom.us/j/98765432100",
    sessionOffsetsDays: [3, 6],
  },
] as const;

export const DEMO_EXAMS = {
  reading1: {
    id: demoUuid("0004", 1),
    title: "IELTS Reading Demo 01 — Urban Vertical Farming",
    skill: "reading" as const,
    locked: true,
  },
  writing1: {
    id: demoUuid("0004", 2),
    title: "IELTS Writing Task 2 Demo — AI in Education",
    skill: "writing" as const,
    locked: true,
    prompt:
      "Artificial intelligence tools are increasingly used by students to assist with research and essay writing. " +
      "Some educators argue that this undermines independent critical thinking, while others believe it prepares " +
      "learners for the modern workplace.\n\nDiscuss both views and give your own opinion.",
    minWords: 250,
  },
  reading2: {
    id: demoUuid("0004", 3),
    title: "IELTS Reading Demo 02 — History of Timekeeping",
    skill: "reading" as const,
    locked: false,
  },
};

function buildReadingExam1Draft(): DraftReading {
  const opt = (qIdx: number, oIdx: number) => demoUuid("1100", qIdx * 10 + oIdx);
  return {
    passages: [
      {
        id: demoUuid("1001", 1),
        title: "Passage 1: The Rise of Urban Vertical Farming",
        content: [
          "As global urban populations expand, traditional horizontal agriculture faces mounting pressure from soil degradation, unpredictable weather, and long-distance supply chains. Vertical farming—the practice of growing crops in vertically stacked layers inside controlled indoor environments—has emerged as a promising supplement to conventional food production.",
          "Unlike open-field farms, vertical facilities rely on hydroponic or aeroponic systems that circulate nutrient-rich water directly to plant roots. According to a 2024 agricultural engineering review, modern aeroponic towers can cut water usage by up to 95 percent compared with conventional irrigation while eliminating agricultural runoff altogether.",
          "Lighting remains the single largest operational expense for indoor growers. Early prototypes depended on high-pressure sodium lamps that generated excessive heat, forcing operators to spend heavily on cooling. The adoption of tunable LED arrays has significantly lowered electricity demand by delivering only the specific red and blue wavelengths required for photosynthesis.",
          "Despite rapid technological progress, economists caution that vertical farming is unlikely to replace staple grain crops such as wheat, rice, or maize in the foreseeable future. Staple cereals require vast amounts of light energy per calorie produced, making indoor cultivation commercially unviable. Consequently, most profitable urban farms focus on fast-growing leafy greens, culinary herbs, and strawberries sold directly to local restaurants and supermarkets.",
        ].join("\n\n"),
        groups: [
          {
            id: demoUuid("1002", 1),
            instructions:
              "Questions 1–5: Do the following statements agree with the information given in the passage? Choose TRUE, FALSE, or NOT GIVEN.",
            questions: [
              {
                id: demoUuid("1003", 1),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Vertical farming grows crops in stacked layers within controlled indoor environments.",
                variant: "TFNG",
                correctValue: "TRUE",
              },
              {
                id: demoUuid("1003", 2),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Aeroponic systems use more water than traditional open-field irrigation.",
                variant: "TFNG",
                correctValue: "FALSE",
              },
              {
                id: demoUuid("1003", 3),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Most vertical farms in Europe receive direct government subsidies for electricity.",
                variant: "TFNG",
                correctValue: "NOT_GIVEN",
              },
              {
                id: demoUuid("1003", 4),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Tunable LED arrays reduced energy consumption compared with earlier sodium lamps.",
                variant: "TFNG",
                correctValue: "TRUE",
              },
              {
                id: demoUuid("1003", 5),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Economists expect indoor vertical farms to replace wheat and rice farming within ten years.",
                variant: "TFNG",
                correctValue: "FALSE",
              },
            ],
          },
          {
            id: demoUuid("1002", 2),
            instructions:
              "Questions 6–9: Complete the sentences below. Write NO MORE THAN TWO WORDS from the passage for each answer.",
            questions: [
              {
                id: demoUuid("1003", 6),
                type: "GAP_FILL",
                content: "Hydroponic and aeroponic systems deliver nutrient-rich water directly to ___.",
                wordLimit: 2,
                acceptedAnswers: ["plant roots", "roots"],
              },
              {
                id: demoUuid("1003", 7),
                type: "GAP_FILL",
                content: "The biggest ongoing cost for indoor vertical farms is ___.",
                wordLimit: 2,
                acceptedAnswers: ["lighting"],
              },
              {
                id: demoUuid("1003", 8),
                type: "GAP_FILL",
                content: "Tunable LEDs focus on red and blue wavelengths needed for ___.",
                wordLimit: 2,
                acceptedAnswers: ["photosynthesis"],
              },
              {
                id: demoUuid("1003", 9),
                type: "GAP_FILL",
                content: "Profitable urban farms typically grow herbs, strawberries, and ___.",
                wordLimit: 2,
                acceptedAnswers: ["leafy greens"],
              },
            ],
          },
          {
            id: demoUuid("1002", 3),
            instructions: "Questions 10–13: Choose the correct letter, A, B, C, or D.",
            questions: [
              {
                id: demoUuid("1003", 10),
                type: "MULTIPLE_CHOICE",
                content: "Why did early vertical farming prototypes have high cooling costs?",
                options: [
                  { id: opt(10, 1), text: "They were built only in tropical cities." },
                  { id: opt(10, 2), text: "High-pressure sodium lamps produced too much heat." },
                  { id: opt(10, 3), text: "Aeroponic pumps overheated the water supply." },
                  { id: opt(10, 4), text: "Glass roofs trapped summer sunlight." },
                ],
                correctOptionId: opt(10, 2),
              },
              {
                id: demoUuid("1003", 11),
                type: "MULTIPLE_CHOICE",
                content: "According to the 2024 review, what is a key environmental benefit of aeroponic towers?",
                options: [
                  { id: opt(11, 1), text: "They eliminate agricultural runoff." },
                  { id: opt(11, 2), text: "They restore depleted forest soil." },
                  { id: opt(11, 3), text: "They require zero electricity." },
                  { id: opt(11, 4), text: "They double the yield of staple wheat." },
                ],
                correctOptionId: opt(11, 1),
              },
              {
                id: demoUuid("1003", 12),
                type: "MULTIPLE_CHOICE",
                content: "Why are staple cereal crops unsuitable for commercial vertical farming?",
                options: [
                  { id: opt(12, 1), text: "Consumers prefer buying grains from distant farms." },
                  { id: opt(12, 2), text: "Cereal roots cannot absorb liquid nutrients." },
                  { id: opt(12, 3), text: "They demand too much light energy per calorie." },
                  { id: opt(12, 4), text: "They grow too quickly for stacked trays." },
                ],
                correctOptionId: opt(12, 3),
              },
              {
                id: demoUuid("1003", 13),
                type: "MULTIPLE_CHOICE",
                content: "Who are the main buyers of produce from profitable urban vertical farms?",
                options: [
                  { id: opt(13, 1), text: "International grain exporters" },
                  { id: opt(13, 2), text: "Local restaurants and supermarkets" },
                  { id: opt(13, 3), text: "Government food-reserve agencies" },
                  { id: opt(13, 4), text: "Animal feed manufacturers" },
                ],
                correctOptionId: opt(13, 2),
              },
            ],
          },
        ],
      },
    ],
  };
}

function buildReadingExam2Draft(): DraftReading {
  const opt = (qIdx: number, oIdx: number) => demoUuid("2100", qIdx * 10 + oIdx);
  return {
    passages: [
      {
        id: demoUuid("2001", 1),
        title: "Passage 1: Measuring the Hours — A Brief History of Timekeeping",
        content: [
          "For thousands of years, human societies measured the passage of time by observing celestial cycles. Sundials provided a reliable daytime reference in sunny regions, yet they became useless after sunset or beneath heavy cloud cover. To bridge these gaps, ancient civilizations in Egypt, Babylon, and China developed water clocks—known as clepsydrae—that tracked hours through the steady flow of water from a calibrated vessel.",
          "A decisive shift occurred in medieval Europe with the invention of the mechanical verge-and-foliot escapement around the late thirteenth century. Installed in cathedral towers, these early mechanical clocks regulated time through oscillating weights rather than flowing liquid, allowing townspeople to coordinate markets and civic duties by audible bells rather than visual dials.",
          "Accuracy leapt forward in 1656 when Dutch scientist Christiaan Huygens built the first pendulum clock, cutting daily error from roughly fifteen minutes to less than fifteen seconds. However, pendulums failed aboard pitching ships at sea, where precise timekeeping was urgently needed to calculate longitude. That maritime challenge was solved in the eighteenth century by English clockmaker John Harrison, whose marine chronometer kept accurate time across long ocean voyages.",
          "In the twentieth century, quartz crystal oscillators and later caesium atomic clocks redefined precision. Today, global satellite navigation systems and financial networks depend on atomic standards accurate to a fraction of a second over millions of years, making invisible synchronization a cornerstone of modern infrastructure.",
        ].join("\n\n"),
        groups: [
          {
            id: demoUuid("2002", 1),
            instructions:
              "Questions 1–5: Do the following statements reflect the claims of the writer? Choose YES, NO, or NOT GIVEN.",
            questions: [
              {
                id: demoUuid("2003", 1),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Sundials could not be relied upon during cloudy weather or at night.",
                variant: "YNNG",
                correctValue: "YES",
              },
              {
                id: demoUuid("2003", 2),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Water clocks were invented exclusively in medieval Europe.",
                variant: "YNNG",
                correctValue: "NO",
              },
              {
                id: demoUuid("2003", 3),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Christiaan Huygens collaborated directly with John Harrison on marine chronometers.",
                variant: "YNNG",
                correctValue: "NOT_GIVEN",
              },
              {
                id: demoUuid("2003", 4),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Pendulum clocks were impractical for determining longitude on ocean voyages.",
                variant: "YNNG",
                correctValue: "YES",
              },
              {
                id: demoUuid("2003", 5),
                type: "TRUE_FALSE_NOT_GIVEN",
                content: "Modern financial networks operate independently of atomic time standards.",
                variant: "YNNG",
                correctValue: "NO",
              },
            ],
          },
          {
            id: demoUuid("2002", 2),
            instructions:
              "Questions 6–9: Complete the notes below. Write NO MORE THAN TWO WORDS from the passage for each answer.",
            questions: [
              {
                id: demoUuid("2003", 6),
                type: "GAP_FILL",
                content: "Ancient water clocks were also known as ___.",
                wordLimit: 2,
                acceptedAnswers: ["clepsydrae"],
              },
              {
                id: demoUuid("2003", 7),
                type: "GAP_FILL",
                content: "Medieval tower clocks helped townspeople coordinate civic life using audible ___.",
                wordLimit: 2,
                acceptedAnswers: ["bells"],
              },
              {
                id: demoUuid("2003", 8),
                type: "GAP_FILL",
                content: "Accurate timekeeping at sea was essential for calculating ___.",
                wordLimit: 2,
                acceptedAnswers: ["longitude"],
              },
              {
                id: demoUuid("2003", 9),
                type: "GAP_FILL",
                content: "John Harrison solved the maritime navigation problem with his ___.",
                wordLimit: 2,
                acceptedAnswers: ["marine chronometer", "chronometer"],
              },
            ],
          },
          {
            id: demoUuid("2002", 3),
            instructions: "Questions 10–13: Choose the correct letter, A, B, C, or D.",
            questions: [
              {
                id: demoUuid("2003", 10),
                type: "MULTIPLE_CHOICE",
                content: "How did early medieval mechanical clocks regulate time?",
                options: [
                  { id: opt(10, 1), text: "Through calibrated water flow" },
                  { id: opt(10, 2), text: "Through oscillating weights" },
                  { id: opt(10, 3), text: "Through quartz vibrations" },
                  { id: opt(10, 4), text: "Through solar shadows" },
                ],
                correctOptionId: opt(10, 2),
              },
              {
                id: demoUuid("2003", 11),
                type: "MULTIPLE_CHOICE",
                content: "What was the main achievement of Huygens's 1656 pendulum clock?",
                options: [
                  { id: opt(11, 1), text: "It worked reliably on moving ships." },
                  { id: opt(11, 2), text: "It reduced daily error to under fifteen seconds." },
                  { id: opt(11, 3), text: "It eliminated the need for cathedral bells." },
                  { id: opt(11, 4), text: "It introduced caesium atomic resonance." },
                ],
                correctOptionId: opt(11, 2),
              },
              {
                id: demoUuid("2003", 12),
                type: "MULTIPLE_CHOICE",
                content: "Why did pendulum clocks fail at sea?",
                options: [
                  { id: opt(12, 1), text: "Saltwater rusted the brass gears." },
                  { id: opt(12, 2), text: "The pitching motion of ships disrupted the pendulum." },
                  { id: opt(12, 3), text: "Sailors lacked trained clockmakers." },
                  { id: opt(12, 4), text: "Cloud cover blocked calibration." },
                ],
                correctOptionId: opt(12, 2),
              },
              {
                id: demoUuid("2003", 13),
                type: "MULTIPLE_CHOICE",
                content: "Which modern systems rely on atomic timekeeping according to the passage?",
                options: [
                  { id: opt(13, 1), text: "Agricultural irrigation and urban transit" },
                  { id: opt(13, 2), text: "Satellite navigation and financial networks" },
                  { id: opt(13, 3), text: "Cathedral towers and public markets" },
                  { id: opt(13, 4), text: "Sundials and maritime lighthouses" },
                ],
                correctOptionId: opt(13, 2),
              },
            ],
          },
        ],
      },
    ],
  };
}

async function upsertReadingExam(
  prisma: PrismaClient,
  orgId: string,
  ownerId: string,
  spec: { id: string; title: string; locked: boolean },
  draft: DraftReading,
  now: Date,
) {
  await prisma.exam.upsert({
    where: { id: spec.id },
    update: {
      title: spec.title,
      status: "published",
      bandScaleId: ACADEMIC_READING_13.id,
      publishedAt: now,
      lockedAt: spec.locked ? now : null,
    },
    create: {
      id: spec.id,
      orgId,
      ownerId,
      title: spec.title,
      skill: "reading",
      status: "published",
      bandScaleId: ACADEMIC_READING_13.id,
      publishedAt: now,
      lockedAt: spec.locked ? now : null,
    },
  });

  const rows = buildReadingRows(spec.id, draft);

  for (const section of rows.sections) {
    await prisma.examSection.upsert({
      where: { id: section.id! },
      update: {
        position: section.position,
        title: section.title,
        body: section.body,
      },
      create: section,
    });
  }

  for (const group of rows.groups) {
    await prisma.questionGroup.upsert({
      where: { id: group.id! },
      update: {
        position: group.position,
        instructions: group.instructions,
      },
      create: group,
    });
  }

  for (const question of rows.questions) {
    await prisma.question.upsert({
      where: { id: question.id! },
      update: {
        position: question.position,
        number: question.number,
        type: question.type,
        content: question.content,
      },
      create: question,
    });
  }

  for (const key of rows.keys) {
    await prisma.questionKey.upsert({
      where: { questionId: key.questionId },
      update: { answer: key.answer },
      create: key,
    });
  }
}

async function upsertWritingExam(
  prisma: PrismaClient,
  orgId: string,
  ownerId: string,
  now: Date,
) {
  const spec = DEMO_EXAMS.writing1;
  await prisma.exam.upsert({
    where: { id: spec.id },
    update: {
      title: spec.title,
      status: "published",
      publishedAt: now,
      lockedAt: spec.locked ? now : null,
    },
    create: {
      id: spec.id,
      orgId,
      ownerId,
      title: spec.title,
      skill: "writing",
      status: "published",
      publishedAt: now,
      lockedAt: spec.locked ? now : null,
    },
  });

  const sectionId = demoUuid("3001", 1);
  const groupId = demoUuid("3002", 1);
  const questionId = demoUuid("3003", 1);

  await prisma.examSection.upsert({
    where: { id: sectionId },
    update: { body: spec.prompt, position: 1 },
    create: {
      id: sectionId,
      examId: spec.id,
      kind: "writing_task",
      position: 1,
      title: "Writing Task 2",
      body: spec.prompt,
    },
  });

  await prisma.questionGroup.upsert({
    where: { id: groupId },
    update: { position: 1 },
    create: {
      id: groupId,
      sectionId,
      position: 1,
      instructions: `Write at least ${spec.minWords} words.`,
    },
  });

  await prisma.question.upsert({
    where: { id: questionId },
    update: { content: { min_words: spec.minWords }, position: 1, number: 1 },
    create: {
      id: questionId,
      examId: spec.id,
      groupId,
      position: 1,
      number: 1,
      type: "essay",
      content: { min_words: spec.minWords },
    },
  });
}

export interface DemoSeedSummary {
  orgId: string;
  teacherEmail: string;
  teacherCount: number;
  studentCount: number;
  classCount: number;
  enrollmentCount: number;
  sessionCount: number;
  examCount: number;
  assignmentCount: number;
}

export async function seedDemoData(
  prisma: PrismaClient,
  opts: { password?: string; now?: Date } = {},
): Promise<DemoSeedSummary> {
  const now = opts.now ?? new Date();
  const password = opts.password ?? process.env.DEMO_SEED_PASSWORD ?? DEMO_DEFAULT_PASSWORD;
  const passwordHash = await hashPassword(password);

  // 1. Base seed: Default organization + default band scales
  const org = await prisma.organization.upsert({
    where: { slug: DEFAULT_ORG_SLUG },
    update: {},
    create: {
      name: "Default Organization",
      slug: DEFAULT_ORG_SLUG,
      timezone: "Asia/Ho_Chi_Minh",
    },
  });

  for (const bandScale of DEFAULT_BAND_SCALES) {
    await prisma.bandScale.upsert({
      where: { id: bandScale.id },
      update: bandScale,
      create: bandScale,
    });
  }

  // 2. 1 Giáo viên demo
  const teacher = await prisma.user.upsert({
    where: { email: DEMO_TEACHER.email },
    update: { fullName: DEMO_TEACHER.fullName, passwordHash },
    create: {
      id: DEMO_TEACHER.id,
      email: DEMO_TEACHER.email,
      fullName: DEMO_TEACHER.fullName,
      passwordHash,
    },
  });

  await prisma.orgMember.upsert({
    where: { orgId_userId: { orgId: org.id, userId: teacher.id } },
    update: { role: "teacher", status: "active" },
    create: { orgId: org.id, userId: teacher.id, role: "teacher", status: "active" },
  });

  // 3. 15 Học sinh demo
  const studentIds: string[] = [];
  for (const student of DEMO_STUDENTS) {
    const row = await prisma.user.upsert({
      where: { email: student.email },
      update: { fullName: student.fullName, passwordHash },
      create: {
        id: student.id,
        email: student.email,
        fullName: student.fullName,
        passwordHash,
      },
    });
    await prisma.orgMember.upsert({
      where: { orgId_userId: { orgId: org.id, userId: row.id } },
      update: { role: "student", status: "active" },
      create: { orgId: org.id, userId: row.id, role: "student", status: "active" },
    });
    studentIds.push(row.id);
  }

  // 4. 2 Lớp học + ghi danh + lịch buổi học sắp tới
  let enrollmentCount = 0;
  let sessionCount = 0;

  for (const [classIdx, cls] of DEMO_CLASSES.entries()) {
    await prisma.class.upsert({
      where: { id: cls.id },
      update: {
        name: cls.name,
        description: cls.description,
        targetBand: cls.targetBand,
        joinCode: cls.joinCode,
        status: "active",
        archivedAt: null,
      },
      create: {
        id: cls.id,
        orgId: org.id,
        ownerId: teacher.id,
        name: cls.name,
        description: cls.description,
        targetBand: cls.targetBand,
        joinCode: cls.joinCode,
        status: "active",
      },
    });

    for (const sIdx of cls.studentIndices) {
      const studentId = studentIds[sIdx];
      await prisma.enrollment.upsert({
        where: { classId_studentId: { classId: cls.id, studentId } },
        update: { removedAt: null, removedBy: null },
        create: { classId: cls.id, studentId },
      });
      enrollmentCount += 1;
    }

    for (const [sessIdx, offsetDays] of cls.sessionOffsetsDays.entries()) {
      const sessionId = demoUuid("0005", classIdx * 10 + sessIdx + 1);
      const startsAt = new Date(now.getTime() + offsetDays * DAY_MS);
      const endsAt = new Date(startsAt.getTime() + 2 * HOUR_MS);
      await prisma.classSession.upsert({
        where: { id: sessionId },
        update: { startsAt, endsAt, meetingUrl: cls.meetingUrl },
        create: {
          id: sessionId,
          classId: cls.id,
          startsAt,
          endsAt,
          meetingUrl: cls.meetingUrl,
          createdBy: teacher.id,
        },
      });
      sessionCount += 1;
    }
  }

  // 5. 3 Đề thi (2 Reading 13 câu khớp ACADEMIC_READING_13 + 1 Writing Task 2)
  await upsertReadingExam(prisma, org.id, teacher.id, DEMO_EXAMS.reading1, buildReadingExam1Draft(), now);
  await upsertWritingExam(prisma, org.id, teacher.id, now);
  await upsertReadingExam(prisma, org.id, teacher.id, DEMO_EXAMS.reading2, buildReadingExam2Draft(), now);

  // 6. Bài giao demo cho cả 2 lớp (đang mở & sắp mở)
  const assignmentsSpec = [
    {
      id: demoUuid("0006", 1),
      classId: DEMO_CLASSES[0].id,
      examId: DEMO_EXAMS.reading1.id,
      opensAt: new Date(now.getTime() - 1 * DAY_MS),
      dueAt: new Date(now.getTime() + 7 * DAY_MS),
      durationMinutes: 20,
    },
    {
      id: demoUuid("0006", 2),
      classId: DEMO_CLASSES[0].id,
      examId: DEMO_EXAMS.writing1.id,
      opensAt: new Date(now.getTime() - 1 * DAY_MS),
      dueAt: new Date(now.getTime() + 10 * DAY_MS),
      durationMinutes: 40,
    },
    {
      id: demoUuid("0006", 3),
      classId: DEMO_CLASSES[1].id,
      examId: DEMO_EXAMS.reading1.id,
      opensAt: new Date(now.getTime() - 1 * DAY_MS),
      dueAt: new Date(now.getTime() + 5 * DAY_MS),
      durationMinutes: 20,
    },
    {
      id: demoUuid("0006", 4),
      classId: DEMO_CLASSES[1].id,
      examId: DEMO_EXAMS.writing1.id,
      opensAt: new Date(now.getTime() + 1 * DAY_MS),
      dueAt: new Date(now.getTime() + 14 * DAY_MS),
      durationMinutes: 40,
    },
  ];

  for (const a of assignmentsSpec) {
    await prisma.assignment.upsert({
      where: { id: a.id },
      update: {
        opensAt: a.opensAt,
        dueAt: a.dueAt,
        durationMinutes: a.durationMinutes,
        status: "active",
      },
      create: {
        id: a.id,
        orgId: org.id,
        classId: a.classId,
        examId: a.examId,
        assignedBy: teacher.id,
        opensAt: a.opensAt,
        dueAt: a.dueAt,
        durationMinutes: a.durationMinutes,
        status: "active",
      },
    });
  }

  return {
    orgId: org.id,
    teacherEmail: DEMO_TEACHER.email,
    teacherCount: 1,
    studentCount: DEMO_STUDENTS.length,
    classCount: DEMO_CLASSES.length,
    enrollmentCount,
    sessionCount,
    examCount: 3,
    assignmentCount: assignmentsSpec.length,
  };
}
