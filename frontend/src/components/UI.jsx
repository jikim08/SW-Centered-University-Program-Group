import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  LoaderCircle,
  Search,
  X,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { api, STATES } from "../api";
export function useLoad(path, revision = 0) {
  const [state, setState] = useState({
    requestKey: null,
    loading: true,
    data: null,
    error: "",
  });
  const [retry, setRetry] = useState(0);
  const requestKey = JSON.stringify([path, revision, retry]);
  useEffect(() => {
    let active = true;
    setState({ requestKey, loading: Boolean(path), data: null, error: "" });
    if (!path) return;
    api(path)
      .then(
        (data) =>
          active && setState({ requestKey, loading: false, data, error: "" }),
      )
      .catch(
        (e) =>
          active &&
          setState({
            requestKey,
            loading: false,
            data: null,
            error: e.message,
          }),
      );
    return () => {
      active = false;
    };
  }, [path, requestKey]);

  // Effects run after rendering, so old data must be hidden during that render too.
  const current =
    state.requestKey === requestKey
      ? state
      : { loading: Boolean(path), data: null, error: "" };
  return {
    loading: current.loading,
    data: current.data,
    error: current.error,
    retry: () => setRetry((n) => n + 1),
  };
}
const ToastContext = createContext();
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <ToastContext.Provider
      value={(text, error = false) => setToast({ text, error })}
    >
      {children}
      {toast && (
        <div
          className={`toast ${toast.error ? "bad" : ""}`}
          role={toast.error ? "alert" : "status"}
        >
          {toast.error ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />}
          <span>{toast.text}</span>
          <button aria-label="알림 닫기" onClick={() => setToast(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
export function Loading() {
  return (
    <div className="state" role="status">
      <LoaderCircle className="spin" size={28} />
      <p>불러오고 있습니다</p>
    </div>
  );
}
export function ErrorState({ message, retry }) {
  return (
    <div className="state error" role="alert">
      <AlertCircle size={30} />
      <h3>정보를 불러오지 못했습니다</h3>
      <p>{message}</p>
      {retry && (
        <button type="button" className="btn" onClick={retry}>
          다시 시도
        </button>
      )}
    </div>
  );
}
export function Empty({
  title = "아직 내역이 없습니다",
  text = "새로운 내역이 생기면 이곳에서 확인할 수 있습니다.",
  children,
}) {
  return (
    <div className="state">
      <Inbox size={34} />
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
export function Remote({ state, children }) {
  if (state.loading) return <Loading />;
  if (state.error)
    return <ErrorState message={state.error} retry={state.retry} />;
  return children(state.data);
}
export function Badge({ status, children }) {
  return (
    <span className={`badge state-${status}`}>
      {children || STATES[status] || status}
    </span>
  );
}
export function PageHead({ title, children }) {
  return (
    <div className="page-head">
      <h1>{title}</h1>
      {children && <div className="head-actions">{children}</div>}
    </div>
  );
}
export function Back({ to, children = "목록으로" }) {
  return (
    <Link className="back" to={to}>
      <ArrowLeft size={16} />
      {children}
    </Link>
  );
}
export function Field({ label, hint, required, children, className = "" }) {
  const id = React.useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>
        {label}
        {required && (
          <b className="required" aria-hidden="true">
            {" "}
            *
          </b>
        )}
      </label>
      {React.Children.map(children, (child) =>
        React.isValidElement(child) &&
        ["input", "select", "textarea"].includes(child.type)
          ? React.cloneElement(child, {
              id,
              "aria-describedby": hint ? `${id}-hint` : undefined,
            })
          : child,
      )}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}
export function Pagination({ data, onPage, showSummary = true }) {
  const pages = Math.max(1, Math.ceil(data.total / data.size));
  const first = Math.max(1, Math.min(data.page - 2, pages - 4));
  return (
    <div className="pagination">
      {showSummary && (
        <span>
          총 {data.total}건 · {data.page} / {pages} 페이지
        </span>
      )}
      <div>
        <button
          aria-label="이전 페이지"
          disabled={data.page <= 1}
          onClick={() => onPage(data.page - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        {Array.from({ length: Math.min(5, pages) }, (_, i) => first + i).map(
          (n) => (
            <button
              key={n}
              className={n === data.page ? "active" : ""}
              aria-current={n === data.page ? "page" : undefined}
              onClick={() => onPage(n)}
            >
              {n}
            </button>
          ),
        )}
        <button
          aria-label="다음 페이지"
          disabled={data.page >= pages}
          onClick={() => onPage(data.page + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
export function Filters({
  q,
  setQ,
  status,
  setStatus,
  states,
  onSearch,
  searchPlaceholder = "제목 또는 이름으로 검색",
}) {
  return (
    <form
      className="filters"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
    >
      <div className="search-input">
        <Search size={18} />
        <input
          aria-label="검색어"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchPlaceholder}
        />
      </div>
      <select
        aria-label="상태 필터"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
      >
        <option value="">전체 상태</option>
        {states.map((s) => (
          <option key={s} value={s}>
            {STATES[s]}
          </option>
        ))}
      </select>
      <button className="btn" type="submit">
        검색
      </button>
    </form>
  );
}
export function useFilters(size = 8) {
  const [q, setQ] = useState(""),
    [query, setQuery] = useState(""),
    [status, rawStatus] = useState(""),
    [page, setPage] = useState(1);
  const setStatus = (s) => {
    rawStatus(s);
    setPage(1);
  };
  const onSearch = () => {
    setQuery(q.trim());
    setPage(1);
  };
  return {
    q,
    setQ,
    status,
    setStatus,
    page,
    setPage,
    onSearch,
    params: new URLSearchParams({ q: query, status, page, size }).toString(),
  };
}
