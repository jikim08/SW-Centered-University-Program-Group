import React, { useState } from "react";
import { PenLine } from "lucide-react";
import { upload } from "../api";
import { PrivateImage } from "../components/Files";
import { Remote, useLoad, useToast } from "../components/UI";
export default function SignatureProfile() {
  const [revision, setRevision] = useState(0),
    state = useLoad("/signature-profile", revision),
    [busy, setBusy] = useState(false),
    toast = useToast();
  async function change(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      await upload(file, "SIGNATURE");
      setRevision((n) => n + 1);
      toast("서명 이미지를 등록했습니다.");
    } catch (e) {
      toast(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel signature-profile">
      <div className="signature-profile-copy">
        <PenLine size={22} />
        <div>
          <h3>내 서명 이미지</h3>
          <p>
            개별 신청서에서 직접 서명할 때 사용됩니다. 교체해도 과거 서명은
            보존됩니다.
          </p>
        </div>
      </div>
      <Remote state={state}>
        {(f) => (
          <div className="signature-preview">
            {f.id ? (
              <PrivateImage id={f.id} alt="등록된 교수 서명" />
            ) : (
              <span>아직 등록된 서명이 없습니다</span>
            )}
          </div>
        )}
      </Remote>
      <label className={`btn ${busy ? "disabled" : ""}`}>
        {busy ? "등록 중…" : "서명 이미지 등록 / 교체"}
        <input
          aria-label="서명 이미지 업로드"
          className="sr-only"
          type="file"
          accept="image/png,image/jpeg"
          disabled={busy}
          onChange={change}
        />
      </label>
    </section>
  );
}
