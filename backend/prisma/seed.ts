import "dotenv/config";
import { PrismaClient } from "@prisma/client";

// Seed tổ chức mặc định (specs/001-auth T002) và bảng quy đổi band (specs/003-exam-authoring T002). Idempotent: chạy nhiều lần vẫn an toàn.
const prisma = new PrismaClient();

// Bảng quy đổi IELTS Academic Reading 40 câu do nhóm cung cấp 02/12/2026 (mức 10–40 nguồn ghi: IDP Việt Nam).
// Mức 0–9 là band ước tính; nguồn ghi 1–2 câu = 1.0–1.5 và 3–4 câu = 2.0–2.5, ở đây tách lần lượt từng câu.
// ID cố định để upsert: UNIQUE(org_id, code) không chặn trùng khi org_id là NULL.
const ACADEMIC_READING_40 = {
  id: "b4d5ca1e-0000-4000-8000-000000000040",
  orgId: null,
  code: "ielts_academic_reading_40",
  skill: "reading",
  totalQuestions: 40,
  isDefault: true,
  mapping: [
    { min: 39, max: 40, band: 9.0 },
    { min: 37, max: 38, band: 8.5 },
    { min: 35, max: 36, band: 8.0 },
    { min: 33, max: 34, band: 7.5 },
    { min: 30, max: 32, band: 7.0 },
    { min: 27, max: 29, band: 6.5 },
    { min: 23, max: 26, band: 6.0 },
    { min: 19, max: 22, band: 5.5 },
    { min: 15, max: 18, band: 5.0 },
    { min: 13, max: 14, band: 4.5 },
    { min: 10, max: 12, band: 4.0 },
    { min: 7, max: 9, band: 3.5 },
    { min: 5, max: 6, band: 3.0 },
    { min: 4, max: 4, band: 2.5 },
    { min: 3, max: 3, band: 2.0 },
    { min: 2, max: 2, band: 1.5 },
    { min: 1, max: 1, band: 1.0 },
    { min: 0, max: 0, band: 0.0 },
  ],
};

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: "default" },
    update: {},
    create: {
      name: "Default Organization",
      slug: "default",
      timezone: "Asia/Ho_Chi_Minh",
    },
  });
  console.log(`Seeded default organization: ${org.id}`);

  const scale = await prisma.bandScale.upsert({
    where: { id: ACADEMIC_READING_40.id },
    update: ACADEMIC_READING_40,
    create: ACADEMIC_READING_40,
  });
  console.log(`Seeded band scale: ${scale.code}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
