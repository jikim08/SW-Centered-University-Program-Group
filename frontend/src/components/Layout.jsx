import React from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Layers3,
  LayoutGrid,
  FilePlus2,
  Files,
  PenLine,
  Wallet,
  LogOut,
  ChevronRight,
  CircleHelp,
  ArrowUpRight,
} from "lucide-react";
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
          <span className="brand-icon">
            <Layers3 size={23} />
          </span>
          <span>
            SW지원<small>SW UNIVERSITY</small>
          </span>
        </NavLink>
        <div className="workspace-label">
          WORKSPACE <span>{roles[user.role]}</span>
        </div>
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
          <div className="help-card">
            <CircleHelp size={19} />
            <strong>신청 전 확인하세요</strong>
            <p>
              사업 참여 승인 후<br />
              지원금을 신청할 수 있어요.
            </p>
            <NavLink to="/programs">
              사업 둘러보기 <ArrowUpRight size={14} />
            </NavLink>
          </div>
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
            워크스페이스 <ChevronRight size={14} />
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
        <footer>
          SW중심대학 사업 지원 시스템{" "}
          <span>사업 참여부터 지원금 지급까지, 한곳에서.</span>
        </footer>
      </div>
    </div>
  );
}
