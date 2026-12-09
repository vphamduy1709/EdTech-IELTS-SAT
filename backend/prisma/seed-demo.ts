import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { DEMO_CLASSES, DEMO_DEFAULT_PASSWORD, DEMO_STUDENTS, seedDemoData } from "../src/shared/seed/demo-seed.js";

// CLI chạy script dữ liệu demo (T-038 / NFR-DEP-01). Idempotent: chạy nhiều lần vẫn an toàn.
const prisma = new PrismaClient();

async function main() {
  const summary = await seedDemoData(prisma);
  console.log("Demo data seeded successfully (NFR-DEP-01):");
  console.log(`  - Organization : ${summary.orgId}`);
  console.log(`  - Teacher (${summary.teacherCount})  : ${summary.teacherEmail}`);
  console.log(
    `  - Students (${summary.studentCount}): ${DEMO_STUDENTS[0].email} .. ${DEMO_STUDENTS[DEMO_STUDENTS.length - 1].email}`,
  );
  console.log(`  - Classes (${summary.classCount})  : ${DEMO_CLASSES.map((c) => `${c.name} [${c.joinCode}]`).join(" | ")}`);
  console.log(`  - Enrollments  : ${summary.enrollmentCount}`);
  console.log(`  - Sessions     : ${summary.sessionCount}`);
  console.log(`  - Exams        : ${summary.examCount}`);
  console.log(`  - Assignments  : ${summary.assignmentCount}`);
  console.log(
    `  - Password     : ${process.env.DEMO_SEED_PASSWORD ? "(from DEMO_SEED_PASSWORD)" : DEMO_DEFAULT_PASSWORD}`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
