import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Plus,
  CalendarDays,
  GraduationCap,
  CheckCircle2,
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
      <PageHead
        title="사업 목록"
        text={
          user.role === "MANAGER"
            ? "담당 사업의 모집과 참여 신청을 관리하세요."
            : "나의 가능성을 넓혀줄 지원 사업을 찾아보세요."
        }
      >
        {user.role === "MANAGER" && (
          <Link className="btn primary" to="/programs/new">
            <Plus size={17} />
            사업 등록
          </Link>
        )}
      </PageHead>
      <section className="welcome-banner">
        <div>
          <div className="eyebrow">FROM IDEA TO IMPACT</div>
          <h2>
            여러분의 도전을
            <br />
            SW중심대학이 함께합니다.
          </h2>
          <p>프로젝트에 필요한 지원, 간편하게 신청하고 확인하세요.</p>
          <div className="banner-pills">
            <span>
              <CheckCircle2 size={14} />
              온라인 신청
            </span>
            <span>
              <CheckCircle2 size={14} />
              투명한 처리 현황
            </span>
          </div>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-card art-back" />
          <div className="art-card">
            <GraduationCap size={40} />
            <strong>
              BUILD YOUR
              <br />
              NEXT CHAPTER.
            </strong>
            <span>
              SW UNIVERSITY <ArrowUpRight size={18} />
            </span>
          </div>
          <span className="art-star">✳</span>
        </div>
      </section>
      <div className="section-title">
        <h2>{user.role === "MANAGER" ? "나의 담당 사업" : "전체 지원 사업"}</h2>
        <span>모집 상태와 참여 현황을 확인하세요</span>
      </div>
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
                    <div className="program-category">
                      SW중심대학 · {p.manager_name}
                    </div>
                    <h3>{p.title}</h3>
                    <p>{p.description}</p>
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
