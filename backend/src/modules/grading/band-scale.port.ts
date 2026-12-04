import type { Prisma } from "@prisma/client";
import { z } from "zod";

const bandMapping = z.array(z.object({
  min: z.number().int().nonnegative(),
  max: z.number().int().nonnegative(),
  band: z.number().min(0).max(9).multipleOf(0.5),
}));

function coversAllScores(mapping: Prisma.JsonValue, totalQuestions: number) {
  const parsed = bandMapping.safeParse(mapping);
  if (!parsed.success) return false;
  let next = 0;
  for (const range of parsed.data.sort((a, b) => a.min - b.min)) {
    if (range.min !== next || range.max < range.min || range.max > totalQuestions) return false;
    next = range.max + 1;
  }
  return next === totalQuestions + 1;
}

/** Chọn bảng đúng số câu, ưu tiên cấu hình của tổ chức và giữ bảng đã gắn với đề. */
export async function findReadingBandScale(
  orgId: string, totalQuestions: number, pinnedId: string | null, db: Prisma.TransactionClient,
) {
  if (totalQuestions < 1) return null;
  const candidates = await db.bandScale.findMany({
    where: { id: pinnedId ?? undefined, skill: "reading", totalQuestions, OR: [{ orgId }, { orgId: null }] },
    orderBy: [{ isDefault: "desc" }, { id: "asc" }],
    select: { id: true, orgId: true, mapping: true },
  });
  const valid = candidates.filter(({ mapping }) => coversAllScores(mapping, totalQuestions));
  return valid.find((row) => row.orgId === orgId)?.id ?? valid[0]?.id ?? null;
}
