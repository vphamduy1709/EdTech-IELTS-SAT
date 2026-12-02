import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { ACADEMIC_READING_40 } from "./band-scales.js";

// Seed tổ chức mặc định (specs/001-auth T002) và bảng quy đổi band (specs/003-exam-authoring T002). Idempotent: chạy nhiều lần vẫn an toàn.
const prisma = new PrismaClient();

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
