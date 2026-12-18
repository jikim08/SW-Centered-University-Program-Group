import React from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  FilePlus2,
  Files,
  PenLine,
  Wallet,
  LogOut,
  ChevronRight,
} from "lucide-react";
import brandIcon from "../assets/favicon.png";
import { useAuth } from "../auth";
const roles = { STUDENT: "학생", PROFESSOR: "교수", MANAGER: "사업 담당자" };
export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const menus = [
    { to: "/programs", text: "사업 목록", icon: LayoutGrid },
    ...(user.role === "STUDENT"
      ? [
          { to: "/applications/new", text: "지원금 신청", icon: FilePlus2 },
          { to: "/applications", text: "신청 목록", icon: Files },
        ]
      : user.role === "PROFESSOR"
        ? [{ to: "/signatures", text: "서명 요청 목록", icon: PenLine }]
        : [
            { to: "/applications", text: "지원금 신청 확인", icon: Files },
            { to: "/payments", text: "지원금 지급 관리", icon: Wallet },
          ]),
  ];
  const current =
    menus.find((m) => m.to === location.pathname) ||
    menus.find((m) => location.pathname.startsWith(m.to)) ||
    menus[0];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/programs" className="brand">
          <img className="brand-icon" src={brandIcon} alt="" width="64" height="64" />
          <span>SW사업 신청·관리</span>
        </NavLink>
        <div className="workspace-label">{roles[user.role]} 메뉴</div>
        <nav aria-label="주 메뉴">
          {menus.map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              end={m.to === "/applications" || m.to === "/programs"}
              className={({ isActive }) =>
                `nav-item ${isActive ? "selected" : ""}`
              }
            >
              <m.icon size={19} />
              <span>{m.text}</span>
              <ChevronRight size={14} />
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">{user.name.slice(0, 1)}</div>
            <div>
              <strong>{user.name}</strong>
              <small>
                {user.department} · {roles[user.role]}
              </small>
            </div>
            <button aria-label="로그아웃" title="로그아웃" onClick={logout}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div>
            SW중심대학 <ChevronRight size={14} />
            <strong>{current.text}</strong>
          </div>
          <span className="top-user">
            <span className="online-dot" /> {roles[user.role]} 계정{" "}
            <span className="mini-avatar">{user.name.slice(0, 1)}</span>
          </span>
        </header>
        <main className="content">
          <Outlet />
        </main>
        <footer>SW중심대학 사업 지원 시스템</footer>
      </div>
    </div>
  );
}
