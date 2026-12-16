import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, PenLine, Wallet } from "lucide-react";
import { useAuth } from "../auth";
import { dateTime, money } from "../api";
import { Back, Badge, PageHead, Remote, useLoad } from "../components/UI";
import { PrivateImage } from "../components/Files";
import GrantReadout from "../components/GrantReadout";
import History, { Revisions } from "../components/History";
import WorkflowActions from "../components/WorkflowActions";
export default function GrantDetail() {
  const { id } = useParams(),
    { user } = useAuth(),
    [revision, setRevision] = useState(0),
    state = useLoad(`/applications/${id}`, revision);
  return (
    <>
      <Back to={user.role === "PROFESSOR" ? "/signatures" : "/applications"} />
      <Remote state={state}>
        {(app) => (
          <>
            <PageHead
              eyebrow={`지원금 신청서 · #${String(app.id).padStart(4, "0")}`}
              title={app.title}
              text={`${app.student_name} · ${app.program_title}`}
            >
              <span className="version-pill">v{app.version}</span>
              <Badge status={app.status} />
            </PageHead>
            <div className="application-progress">
              {[
                "신청서 작성",
                app.signature_required ? "교수 서명" : "서명 불필요",
                "학생 최종 제출",
                "담당자 심사",
                "지원금 지급",
              ].map((s, i) => {
                const step =
                  app.status === "PAID"
                    ? 5
                    : ["APPROVED", "PAYMENT_SCHEDULED"].includes(app.status)
                      ? 4
                      : ["SUBMITTED", "REJECTED"].includes(app.status)
                        ? 3
                        : app.status === "SIGNED"
                          ? 2
                          : 1;
                return (
                  <div key={s} className={i < step ? "complete" : ""}>
                    <span>
                      {i < step - 1 ? <CheckCircle2 size={17} /> : i + 1}
                    </span>
                    <strong>{s}</strong>
                  </div>
                );
              })}
            </div>
            {["REJECTED", "SIGNATURE_REJECTED"].includes(app.status) && (
              <div className="notice rejected-notice">
                <p>
                  <strong>
                    {app.status === "REJECTED"
                      ? "신청서가 반려되었습니다."
                      : "교수 서명이 거절되었습니다."}
                  </strong>
                  <br />
                  {app.history.find((h) => h.event === app.status)?.reason}
                  {app.status === "REJECTED" && (
                    <>
                      <br />
                      수정 요청:{" "}
                      {
                        JSON.parse(
                          app.history.find((h) => h.event === "REJECTED")
                            ?.content || "{}",
                        ).correction
                      }
                    </>
                  )}
                </p>
              </div>
            )}
            <div className="grant-detail-grid">
              <div className="stack">
                <GrantReadout app={app} />
                <section className="panel">
                  <h2>
                    <PenLine size={18} />
                    교수 서명 기록
                  </h2>
                  {app.signatures.length ? (
                    <div className="signature-records">
                      {app.signatures.map((s) => (
                        <div
                          className={`signature-record ${s.valid ? "" : "invalid"}`}
                          key={s.id}
                        >
                          <PrivateImage
                            id={s.file_id}
                            alt={`${s.professor_name} 교수 v${s.version} 서명`}
                          />
                          <div>
                            <strong>
                              {s.professor_name} 교수 · v{s.version}
                            </strong>
                            <p>{dateTime(s.signed_at)}</p>
                            <Badge status={s.valid ? "SIGNED" : "REJECTED"}>
                              {s.valid ? "유효한 서명" : "수정으로 무효화됨"}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">
                      {app.signature_required
                        ? "아직 교수 서명이 없습니다."
                        : "교수 서명이 필요 없는 사업입니다."}
                    </p>
                  )}
                </section>
                <Revisions revisions={app.revisions} />
                <History entries={app.history} />
              </div>
              <aside className="stack sticky-aside">
                <section className="panel amount-panel">
                  <div className="eyebrow">REQUESTED AMOUNT</div>
                  <span className="muted">신청 금액</span>
                  <div className="summary-amount">{money(app.amount)}</div>
                  <div className="summary-row">
                    <span>증빙자료</span>
                    <strong>{app.evidence.length}개</strong>
                  </div>
                  <div className="summary-row">
                    <span>최종 제출일</span>
                    <strong>
                      {app.submitted_at?.slice(0, 10) || "제출 전"}
                    </strong>
                  </div>
                </section>
                {app.payment && (
                  <section className="panel payment-panel">
                    <h2>
                      <Wallet size={18} />
                      지급 내역
                    </h2>
                    <dl className="readout-grid single">
                      <div>
                        <dt>지급 예정일</dt>
                        <dd>{app.payment.scheduled_date}</dd>
                      </div>
                      <div>
                        <dt>지급 예정 금액</dt>
                        <dd>{money(app.payment.scheduled_amount)}</dd>
                      </div>
                      {app.payment.paid_date && (
                        <>
                          <div>
                            <dt>실제 지급일</dt>
                            <dd>{app.payment.paid_date}</dd>
                          </div>
                          <div>
                            <dt>실제 지급 금액</dt>
                            <dd className="green-text">
                              {money(app.payment.paid_amount)}
                            </dd>
                          </div>
                        </>
                      )}
                    </dl>
                  </section>
                )}
                <WorkflowActions
                  app={app}
                  refresh={() => setRevision((n) => n + 1)}
                />
              </aside>
            </div>
          </>
        )}
      </Remote>
    </>
  );
}
