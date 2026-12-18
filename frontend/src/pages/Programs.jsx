import React from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "../auth";
import { STATES } from "../api";
import campusPhoto from "../assets/jbnu-campus.jpg";
import collaborationPhoto from "../assets/program-collaboration.jpg";
import openSourcePhoto from "../assets/program-open-source.jpg";
import { usePrivateImage } from "../components/Files";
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

const demoProgramPhotos = new Map([
  ["SW 산학협력 프로젝트 지원", collaborationPhoto],
  ["오픈소스 역량 강화 프로그램", openSourcePhoto],
]);

const participationLabels = {
  APPROVED: "승인 완료",
  PENDING: "승인 대기",
};

function ProgramRow({ program, showParticipation }) {
  const { id, title, recruitment_end, signature_required, status } = program;
  const participation = program.participation_status || "NONE";
  const { src } = usePrivateImage(
    program.has_thumbnail ? `/programs/${id}/thumbnail` : null,
  );
  return (
    <li>
      <Link to={`/programs/${id}`} className="program-entry">
        <img
          className="program-photo"
          src={src || (demoProgramPhotos.get(title) ?? campusPhoto)}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div className="program-entry-main">
          <h2>{title}</h2>
          <dl className="program-facts">
            <div>
              <dt>모집 마감일</dt>
              <dd>
                <time dateTime={recruitment_end}>
                  {recruitment_end.replaceAll("-", ".")}
                </time>
              </dd>
            </div>
            <div>
              <dt>교수 서명</dt>
              <dd>{signature_required ? "필요" : "불필요"}</dd>
            </div>
          </dl>
        </div>
        <div className="program-entry-status">
          <Badge status={status} />
          {showParticipation && (
            <span className="program-participation">
              내 참여{" "}
              <strong className={`state-${participation}`}>
                {participationLabels[participation] ?? STATES[participation]}
              </strong>
            </span>
          )}
        </div>
      </Link>
    </li>
  );
}

export default function Programs() {
  const { user } = useAuth();
  const filters = useFilters(10);
  const state = useLoad(`/programs?${filters.params}`);

  function goToPage(page) {
    if (page === filters.page) return;
    filters.setPage(page);
    window.scrollTo(0, 0);
  }

  return (
    <div className="program-catalog">
      <PageHead title="사업 목록">
        {user.role === "MANAGER" && (
          <Link className="btn primary" to="/programs/new">
            <Plus size={17} />
            사업 등록
          </Link>
        )}
      </PageHead>
      <div className="program-controls">
        <Filters
          {...filters}
          states={["OPEN", "CLOSED", "ENDED"]}
          searchPlaceholder="사업명 검색"
        />
        {state.data && (
          <span className="program-count">총 {state.data.total}건</span>
        )}
      </div>
      <Remote state={state}>
        {(data) => (
          <>
            {!data.items.length ? (
              <Empty
                title="조건에 맞는 사업이 없습니다"
                text="검색어 또는 상태 필터를 변경해보세요."
              />
            ) : (
              <ul className="program-list" role="list" aria-label="사업 검색 결과">
                {data.items.map((program) => (
                  <ProgramRow
                    key={program.id}
                    program={program}
                    showParticipation={user.role === "STUDENT"}
                  />
                ))}
              </ul>
            )}
            {(data.page > 1 || data.total > data.size) && (
              <Pagination data={data} onPage={goToPage} showSummary={false} />
            )}
          </>
        )}
      </Remote>
    </div>
  );
}
