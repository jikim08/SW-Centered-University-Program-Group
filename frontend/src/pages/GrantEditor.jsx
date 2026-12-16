import React, { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Save, ArrowRight, Info } from "lucide-react";
import { api, post, TYPES, money, today } from "../api";
import { useAuth } from "../auth";
import {
  Back,
  Field,
  PageHead,
  Remote,
  useLoad,
  useToast,
} from "../components/UI";
import { EvidenceUpload } from "../components/Files";
import TypeFields, { calculatedAmount } from "../forms/TypeFields";
export default function GrantEditor() {
  const { id } = useParams(),
    [params] = useSearchParams(),
    state = useLoad(id ? `/applications/${id}` : "/programs/eligible");
  return (
    <>
      <Back to={id ? `/applications/${id}` : "/applications"} />
      <PageHead
        eyebrow="지원금 신청"
        title={id ? "신청서 수정" : "새 지원금 신청"}
        text="내용을 작성해 임시저장한 뒤, 상세 화면에서 서명 요청과 최종 제출을 진행하세요."
      />
      <Remote state={state}>
        {(data) => (
          <Editor
            key={id || "new"}
            initial={id ? data : null}
            programs={
              id
                ? null
                : data
            }
            defaultProgram={params.get("program")}
          />
        )}
      </Remote>
    </>
  );
}
function Editor({ initial, programs, defaultProgram }) {
  const nav = useNavigate(),
    toast = useToast(),
    { user } = useAuth();
  const [program, setProgram] = useState(
      String(initial?.program_id || defaultProgram || ""),
    ),
    [type, setType] = useState(initial?.type || ""),
    [details, setDetails] = useState(initial?.details || {}),
    [files, setFiles] = useState(initial?.evidence || []),
    [amount, setAmount] = useState(initial?.amount || ""),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState("");
  const pState = useLoad(program ? `/programs/${program}` : "/auth/me"),
    professors = useLoad("/professors");
  const total = calculatedAmount(type, details, amount);
  const manual = ["MEETING", "EXPERT"].includes(type);
  async function save(e) {
    e.preventDefault();
    setError("");
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const body = {
      ...form,
      program_id: Number(program),
      type,
      details,
      amount: Number(total),
      professor_id: form.professor_id ? Number(form.professor_id) : null,
      evidence_ids: files.map((f) => f.id),
      version: initial?.version || 1,
    };
    setBusy(true);
    try {
      const result = initial
        ? await api(`/applications/${initial.id}`, { method: "PUT", body })
        : await post("/applications", body);
      toast(
        initial
          ? "수정 내용을 저장했습니다. 이전 서명은 무효화됩니다."
          : "신청서를 임시저장했습니다.",
      );
      nav(`/applications/${result.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="grant-editor">
      <div className="stack">
        <section className="panel stack">
          <div className="form-section-title">
            <span>01</span>
            <h2>사업과 신청자</h2>
          </div>
          <Field label="지원 사업" required>
            {initial ? (
              <input value={initial.program_title} disabled />
            ) : (
              <select
                value={program}
                required
                onChange={(e) => {
                  setProgram(e.target.value);
                  setType("");
                  setDetails({});
                  setAmount("");
                }}
              >
                <option value="">참여 승인된 사업을 선택하세요</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {!initial && !programs.length && (
            <div className="notice">
              신청 가능한 사업이 없습니다. 사업 목록에서 먼저 참여 신청 후
              승인을 받아주세요.
            </div>
          )}
          <Remote state={pState}>
            {(p) =>
              program ? (
                <>
                  <Field label="지원금 유형" required>
                    <select
                      required
                      value={type}
                      onChange={(e) => {
                        setType(e.target.value);
                        setDetails({});
                        setAmount("");
                      }}
                    >
                      <option value="">지원 유형 선택</option>
                      {p.types.map((t) => (
                        <option key={t.type} value={t.type}>
                          {TYPES[t.type]} · 최대 {money(t.max_amount)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {p.signature_required === 1 && (
                    <Field
                      label="담당 교수"
                      hint="서명 요청을 받을 교수를 지정하세요."
                    >
                      <select
                        name="professor_id"
                        defaultValue={initial?.professor_id || ""}
                      >
                        <option value="">교수 선택 (서명 요청 전 필수)</option>
                        {professors.data?.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} · {p.department}
                          </option>
                        ))}
                      </select>
                      {professors.error && (
                        <small role="alert">{professors.error}</small>
                      )}
                    </Field>
                  )}
                </>
              ) : null
            }
          </Remote>
          <div className="applicant-strip">
            <div>
              <span>신청자</span>
              <strong>{user.name}</strong>
            </div>
            <div>
              <span>학번</span>
              <strong>{user.student_number}</strong>
            </div>
            <div>
              <span>학과</span>
              <strong>{user.department}</strong>
            </div>
            <div>
              <span>이메일</span>
              <strong>{user.email}</strong>
            </div>
          </div>
        </section>
        <section className="panel stack">
          <div className="form-section-title">
            <span>02</span>
            <h2>공통 신청 정보</h2>
          </div>
          <Field label="신청 제목" required>
            <input
              name="title"
              required
              maxLength={200}
              defaultValue={initial?.title}
              placeholder="예: 산학협력 프로젝트 1차 기획 회의비"
            />
          </Field>
          <Field label="사용 목적과 내용">
            <textarea
              name="purpose"
              rows={4}
              maxLength={6000}
              defaultValue={initial?.purpose}
              placeholder="사업 활동과의 관련성, 비용 사용 목적을 구체적으로 작성하세요."
            />
          </Field>
          <div className="form-grid">
            <Field label="사용 시작일">
              <input
                type="date"
                name="used_from"
                defaultValue={initial?.used_from || today()}
              />
            </Field>
            <Field label="사용 종료일">
              <input
                type="date"
                name="used_to"
                defaultValue={initial?.used_to || today()}
              />
            </Field>
          </div>
          {manual && (
            <Field label="신청 금액 (원)">
              <input
                type="number"
                min={0}
                max={100000000}
                step={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
          )}
        </section>
        {type && (
          <section className="panel stack">
            <div className="form-section-title">
              <span>03</span>
              <h2>{TYPES[type]} 상세 정보</h2>
            </div>
            <TypeFields type={type} value={details} onChange={setDetails} />
          </section>
        )}
        <section className="panel stack">
          <div className="form-section-title">
            <span>04</span>
            <h2>증빙자료</h2>
          </div>
          <EvidenceUpload
            files={files}
            onChange={setFiles}
            onBusy={setUploading}
          />
        </section>
        {error && (
          <div className="inline-error" role="alert">
            {error}
          </div>
        )}
        <div className="actions mobile-save">
          <button type="button" className="btn" onClick={() => nav(-1)}>
            취소
          </button>
          <button
            className="btn primary"
            disabled={busy || uploading || !type || !program}
          >
            <Save size={17} />
            {busy ? "저장 중…" : "임시저장"}
          </button>
        </div>
      </div>
      <aside className="panel form-summary">
        <div className="eyebrow">APPLICATION SUMMARY</div>
        <h2>신청 내용 요약</h2>
        <div className="summary-row">
          <span>지원 유형</span>
          <strong>{TYPES[type] || "미선택"}</strong>
        </div>
        <div className="summary-row">
          <span>증빙자료</span>
          <strong>{files.length}개</strong>
        </div>
        <hr />
        <span className="muted">신청 금액</span>
        <div className="summary-amount">{money(total)}</div>
        {!manual && type && (
          <small className="muted">
            입력한 수량과 비용으로 자동 계산됩니다.
          </small>
        )}
        <div className="notice">
          <Info size={17} />
          <p>
            임시저장 후 신청서 상세 화면에서 서명 요청 또는 최종 제출을
            진행합니다.
          </p>
        </div>
        <button
          className="btn primary full"
          disabled={busy || uploading || !type || !program}
        >
          <Save size={16} />
          {busy ? "저장 중…" : "임시저장"}
          <ArrowRight size={16} />
        </button>
      </aside>
    </form>
  );
}
