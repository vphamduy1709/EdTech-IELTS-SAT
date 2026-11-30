import "dotenv/config";
import { PrismaClient } from "@prisma/client";

// Seed tổ chức mặc định cho MVP (specs/001-auth T002). Idempotent: chạy nhiều lần vẫn an toàn.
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
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
