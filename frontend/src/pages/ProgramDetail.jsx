import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Pencil, CalendarDays } from "lucide-react";
import { useAuth } from "../auth";
import { post, money, TYPES } from "../api";
import {
  Back,
  Badge,
  PageHead,
  Remote,
  useLoad,
  useToast,
} from "../components/UI";
import Participations from "./Participations";
export default function ProgramDetail() {
  const { id } = useParams(),
    { user } = useAuth(),
    toast = useToast();
  const [revision, setRevision] = useState(0),
    [busy, setBusy] = useState(false);
  const state = useLoad(`/programs/${id}`, revision);
  async function enroll() {
    setBusy(true);
    try {
      await post(`/programs/${id}/participations`);
      toast("참여 신청을 보냈습니다. 담당자의 승인을 기다려주세요.");
      setRevision((n) => n + 1);
    } catch (e) {
      toast(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Back to="/programs" />
      <Remote state={state}>
        {(p) => (
          <>
            <PageHead
              eyebrow="지원 사업 안내"
              title={p.title}
              text={`사업 담당자 · ${p.manager_name}`}
            >
              <Badge status={p.status} />
              {user.role === "MANAGER" && (
                <Link to={`/programs/${id}/edit`} className="btn">
                  <Pencil size={16} />
                  사업 수정
                </Link>
              )}
            </PageHead>
            <div className="detail-grid">
              <section className="panel">
                <h2>사업 소개</h2>
                <p className="prose">{p.description}</p>
                <div className="info-grid">
                  <div>
                    <span>모집 마감일</span>
                    <strong>{p.recruitment_end}</strong>
                  </div>
                  <div>
                    <span>사업 종료일</span>
                    <strong>{p.end_date}</strong>
                  </div>
                  <div>
                    <span>교수 서명</span>
                    <strong>
                      {p.signature_required
                        ? "필수 · 담당 교수 지정"
                        : "불필요 · 학생 직접 제출"}
                    </strong>
                  </div>
                </div>
                <h2 className="spaced-heading">지원 유형 및 기준</h2>
                <div className="limit-list">
                  {p.types.map((t) => (
                    <div key={t.type}>
                      <span>{TYPES[t.type]}</span>
                      <strong>건당 최대 {money(t.max_amount)}</strong>
                    </div>
                  ))}
                </div>
                <div className="notice">
                  <CalendarDays size={18} />
                  <p>
                    모집 마감 후에는 새로 참여할 수 없습니다. 사업 종료일까지
                    지원금 제출을 완료해주세요. 종료 전에 제출된 건의
                    심사·지급은 계속 진행됩니다.
                  </p>
                </div>
              </section>
              <aside className="panel apply-panel">
                <div className="eyebrow">YOUR APPLICATION</div>
                <h2>사업 참여와 지원금 신청</h2>
                <ol className="simple-steps">
                  <li>사업 참여 신청</li>
                  <li>담당자 참여 승인</li>
                  <li>
                    {p.signature_required
                      ? "신청서 작성 및 교수 서명"
                      : "지원금 신청서 작성"}
                  </li>
                  <li>최종 제출 및 심사</li>
                </ol>
                {user.role === "STUDENT" ? (
                  <>
                    <div className="participation-status">
                      <span>내 참여 상태</span>
                      <Badge status={p.participation_status}>
                        {p.participation_status === "APPROVED"
                          ? "참여 승인"
                          : undefined}
                      </Badge>
                    </div>
                    {p.participation_status === "APPROVED" ? (
                      <Link
                        to={`/applications/new?program=${id}`}
                        className={`btn primary full ${p.status === "ENDED" ? "disabled" : ""}`}
                      >
                        <CheckCircle2 size={16} />
                        지원금 신청하기
                        <ArrowRight size={16} />
                      </Link>
                    ) : p.participation_status === "NONE" ? (
                      <button
                        className="btn primary full"
                        onClick={enroll}
                        disabled={busy || p.status !== "OPEN"}
                      >
                        {busy
                          ? "처리 중…"
                          : p.status === "OPEN"
                            ? "사업 참여 신청"
                            : "모집이 마감되었습니다"}
                      </button>
                    ) : (
                      <p className="muted">
                        {p.participation_status === "PENDING"
                          ? "참여 승인이 완료되면 지원금을 신청할 수 있습니다."
                          : "참여 신청이 반려되었습니다. 사업 담당자에게 문의해주세요."}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="muted">
                    학생은 참여 승인 이후 지원금을 신청할 수 있습니다.
                  </p>
                )}
              </aside>
            </div>
            {user.role === "MANAGER" && <Participations programId={id} />}
          </>
        )}
      </Remote>
    </>
  );
}
