import { TeacherGradingPage } from "./features/grading/TeacherGradingPage.tsx";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout.tsx";
import { ProtectedRoute } from "./components/ProtectedRoute.tsx";
import { AuthProvider } from "./features/auth/AuthContext.tsx";
import { LoginPage } from "./features/auth/LoginPage.tsx";
import { RegisterPage } from "./features/auth/RegisterPage.tsx";
import { TeacherClassesPage } from "./features/classroom/TeacherClassesPage.tsx";
import { StudentClassesPage, StudentSchedulePage } from "./features/classroom/StudentClassesPage.tsx";
import { ExamListPage } from "./features/exam/ExamListPage.tsx";
import { ExamEditorPage } from "./features/exam/ExamEditorPage.tsx";
import { TeacherAssignmentsPage } from "./features/assignment/TeacherAssignmentsPage.tsx";
import { AssignmentSubmissionsPage } from "./features/assignment/AssignmentSubmissionsPage.tsx";
import { StudentAssignmentDetailPage, StudentAssignmentsPage } from "./features/assignment/StudentAssignmentsPage.tsx";
import { MockExamRoomPage } from "./features/exam-room/MockExamRoomPage.tsx";
import { LiveExamRoomPage } from "./features/exam-room/live/LiveExamRoomPage.tsx";
import { LandingPage } from "./features/landing/LandingPage.tsx";
import { StudentHomePage } from "./features/dashboard/StudentHomePage.tsx";
import { StudentResultRoute } from "./features/grading/StudentResultPage.tsx";

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />}>
            <Route index element={null} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>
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
