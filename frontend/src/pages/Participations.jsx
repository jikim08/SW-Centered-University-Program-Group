import React, { useState } from "react";
import { post } from "../api";
import {
  Badge,
  Empty,
  Field,
  Filters,
  Pagination,
  Remote,
  useFilters,
  useLoad,
  useToast,
} from "../components/UI";
export default function Participations({ programId }) {
  const filters = useFilters(),
    [revision, setRevision] = useState(0),
    [decision, setDecision] = useState(null),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    toast = useToast();
  const state = useLoad(
    `/participations?program_id=${programId}&${filters.params}`,
    revision,
  );
  async function decide(accept) {
    setBusy(true);
    try {
      await post(`/participations/${decision.id}/decision`, {
        status: accept ? "APPROVED" : "REJECTED",
        reason,
      });
      toast(accept ? "참여를 승인했습니다." : "참여 신청을 반려했습니다.");
      setDecision(null);
      setReason("");
      setRevision((n) => n + 1);
    } catch (e) {
      toast(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel participation-panel">
      <div className="section-title">
        <h2>참여 신청 관리</h2>
        <span>승인된 학생이 지원금을 신청할 수 있습니다</span>
      </div>
      <Filters {...filters} states={["PENDING", "APPROVED", "REJECTED"]} />
      <Remote state={state}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>신청 학생</th>
                      <th>학번 / 학과</th>
                      <th>신청일</th>
                      <th>상태</th>
                      <th>처리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.student_name}</strong>
                        </td>
                        <td>
                          {p.student_number}
                          <small>{p.department}</small>
                        </td>
                        <td>{p.created_at.slice(0, 10)}</td>
                        <td>
                          <Badge status={p.status} />
                        </td>
                        <td>
                          {p.status === "PENDING" ? (
                            <button
                              className="btn small"
                              onClick={() => {
                                setDecision(p);
                                setReason("");
                              }}
                            >
                              참여 심사
                            </button>
                          ) : (
                            <span className="muted">
                              {p.reason || "승인 완료"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="아직 참여 신청이 없습니다" />
            )}
            <Pagination data={data} onPage={filters.setPage} />
          </>
        )}
      </Remote>
      {decision && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="참여 심사"
          >
            <h2>{decision.student_name}님의 참여 신청</h2>
            <Field
              label="반려 사유"
              hint="반려할 경우 사유를 반드시 입력하세요."
            >
              <textarea
                autoFocus
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={2000}
              />
            </Field>
            <div className="actions">
              <button
                className="btn"
                onClick={() => setDecision(null)}
                disabled={busy}
              >
                닫기
              </button>
              <button
                className="btn danger"
                onClick={() => decide(false)}
                disabled={busy || !reason.trim()}
              >
                반려
              </button>
              <button
                className="btn primary"
                onClick={() => decide(true)}
                disabled={busy}
              >
                참여 승인
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
