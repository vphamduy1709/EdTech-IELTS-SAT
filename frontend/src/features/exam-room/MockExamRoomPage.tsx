import { useAuth } from "../auth/useAuth.ts";
import { ReadingExamRoom } from "./ReadingExamRoom.tsx";
import { WritingExamRoom } from "./WritingExamRoom.tsx";

export function MockExamRoomPage({ skill }: { skill: "reading" | "writing" }) {
  const { user } = useAuth();
  if (!user) return null;

  return skill === "reading"
    ? <ReadingExamRoom key={user.id} candidateName={user.fullName} />
    : <WritingExamRoom key={user.id} candidateName={user.fullName} />;
}
