import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, TYPES, today } from "../api";
import { usePrivateImage } from "../components/Files";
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
      <PageHead title={id ? "사업 수정" : "새 사업 등록"} />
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
  const [thumbnail, setThumbnail] = useState(null);
  const [removeThumbnail, setRemoveThumbnail] = useState(false);
  const [preview, setPreview] = useState(null);
  const [thumbnailError, setThumbnailError] = useState("");
  const thumbnailInput = useRef(null);
  const savedThumbnail = usePrivateImage(
    id && initial?.has_thumbnail ? `/programs/${id}/thumbnail` : null,
  );
  const thumbnailSrc = thumbnail
    ? preview?.file === thumbnail && preview.url
    : removeThumbnail ? null : savedThumbnail.src;

  useEffect(() => {
    if (!thumbnail) return;
    const url = URL.createObjectURL(thumbnail);
    setPreview({ file: thumbnail, url });
    return () => URL.revokeObjectURL(url);
  }, [thumbnail]);

  function selectThumbnail(e) {
    const file = e.currentTarget.files[0];
    if (!file) return;
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      e.currentTarget.value = "";
      setThumbnail(null);
      setThumbnailError("썸네일은 1바이트 이상 5MB 이하만 가능합니다.");
      return;
    }
    if (file.type && !["image/png", "image/jpeg"].includes(file.type)) {
      e.currentTarget.value = "";
      setThumbnail(null);
      setThumbnailError("썸네일은 PNG 또는 JPEG 이미지만 등록할 수 있습니다.");
      return;
    }
    setThumbnail(file);
    setRemoveThumbnail(false);
    setThumbnailError("");
  }

  async function save(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const program = {
        ...values,
        signature_required: values.signature_required === "on",
        types,
      };
      let body = program;
      if (thumbnail || removeThumbnail) {
        body = new FormData();
        body.append(
          "program",
          new Blob([JSON.stringify(program)], { type: "application/json" }),
        );
        if (thumbnail) body.append("thumbnail", thumbnail);
        if (removeThumbnail) body.append("remove_thumbnail", "true");
      }
      const result = await api(id ? `/programs/${id}` : "/programs", {
        method: id ? "PUT" : "POST",
        body,
      });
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
      <div className="program-thumbnail-field">
        <Field label="썸네일 이미지" hint="PNG·JPEG · 최대 5MB">
          <input
            ref={thumbnailInput}
            type="file"
            accept="image/png,image/jpeg"
            disabled={busy}
            onChange={selectThumbnail}
          />
        </Field>
        {thumbnailError && (
          <p className="inline-error" role="alert">{thumbnailError}</p>
        )}
        {thumbnailSrc && (
          <img src={thumbnailSrc} alt="썸네일 미리보기" className="program-photo" />
        )}
        {thumbnail ? (
          <div className="program-thumbnail-actions">
            <button
              className="btn small"
              type="button"
              disabled={busy}
              onClick={() => {
                thumbnailInput.current.value = "";
                setThumbnail(null);
                setThumbnailError("");
              }}
            >
              첨부 취소
            </button>
          </div>
        ) : initial?.has_thumbnail && (
          <div className="program-thumbnail-actions">
            <button
              className="btn small"
              type="button"
              disabled={busy}
              onClick={() => setRemoveThumbnail((removed) => !removed)}
            >
              {removeThumbnail ? "삭제 취소" : "썸네일 삭제"}
            </button>
            {removeThumbnail && <span>저장하면 기본 이미지가 표시됩니다.</span>}
            {!removeThumbnail && savedThumbnail.error && (
              <span className="inline-error">{savedThumbnail.error}</span>
            )}
          </div>
        )}
      </div>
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
