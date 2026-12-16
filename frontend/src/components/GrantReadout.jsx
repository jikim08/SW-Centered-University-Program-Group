import React from "react";
import { money, TYPES } from "../api";
import { FileList } from "./Files";
const labels = {
  meeting_name: "회의명",
  place: "회의 장소",
  attendee_count: "참석 인원",
  participants: "참석자 명단",
  minutes: "회의 내용",
  expert_name: "전문가 이름",
  affiliation: "소속",
  work: "활용 내용",
  datetime: "활용 일시",
  hours: "활용 시간",
  software_name: "소프트웨어명",
  usage: "사용 내용",
  quantity: "수량",
  unit_price: "단가",
  destination: "출장지",
  travel_purpose: "출장 목적",
  transport: "교통비",
  lodging: "숙박비",
  meals: "식비",
  other: "기타 비용",
  other_reason: "기타 비용 사유",
};
const monetary = new Set([
  "unit_price",
  "transport",
  "lodging",
  "meals",
  "other",
]);
export function DetailFields({ details = {} }) {
  const d = typeof details === "string" ? JSON.parse(details) : details;
  return (
    <>
      <dl className="readout-grid">
        {Object.entries(d)
          .filter(([k]) => k !== "items")
          .map(([k, v]) => (
            <div
              key={k}
              className={
                [
                  "minutes",
                  "work",
                  "usage",
                  "participants",
                  "travel_purpose",
                  "other_reason",
                ].includes(k)
                  ? "wide"
                  : ""
              }
            >
              <dt>{labels[k] || k}</dt>
              <dd>
                {monetary.has(k) ? money(v) : String(v || "—")}
                {k === "hours" && "시간"}
                {k === "attendee_count" && "명"}
              </dd>
            </div>
          ))}
      </dl>
      {Array.isArray(d.items) && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>품목 / 비용 항목</th>
                <th>수량</th>
                <th>단가</th>
                <th>합계</th>
              </tr>
            </thead>
            <tbody>
              {d.items.map((i, idx) => (
                <tr key={idx}>
                  <td>{i.name}</td>
                  <td>{i.quantity}</td>
                  <td>{money(i.unit_price)}</td>
                  <td>{money(i.quantity * i.unit_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
export default function GrantReadout({ app }) {
  return (
    <>
      <section className="panel">
        <h2>신청 정보</h2>
        <dl className="readout-grid">
          <div>
            <dt>지원 사업</dt>
            <dd>{app.program_title}</dd>
          </div>
          <div>
            <dt>지원 유형</dt>
            <dd>{TYPES[app.type]}</dd>
          </div>
          <div>
            <dt>신청자</dt>
            <dd>
              {app.student_name} · {app.student_number}
            </dd>
          </div>
          <div>
            <dt>학과 / 이메일</dt>
            <dd>
              {app.department}
              <br />
              {app.student_email}
            </dd>
          </div>
          <div>
            <dt>사용 기간</dt>
            <dd>
              {app.used_from || "미입력"} ~ {app.used_to || "미입력"}
            </dd>
          </div>
          <div>
            <dt>담당 교수</dt>
            <dd>{app.professor_name || "미지정"}</dd>
          </div>
          <div className="wide">
            <dt>사용 목적과 내용</dt>
            <dd>{app.purpose || "미입력"}</dd>
          </div>
        </dl>
      </section>
      <section className="panel">
        <h2>{TYPES[app.type]} 상세 정보</h2>
        <DetailFields details={app.details} />
      </section>
      <section className="panel">
        <h2>
          증빙자료 <span className="count">{app.evidence?.length || 0}</span>
        </h2>
        {app.evidence?.length ? (
          <FileList files={app.evidence} />
        ) : (
          <p className="muted">첨부한 증빙자료가 없습니다.</p>
        )}
      </section>
    </>
  );
}
