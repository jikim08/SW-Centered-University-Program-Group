import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Plus,
  CalendarDays,
  GraduationCap,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../auth";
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
export default function Programs() {
  const { user } = useAuth(),
    filters = useFilters();
  const state = useLoad(`/programs?${filters.params}`);
  return (
    <>
      <PageHead title="사업 목록">
        {user.role === "MANAGER" && (
          <Link className="btn primary" to="/programs/new">
            <Plus size={17} />
            사업 등록
          </Link>
        )}
      </PageHead>
      <Filters {...filters} states={["OPEN", "CLOSED", "ENDED"]} />
      <Remote state={state}>
        {(data) => (
          <>
            {!data.items.length ? (
              <Empty
                title="조건에 맞는 사업이 없습니다"
                text="검색어 또는 상태 필터를 변경해보세요."
              />
            ) : (
              <div className="program-grid">
                {data.items.map((p) => (
                  <Link
                    to={`/programs/${p.id}`}
                    className="program-card"
                    key={p.id}
                  >
                    <div className="card-top">
                      <Badge status={p.status} />
                      <ArrowUpRight size={20} />
                    </div>
                    <h3>{p.title}</h3>
                    <div className="card-meta">
                      <span>
                        <CalendarDays size={15} />
                        모집 마감
                      </span>
                      <strong>{p.recruitment_end.replaceAll("-", ".")}</strong>
                    </div>
                    <div className="card-meta">
                      <span>
                        <GraduationCap size={15} />
                        교수 서명
                      </span>
                      <strong>
                        {p.signature_required ? "필요" : "불필요"}
                      </strong>
                    </div>
                    <div className="card-foot">
                      {user.role === "STUDENT" &&
                      p.participation_status !== "NONE" ? (
                        <Badge status={p.participation_status}>
                          {p.participation_status === "APPROVED"
                            ? "참여 승인"
                            : undefined}
                        </Badge>
                      ) : (
                        <span>사업 자세히 보기</span>
                      )}
                      <ArrowRight size={17} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <Pagination data={data} onPage={filters.setPage} />
          </>
        )}
      </Remote>
    </>
  );
}
