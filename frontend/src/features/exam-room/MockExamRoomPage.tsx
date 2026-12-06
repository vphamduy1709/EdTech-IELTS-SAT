import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth.ts";
import { AutosaveDebugPanel } from "./AutosaveDebugPanel.tsx";
import { ReadingExamRoom } from "./ReadingExamRoom.tsx";
import { WritingExamRoom } from "./WritingExamRoom.tsx";
import { MockSyncTransport } from "./storage/mockSyncTransport.ts";
import { useAutosave } from "./storage/useAutosave.ts";

// Spike T-023: server giả sống trong bộ nhớ của tab. Sprint 2 (T-028) thay bằng transport gọi API-28/29/31.
const mockTransport = new MockSyncTransport();

export function MockExamRoomPage({ skill }: { skill: "reading" | "writing" }) {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const scope = useMemo(
    () => (user ? { orgId: user.organizationId, userId: user.id, attemptId: `mock-${skill}` } : null),
    [user, skill],
  );
  const autosave = useAutosave({ scope, transport: mockTransport });
  if (!user) return null;

  if (autosave.status === "loading") {
    return (
      <main className="exam-room exam-completion" aria-busy="true">
        <p role="status">Đang khôi phục bài làm…</p>
      </main>
    );
  }

  return (
    <>
      {skill === "reading"
        ? <ReadingExamRoom key={user.id} candidateName={user.fullName} autosave={autosave} />
        : <WritingExamRoom key={user.id} candidateName={user.fullName} autosave={autosave} />}
      {params.get("debug") === "autosave" && (
        <AutosaveDebugPanel autosave={autosave} transport={mockTransport} attemptId={`mock-${skill}`} />
      )}
    </>
  );
}
