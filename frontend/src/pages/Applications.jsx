import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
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
      >
        {user.role === "STUDENT" && (
          <Link to="/applications/new" className="btn primary">
            <Plus size={17} />새 지원금 신청
          </Link>
        )}
      </PageHead>
      {signatures && <SignatureProfile />}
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
    </>
  );
}
