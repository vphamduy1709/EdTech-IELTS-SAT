import { Prisma } from "@prisma/client";
import { prisma } from "../../shared/db/prisma.js";
import type { AuthUser } from "../auth/auth.types.js";
import { listDueStudentAssignments } from "../assignment/assignment.service.js";
import type { AssignmentAttemptPort } from "../assignment/ports.js";
import { listStudentHomeSessions } from "../classroom/classroom.service.js";

export function getStudentHome(user: AuthUser, attemptPort: AssignmentAttemptPort) {
  return prisma.$transaction(async (db) => {
    const [{ now }] = await db.$queryRaw<Array<{ now: Date }>>`SELECT now() AS now`;
    const dueAssignments = await listDueStudentAssignments(user, now, attemptPort, db);
    const upcomingSessions = await listStudentHomeSessions(user, now, db);
    return { dueAssignments, upcomingSessions };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}
