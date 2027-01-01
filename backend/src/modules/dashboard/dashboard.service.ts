import { Prisma } from "@prisma/client";
import { prisma } from "../../shared/db/prisma.js";
import type { AuthUser } from "../auth/auth.types.js";
import { listClassDashboardAssignments, listDueStudentAssignments } from "../assignment/assignment.service.js";
import type { AssignmentAttemptPort } from "../assignment/ports.js";
import { listAssignmentStats, listSubmittedClassScores } from "../attempt/attempt.dashboard-port.js";
import { listActiveClassStudents, loadOwnedClass } from "../classroom/classroom.policy.js";
import { listStudentHomeSessions } from "../classroom/classroom.service.js";
import { scoreNameCell } from "./score-csv.js";

const READ_SNAPSHOT = { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead };

// AC: AC1-US-DSH-01, AC2-US-DSH-01
export function getStudentHome(user: AuthUser, attemptPort: AssignmentAttemptPort) {
  return prisma.$transaction(async (db) => {
    const [{ now }] = await db.$queryRaw<Array<{ now: Date }>>`SELECT now() AS now`;
    const dueAssignments = await listDueStudentAssignments(user, now, attemptPort, db);
    const upcomingSessions = await listStudentHomeSessions(user, now, db);
    return { dueAssignments, upcomingSessions };
  }, READ_SNAPSHOT);
}

// AC: AC1-US-DSH-02, AC2-US-DSH-02
export function getClassDashboard(user: AuthUser, classId: string) {
  return prisma.$transaction(async (db) => {
    await loadOwnedClass(user, classId, db);
    const assignments = await listClassDashboardAssignments(user.orgId, classId, db);
    const roster = await listActiveClassStudents(classId, db);
    const stats = await listAssignmentStats(user.orgId, assignments.map(({ id }) => id), roster.map(({ id }) => id), db);
    const byAssignment = new Map(stats.map(row => [row.assignmentId, row]));
    return {
      classId,
      assignments: assignments.map(({ id, title }) => {
        const row = byAssignment.get(id);
        const eligibleCount = roster.length + (row?.submittedOutsideRoster ?? 0);
        const submittedCount = row?.submittedCount ?? 0;
        return {
          assignmentId: id, title, eligibleCount, submittedCount,
          submissionRate: eligibleCount > 0 ? submittedCount / eligibleCount : null,
          meanBand: row?.meanBand ?? null,
        };
      }),
    };
  }, READ_SNAPSHOT);
}

// AC: AC1-US-DSH-03, AC2-US-DSH-03
export function exportClassScores(user: AuthUser, classId: string) {
  return prisma.$transaction(async (db) => {
    await loadOwnedClass(user, classId, db);
    const assignments = await listClassDashboardAssignments(user.orgId, classId, db);
    const roster = await listActiveClassStudents(classId, db);
    const submitted = await listSubmittedClassScores(user.orgId, assignments.map(({ id }) => id), db);
    const byAssignment = new Map<string, typeof submitted>();
    for (const row of submitted) {
      const group = byAssignment.get(row.assignmentId);
      if (group) group.push(row);
      else byAssignment.set(row.assignmentId, [row]);
    }

    const lines = ["assignmentId,studentId,fullName,skill,submittedAt,band"];
    for (const { id, skill } of assignments) {
      const names = new Map(roster.map(({ id, fullName }) => [id, fullName]));
      const submissions = new Map((byAssignment.get(id) ?? []).map(row => [row.student.id, row]));
      for (const { student } of submissions.values()) names.set(student.id, student.fullName);
      for (const [studentId, fullName] of names) {
        const row = submissions.get(studentId);
        lines.push([id, studentId, scoreNameCell(fullName), skill.toUpperCase(),
          row?.submittedAt?.toISOString() ?? "", row?.band ?? ""].join(","));
      }
    }
    return lines.join("\r\n") + "\r\n";
  }, READ_SNAPSHOT);
}
