# Data model mapping (no migration in Cluster C)

Canonical source: `docs/architecture/database-design.md` §7–8 and `backend/prisma/schema.prisma`. Quang owns H1 shared migration. This file describes fields consumed or projected by Cluster C, not a new schema.

| Field | Canonical constraint / role | Owner and use |
| --- | --- | --- |
| `Attempt.id` | Identity of one attempt; actual SQL column attempts.id | Quang creates, C scopes reads |
| `Attempt.status` | `in_progress` / `submitted` (ERD §7) | Quang finalizes; C requires submitted |
| `Attempt.raw_score` | Reading correct count, nullable before grading (ERD §7) | C writes on grade |
| `Attempt.max_score` | Reading question count, nullable before grading (ERD §7) | C writes on grade |
| `Attempt.band` | Reading lookup or published Writing band, nullable before result (ERD §7–8) | C projects |
| `Attempt.result_status` | `pending` / `graded` (ERD §7) | C updates on grade/publish |
| `AttemptAnswer.is_correct` | Per-question correctness, never in early Student DTO (ERD §7) | C writes, releases only via API-36 |
| `AttemptAnswer.score` | Per-question score (ERD §7) | C writes on Reading grade |
| `Assignment.due_at` | Deadline used for API-36 release + 30s (ERD §7) | Assignment owner; C reads via port |
| `Grade.attempt_id` | SQL column grades.attempt_id, unique together with question_id (ERD §8) | C owns grade |
| `Grade.question_id` | Essay identity paired with attempt (ERD §8) | C owns grade |
| `Grade.grader_id` | Teacher who graded (ERD §8) | C records |
| `Grade.status` | `draft` / `published` (ERD §8) | C controls transition |
| `Grade.overall_band` | Computed four-score band, null if incomplete (ERD §8, API-33) | C computes |
| `Grade.published_at` | Publication time, null while draft (ERD §8) | C records |
| `GradeItem.grade_id` | Parent grade (ERD §8) | C writes |
| `GradeItem.criterion` | `TR` / `CC` / `LR` / `GRA` for MVP; PK with `grade_id` (ERD §8) | C validates |
| `GradeItem.band` | 0–9 step 0.5; incomplete draft may omit/null per API-33 (ERD §8) | C validates |
| `GradeItem.comment` | Per-criterion text (ERD §8) | C writes, hides until publish |
| `Grade.general_comment` | Optional overall comment, nullable (schema H1) | C writes, hides until publish |
| `GradeItem.ai_band` / `GradeItem.ai_comment` | AI suggestion only, never the official `band` (BR-AUTH-08) | Not written in MVP: T-039 stores suggestions only in `ai_jobs.result` and T-040 reads them via API-38 (see `specs/006-attempt-engine/plan.md`, T-039 notes); never shown to Student |

State: submitted Reading → graded at finalization; submitted Writing → draft (Attempt pending) → published (Attempt graded). Published grades are immutable in MVP. `grade_annotations` and `ai_jobs` belong to optional AI scope; T-040 only consumes returned suggestions and creates no table.

Field naming above uses application entity names for task citation. SQL names and exact Prisma mapping remain controlled by ERD and H1; any H1 mismatch is a coordination issue, not grounds for duplicate migration.
