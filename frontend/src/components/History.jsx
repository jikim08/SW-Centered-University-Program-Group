import React, { useState } from "react";
import { Clock3, ChevronDown, ChevronUp } from "lucide-react";
import { dateTime, money } from "../api";
import GrantReadout from "./GrantReadout";
const events = {
  CREATED: "신청서 작성",
  SAVED: "신청서 저장",
  SIGNATURE_REQUESTED: "교수 서명 요청",
  SIGNED: "교수 서명 완료",
  SIGNATURE_REJECTED: "교수 서명 거절",
  SUBMITTED: "학생 최종 제출",
  REJECTED: "담당자 반려",
  APPROVED: "담당자 승인",
  PAYMENT_SCHEDULED: "지급 예정 등록",
  PAID: "지급 완료",
};
export default function History({ entries }) {
  return (
    <details className="panel history-panel">
      <summary className="history-summary">
        <h2>
          <Clock3 size={18} aria-hidden="true" />
          처리 이력
          <span className="history-count">{entries.length}건</span>
          <ChevronDown
            className="history-chevron"
            size={17}
            aria-hidden="true"
          />
        </h2>
      </summary>
      <ol className="timeline">
        {entries.map((h) => {
          const content = JSON.parse(h.content || "{}");
          return (
            <li key={h.id}>
              <span
                className={`timeline-dot ${h.event === "REJECTED" || h.event === "SIGNATURE_REJECTED" ? "rejected" : ""}`}
              />
              <div>
                <strong>{events[h.event] || h.event}</strong>
                <span className="version-pill">v{h.version}</span>
                <p>
                  {h.actor_name} · {dateTime(h.created_at)}
                </p>
                {h.reason && (
                  <div className="history-reason">
                    사유: {h.reason}
                    {content.correction && (
                      <p>수정 요청: {content.correction}</p>
                    )}
                  </div>
                )}
                {content.date && (
                  <small>
                    {content.date} · {money(content.amount)}
                  </small>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
export function Revisions({ revisions }) {
  const [open, setOpen] = useState(null);
  if (!revisions.length) return null;
  return (
    <section className="panel">
      <h2>제출 당시 신청서</h2>
      {revisions.map((r) => {
        const rules = JSON.parse(r.rules);
        const snapshot = JSON.parse(r.content);
        return (
          <div className="revision" key={r.id}>
            <button
              type="button"
              className="revision-toggle"
              aria-expanded={open === r.id}
              onClick={() => setOpen(open === r.id ? null : r.id)}
            >
              <strong>v{r.version} 제출본</strong>
              <span>{dateTime(r.submitted_at)}</span>
              {open === r.id ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>
            {open === r.id && (
              <div className="revision-content">
                <div className="notice">
                  적용 한도 {money(rules.max_amount)} · 교수 서명{" "}
                  {rules.signature_required ? "필수" : "불필요"} · 사업 종료{" "}
                  {rules.end_date}
                </div>
                <GrantReadout app={snapshot} />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
