import { TeacherGradingPage } from "./features/grading/TeacherGradingPage.tsx";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout.tsx";
import { ProtectedRoute } from "./components/ProtectedRoute.tsx";
import { AuthProvider } from "./features/auth/AuthContext.tsx";
import { useAuth } from "./features/auth/useAuth.ts";
import { LoginPage } from "./features/auth/LoginPage.tsx";
import { RegisterPage } from "./features/auth/RegisterPage.tsx";
import { roleHome } from "./features/auth/roleHome.ts";
import { TeacherClassesPage } from "./features/classroom/TeacherClassesPage.tsx";
import { StudentClassesPage, StudentSchedulePage } from "./features/classroom/StudentClassesPage.tsx";
import { ExamListPage } from "./features/exam/ExamListPage.tsx";
import { ExamEditorPage } from "./features/exam/ExamEditorPage.tsx";
import { TeacherAssignmentsPage } from "./features/assignment/TeacherAssignmentsPage.tsx";
import { AssignmentSubmissionsPage } from "./features/assignment/AssignmentSubmissionsPage.tsx";
import { StudentAssignmentDetailPage, StudentAssignmentsPage } from "./features/assignment/StudentAssignmentsPage.tsx";
import { MockExamRoomPage } from "./features/exam-room/MockExamRoomPage.tsx";
import { LiveExamRoomPage } from "./features/exam-room/live/LiveExamRoomPage.tsx";
import { StudentHomePage } from "./features/dashboard/StudentHomePage.tsx";
import { StudentResultRoute } from "./features/grading/StudentResultPage.tsx";

function Landing() {
  const { user } = useAuth();
  if (user) return <Navigate to={roleHome(user.role)} replace />;
  return (
    <main style={{ maxWidth: 720, margin: "64px auto", padding: "0 24px" }}>
      <h1>IELTS Test Prep Platform</h1>
      <p>MVP: IELTS Reading &amp; Writing Task 2.</p>
      <p>
        <Link to="/login">Đăng nhập</Link> · <Link to="/register">Đăng ký</Link>
      </p>
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/teacher"
            element={
              <ProtectedRoute roles={["TEACHER"]}>
                <AppLayout title="Giáo viên">
                  <Outlet />
                </AppLayout>
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="classes" replace />} />
            <Route path="classes" element={<TeacherClassesPage />} />
            <Route path="classes/:classId" element={<TeacherClassesPage />} />
            <Route path="exams" element={<ExamListPage />} />
            <Route path="exams/:examId" element={<ExamEditorPage />} />
            <Route path="assignments" element={<TeacherAssignmentsPage />} />
            <Route path="assignments/:assignmentId/submissions" element={<AssignmentSubmissionsPage />} />
            <Route path="assignments/:assignmentId/submissions/:attemptId/grading" element={<TeacherGradingPage />} />
            <Route path="*" element={<Navigate to="/teacher/classes" replace />} />
          </Route>
          <Route
            path="/student"
            element={
              <ProtectedRoute roles={["STUDENT"]}>
                <AppLayout title="Học sinh">
                  <Outlet />
                </AppLayout>
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentHomePage />} />
            <Route path="classes" element={<StudentClassesPage />} />
            <Route path="classes/:classId" element={<StudentClassesPage />} />
            <Route path="schedule" element={<StudentSchedulePage />} />
            <Route path="assignments" element={<StudentAssignmentsPage />} />
            <Route path="assignments/:assignmentId" element={<StudentAssignmentDetailPage />} />
            <Route path="attempts/:attemptId/result" element={<StudentResultRoute />} />
            <Route path="*" element={<Navigate to="/student" replace />} />
          </Route>
          <Route
            element={
              <ProtectedRoute roles={["STUDENT"]}>
                <Outlet />
              </ProtectedRoute>
            }
          >
            <Route path="/student/exam-room/reading" element={<MockExamRoomPage skill="reading" />} />
            <Route path="/student/exam-room/writing" element={<MockExamRoomPage skill="writing" />} />
            <Route path="/student/assignments/:assignmentId/exam" element={<LiveExamRoomPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
