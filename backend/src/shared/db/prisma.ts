import { PrismaClient } from "@prisma/client";

// Một PrismaClient duy nhất cho cả process (tránh mở quá nhiều connection pool).
export const prisma = new PrismaClient();
