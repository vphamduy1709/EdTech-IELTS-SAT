import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout.tsx";
import { ProtectedRoute } from "./components/ProtectedRoute.tsx";
import { AuthProvider } from "./features/auth/AuthContext.tsx";
import { useAuth } from "./features/auth/useAuth.ts";
import { LoginPage } from "./features/auth/LoginPage.tsx";
import { RegisterPage } from "./features/auth/RegisterPage.tsx";
import { roleHome } from "./features/auth/roleHome.ts";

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
            path="/teacher/*"
            element={
              <ProtectedRoute roles={["teacher"]}>
                <AppLayout title="Giáo viên">
                  <p>Trang chủ giáo viên (sẽ hoàn thiện ở T-017).</p>
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/*"
            element={
              <ProtectedRoute roles={["student"]}>
                <AppLayout title="Học sinh">
                  <p>Trang chủ học sinh (sẽ hoàn thiện ở T-032).</p>
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
