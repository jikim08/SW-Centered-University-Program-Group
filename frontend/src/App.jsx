import React from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { Empty, Loading, ToastProvider } from "./components/UI";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Programs from "./pages/Programs";
import ProgramDetail from "./pages/ProgramDetail";
import ProgramEditor from "./pages/ProgramEditor";
import Applications from "./pages/Applications";
import GrantEditor from "./pages/GrantEditor";
import GrantDetail from "./pages/GrantDetail";
function Guard({ roles }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? (
    <Outlet />
  ) : (
    <Navigate to="/programs" replace />
  );
}
function AppRoutes() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Login />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/programs" replace />} />
        <Route path="programs" element={<Programs />} />
        <Route element={<Guard roles={["MANAGER"]} />}>
          <Route path="programs/new" element={<ProgramEditor />} />
          <Route path="programs/:id/edit" element={<ProgramEditor />} />
          <Route
            path="payments"
            element={<Applications key="payments" payments />}
          />
        </Route>
        <Route path="programs/:id" element={<ProgramDetail />} />
        <Route element={<Guard roles={["STUDENT"]} />}>
          <Route path="applications/new" element={<GrantEditor />} />
          <Route path="applications/:id/edit" element={<GrantEditor />} />
        </Route>
        <Route element={<Guard roles={["PROFESSOR"]} />}>
          <Route
            path="signatures"
            element={<Applications key="signatures" signatures />}
          />
        </Route>
        <Route
          path="applications"
          element={<Applications key="applications" />}
        />
        <Route path="applications/:id" element={<GrantDetail />} />
        <Route
          path="*"
          element={
            <Empty
              title="페이지를 찾을 수 없습니다"
              text="왼쪽 메뉴에서 이동해주세요."
            />
          }
        />
      </Route>
    </Routes>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
