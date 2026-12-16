import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus, FileCheck2, Clock3 } from "lucide-react";
import { useAuth } from "../auth";
import { money, TYPES } from "../api";
import {
  Badge,
  Empty,
  Filters,
  PageHead,
  Pagination,
  Remote,
  useFilters,
  useLoad,
} from "../components/UI";
import SignatureProfile from "./SignatureProfile";
export default function Applications({ signatures = false, payments = false }) {
  const { user } = useAuth(),
    filters = useFilters(),
    state = useLoad(`/applications?${filters.params}&payments=${payments}`);
  const states = payments
    ? ["APPROVED", "PAYMENT_SCHEDULED", "PAID"]
    : signatures
      ? ["SIGNATURE_REQUESTED", "SIGNED", "SIGNATURE_REJECTED"]
      : user.role === "MANAGER"
        ? ["SUBMITTED", "REJECTED", "APPROVED", "PAYMENT_SCHEDULED", "PAID"]
        : [
            "DRAFT",
            "SIGNATURE_REQUESTED",
            "SIGNED",
            "SIGNATURE_REJECTED",
            "SUBMITTED",
            "REJECTED",
            "APPROVED",
            "PAYMENT_SCHEDULED",
            "PAID",
          ];
  return (
    <>
      <PageHead
        title={
          payments
            ? "지원금 지급 관리"
            : signatures
              ? "서명 요청 목록"
              : user.role === "STUDENT"
                ? "신청 목록"
                : "지원금 신청 확인"
        }
        text={
          payments
            ? "승인된 신청의 지급 예정과 실제 지급 내역을 관리하세요."
            : signatures
              ? "배정된 신청서를 검토하고 서명 또는 거절해주세요."
              : user.role === "STUDENT"
                ? "신청서의 진행 상황과 지급 내역을 한눈에 확인하세요."
                : "담당 사업에 최종 제출된 신청서를 확인하고 심사하세요."
        }
      >
        {user.role === "STUDENT" && (
          <Link to="/applications/new" className="btn primary">
            <Plus size={17} />새 지원금 신청
          </Link>
        )}
      </PageHead>
      {signatures && <SignatureProfile />}
      <div className="notice soft">
        <FileCheck2 size={19} />
        <p>
          {payments
            ? "이 서비스는 지급 정보를 기록합니다. 실제 송금은 사업 담당자가 별도로 진행합니다."
            : signatures
              ? "서명 완료 후 학생이 최종 제출해야 담당자 심사가 시작됩니다."
              : user.role === "STUDENT"
                ? "교수 서명을 받은 뒤 최종 제출을 완료해주세요. 제출한 신청서는 취소할 수 없습니다."
                : "임시저장·서명 대기 상태의 신청서는 심사 목록에 포함되지 않습니다."}
        </p>
      </div>
      <section className="panel list-panel">
        <Filters {...filters} states={states} />
        <Remote state={state}>
          {(data) => (
            <>
              {data.items.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>신청서 / 사업</th>
                        <th>유형</th>
                        {user.role !== "STUDENT" && <th>신청자</th>}
                        <th>신청 금액</th>
                        <th>상태</th>
                        {payments ? (
                          <th>지급 예정 / 실제 지급</th>
                        ) : (
                          <th>최근 변경일</th>
                        )}
                        <th>
                          <span className="sr-only">상세</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((a) => (
                        <tr key={a.id}>
                          <td>
                            <Link
                              className="table-title"
                              to={`/applications/${a.id}`}
                            >
                              {a.title}
                            </Link>
                            <small>{a.program_title}</small>
                          </td>
                          <td>
                            <span className="type-tag">{TYPES[a.type]}</span>
                          </td>
                          {user.role !== "STUDENT" && <td>{a.student_name}</td>}
                          <td className="amount">{money(a.amount)}</td>
                          <td>
                            <Badge status={a.status} />
                          </td>
                          <td>
                            {payments ? (
                              <>
                                {a.scheduled_date || "일정 미등록"}
                                <small>
                                  {a.paid_date
                                    ? `${a.paid_date} · ${money(a.paid_amount)}`
                                    : a.scheduled_amount
                                      ? money(a.scheduled_amount)
                                      : "—"}
                                </small>
                              </>
                            ) : (
                              a.updated_at.slice(0, 10)
                            )}
                          </td>
                          <td>
                            <Link
                              to={`/applications/${a.id}`}
                              className="icon-btn"
                              aria-label={`${a.title} 상세 보기`}
                            >
                              <ArrowUpRight size={18} />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty
                  title={
                    signatures
                      ? "서명 요청이 없습니다"
                      : "조건에 맞는 신청서가 없습니다"
                  }
                  text="검색 조건을 바꾸거나 새로운 신청 내역을 기다려주세요."
                />
              )}
              <Pagination data={data} onPage={filters.setPage} />
            </>
          )}
        </Remote>
      </section>
      <div className="footnote">
        <Clock3 size={14} />
        신청서 상태는 처리 결과에 따라 갱신됩니다. 최신 결과는 목록을 다시 열어
        확인하세요.
      </div>
    </>
  );
}
