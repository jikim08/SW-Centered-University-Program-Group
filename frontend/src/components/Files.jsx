import React, { useEffect, useState } from "react";
import {
  Download,
  FileText,
  Paperclip,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api, download, upload } from "../api";
import { useToast } from "./UI";
export function usePrivateImage(path) {
  const [image, setImage] = useState(null);
  useEffect(() => {
    setImage(null);
    if (!path) return;
    const controller = new AbortController();
    let url;
    api(path, { blob: true, signal: controller.signal })
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setImage({ path, src: url });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setImage({ path, error: error.message });
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  return image?.path === path ? image : {};
}
export function PrivateImage({ id, alt, className = "" }) {
  const { src, error } = usePrivateImage(id ? `/files/${id}` : null);
  return error ? (
    <span className="inline-error">{error}</span>
  ) : src ? (
    <img src={src} alt={alt} className={className} />
  ) : (
    <span className="muted">이미지 불러오는 중…</span>
  );
}
export function FileList({ files = [], onRemove }) {
  const toast = useToast();
  return (
    <div className="file-list">
      {files.map((f) => (
        <div className="file-item" key={f.id}>
          <FileText size={19} />
          <span>
            <strong>{f.name}</strong>
            <small>{(f.size / 1024).toFixed(1)} KB</small>
          </span>
          <button
            type="button"
            aria-label={`${f.name} 다운로드`}
            title="다운로드"
            onClick={() => download(f).catch((e) => toast(e.message, true))}
          >
            <Download size={17} />
          </button>
          {onRemove && (
            <button
              type="button"
              aria-label={`${f.name} 첨부 제거`}
              onClick={() => onRemove(f.id)}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
export function EvidenceUpload({ files, onChange, onBusy }) {
  const [busy, setBusy] = useState(false),
    toast = useToast();
  async function add(e) {
    const selected = Array.from(e.target.files);
    e.target.value = "";
    if (!selected.length) return;
    if (files.length + selected.length > 20) {
      toast("증빙자료는 최대 20개까지 첨부할 수 있습니다.", true);
      return;
    }
    setBusy(true);
    onBusy?.(true);
    const added = [];
    try {
      for (const file of selected) {
        if (file.size > 10485760)
          throw new Error("각 파일은 10MB 이하만 가능합니다.");
        added.push(await upload(file));
      }
    } catch (e) {
      toast(e.message, true);
    } finally {
      onChange([...files, ...added]);
      setBusy(false);
      onBusy?.(false);
    }
  }
  return (
    <>
      <label className={`upload-area ${busy ? "disabled" : ""}`}>
        <UploadCloud size={26} />
        <strong>
          {busy ? "파일 업로드 중…" : "클릭하여 증빙자료를 첨부하세요"}
        </strong>
        <span>영수증·관련 자료 · PDF, PNG, JPEG · 파일당 10MB 이하</span>
        <input
          aria-label="증빙자료 업로드"
          type="file"
          multiple
          accept="application/pdf,image/png,image/jpeg"
          onChange={add}
          disabled={busy}
        />
      </label>
      <FileList
        files={files}
        onRemove={(id) => onChange(files.filter((f) => f.id !== id))}
      />
      <p className="field-help">
        <Paperclip size={13} />
        서명 요청 또는 최종 제출 시 증빙자료가 1개 이상 필요합니다.
      </p>
    </>
  );
}
