import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, post, TYPES, today } from "../api";
import {
  Back,
  Field,
  PageHead,
  Remote,
  useLoad,
  useToast,
} from "../components/UI";
export default function ProgramEditor() {
  const { id } = useParams(),
    state = useLoad(id ? `/programs/${id}` : "/auth/me");
  return (
    <>
      <Back to={id ? `/programs/${id}` : "/programs"} />
      <PageHead
        title={id ? "사업 수정" : "새 사업 등록"}
        text="모집 일정과 지원 유형별 기준을 설정해주세요."
      />
      <Remote state={state}>
        {(data) => <Editor initial={id ? data : null} id={id} />}
      </Remote>
    </>
  );
}
function Editor({ initial, id }) {
  const nav = useNavigate(),
    toast = useToast(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [types, setTypes] = useState(
    initial?.types || [{ type: "MEETING", max_amount: 300000 }],
  );
  async function save(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const body = {
        ...values,
        signature_required: values.signature_required === "on",
        types,
      };
      const result = id
        ? await api(`/programs/${id}`, { method: "PUT", body })
        : await post("/programs", body);
      toast("사업 정보를 저장했습니다.");
      nav(`/programs/${result.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="panel stack editor-width" onSubmit={save}>
      <h2>기본 정보</h2>
      <Field label="사업명" required>
        <input
          name="title"
          required
          defaultValue={initial?.title}
          maxLength={160}
        />
      </Field>
      <Field label="사업 설명" required>
        <textarea
          name="description"
          required
          rows={5}
          maxLength={6000}
          defaultValue={initial?.description}
        />
      </Field>
      <div className="form-grid">
        <Field label="모집 마감일" required>
          <input
            type="date"
            name="recruitment_end"
            required
            defaultValue={initial?.recruitment_end || today()}
          />
        </Field>
        <Field label="사업 종료일" required>
          <input
            type="date"
            name="end_date"
            required
            defaultValue={initial?.end_date || today()}
          />
        </Field>
      </div>
      <label className="checkbox-line">
        <input
          type="checkbox"
          name="signature_required"
          defaultChecked={initial ? !!initial.signature_required : true}
        />
        <span>최종 제출 전 교수 서명 필요</span>
      </label>
      <hr />
      <h2>지원 유형과 금액 기준</h2>
      <p className="muted">
        선택한 유형만 신청할 수 있습니다. 기준은 최종 제출 시 보존됩니다.
      </p>
      <div className="type-limit-grid">
        {Object.entries(TYPES).map(([type, label]) => {
          const t = types.find((t) => t.type === type);
          return (
            <div className={`type-limit ${t ? "checked" : ""}`} key={type}>
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={!!t}
                  onChange={(e) =>
                    setTypes(
                      e.target.checked
                        ? [...types, { type, max_amount: 300000 }]
                        : types.filter((t) => t.type !== type),
                    )
                  }
                />
                <strong>{label}</strong>
              </label>
              {t && (
                <Field label={`${label} 건당 한도 (원)`}>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000000}
                    value={t.max_amount}
                    onChange={(e) =>
                      setTypes(
                        types.map((t) =>
                          t.type === type
                            ? { ...t, max_amount: Number(e.target.value) }
                            : t,
                        ),
                      )
                    }
                  />
                </Field>
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <div className="inline-error" role="alert">
          {error}
        </div>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={() => nav(-1)}>
          취소
        </button>
        <button className="btn primary" disabled={busy || !types.length}>
          {busy ? "저장 중…" : "사업 저장"}
        </button>
      </div>
    </form>
  );
}
