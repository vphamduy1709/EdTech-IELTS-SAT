import type { Prisma } from "@prisma/client";
import { z } from "zod";

const bandMapping = z.array(z.object({
  min: z.number().int().nonnegative(),
  max: z.number().int().nonnegative(),
  band: z.number().min(0).max(9).multipleOf(0.5),
}));

function parseCompleteMapping(mapping: Prisma.JsonValue, totalQuestions: number) {
  const parsed = bandMapping.safeParse(mapping);
  if (!parsed.success) return null;
  let next = 0;
  for (const range of parsed.data.sort((a, b) => a.min - b.min)) {
    if (range.min !== next || range.max < range.min || range.max > totalQuestions) return null;
    next = range.max + 1;
  }
  return next === totalQuestions + 1 ? parsed.data : null;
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
  const valid = candidates.filter(({ mapping }) => parseCompleteMapping(mapping, totalQuestions) !== null);
  return valid.find((row) => row.orgId === orgId)?.id ?? valid[0]?.id ?? null;
}

/** Load only the scale pinned to the assigned exam; H2 must never pick a fallback. */
export async function loadPinnedReadingBandScale(
  orgId: string, totalQuestions: number, pinnedId: string | null, db: Prisma.TransactionClient,
) {
  if (!pinnedId || totalQuestions < 1) return null;
  const row = await db.bandScale.findFirst({
    where: { id: pinnedId, skill: "reading", totalQuestions, OR: [{ orgId }, { orgId: null }] },
    select: { id: true, mapping: true },
  });
  if (!row) return null;
  const mapping = parseCompleteMapping(row.mapping, totalQuestions);
  return mapping ? { id: row.id, totalQuestions, mapping } : null;
}
