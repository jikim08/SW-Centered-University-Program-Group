import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Check,
  PenLine,
  Send,
  Pencil,
  Trash2,
  Wallet,
  CalendarDays,
} from "lucide-react";
import { api, post, money, today } from "../api";
import { useAuth } from "../auth";
import { Field, useToast } from "./UI";
export default function WorkflowActions({ app, refresh }) {
  const { user } = useAuth(),
    toast = useToast(),
    nav = useNavigate(),
    [dialog, setDialog] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const ended = app.end_date < today();
  const editable = [
    "DRAFT",
    "SIGNED",
    "SIGNATURE_REJECTED",
    "REJECTED",
  ].includes(app.status);
  const valid = app.signatures.some(
    (s) =>
      s.valid &&
      s.version === app.version &&
      s.professor_id === app.professor_id,
  );
  const open = (action) => {
    setError("");
    setDialog(action);
  };
  async function execute(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    let path = dialog,
      body = { version: app.version };
    if (dialog === "sign" || dialog === "refuse") {
      path = "signature";
      body = {
        ...body,
        accept: dialog === "sign",
        reason: fields.reason || "",
      };
    }
    if (dialog === "approve" || dialog === "reject") {
      path = "review";
      body = {
        ...body,
        accept: dialog === "approve",
        reason: fields.reason || "",
        correction: fields.correction || "",
      };
    }
    if (dialog === "schedule" || dialog === "pay")
      body = { ...body, date: fields.date, amount: Number(fields.amount) };
    try {
      if (dialog === "delete") {
        await api(`/applications/${app.id}?version=${app.version}`, {
          method: "DELETE",
        });
        toast("임시저장본을 삭제했습니다.");
        nav("/applications");
      } else {
        await post(`/applications/${app.id}/${path}`, body);
        toast("처리를 완료했습니다.");
        setDialog(null);
        refresh();
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const titles = {
    "request-signature": "교수 서명 요청",
    submit: "신청서 최종 제출",
    sign: "이 신청서에 서명",
    refuse: "서명 거절",
    approve: "신청 승인",
    reject: "신청 반려",
    schedule: "지급 예정 등록",
    pay: "지급 완료 처리",
    delete: "임시저장본 삭제",
  };
  const messages = {
    "request-signature": `${app.professor_name || "지정한 교수"}님에게 현재 내용을 서명 요청합니다.`,
    submit:
      "최종 제출 후에는 취소하거나 직접 수정할 수 없습니다. 내용을 확인해주세요.",
    sign: "현재 신청서의 내용과 증빙자료를 확인하고 등록된 서명 이미지로 서명합니다.",
    approve:
      "최종 제출된 신청서를 승인합니다. 승인 후 지급 일정을 등록할 수 있습니다.",
    delete:
      "제출 이력이 없는 임시저장본을 삭제합니다. 이 작업은 되돌릴 수 없습니다.",
    pay: "실제 지급한 일자와 금액을 기록합니다. 이 서비스에서는 송금되지 않습니다.",
  };
  return (
    <>
      <section className="panel workflow-actions">
        <h2>신청서 처리</h2>
        {user.role === "STUDENT" && (
          <>
            {ended && (
              <div className="notice">
                사업이 종료되어 신규 제출과 재제출이 마감되었습니다.
              </div>
            )}
            {editable && (
              <Link className="btn full" to={`/applications/${app.id}/edit`}>
                <Pencil size={16} />
                신청서 수정
              </Link>
            )}
            {app.status === "DRAFT" && !app.submitted_at && (
              <button
                className="btn full subtle"
                onClick={() => open("delete")}
              >
                <Trash2 size={16} />
                임시저장본 삭제
              </button>
            )}
            {["DRAFT", "SIGNATURE_REJECTED"].includes(app.status) &&
              app.signature_required === 1 && (
                <button
                  className="btn primary full"
                  disabled={ended}
                  onClick={() => open("request-signature")}
                >
                  <PenLine size={16} />
                  교수 서명 요청
                </button>
              )}
            {["DRAFT", "SIGNED"].includes(app.status) && (
              <>
                <button
                  className="btn primary full"
                  disabled={ended || (!!app.signature_required && !valid)}
                  onClick={() => open("submit")}
                >
                  <Send size={16} />
                  최종 제출
                </button>
                {!!app.signature_required && !valid && (
                  <p className="muted">
                    현재 버전의 교수 서명을 완료한 뒤 제출할 수 있습니다.
                  </p>
                )}
              </>
            )}
            {app.status === "REJECTED" && (
              <p className="muted">
                반려 사유에 맞게 수정·저장한 뒤{" "}
                {app.signature_required
                  ? "서명을 다시 요청해주세요."
                  : "재제출해주세요."}
              </p>
            )}
            {app.status === "SIGNATURE_REQUESTED" && (
              <p className="muted">
                교수가 내용을 확인하고 있습니다. 서명이 완료되면 최종 제출할 수
                있습니다.
              </p>
            )}
          </>
        )}
        {user.role === "PROFESSOR" && app.status === "SIGNATURE_REQUESTED" && (
          <>
            <button className="btn primary full" onClick={() => open("sign")}>
              <PenLine size={16} />이 신청서에 서명
            </button>
            <button className="btn danger full" onClick={() => open("refuse")}>
              서명 거절
            </button>
          </>
        )}
        {user.role === "MANAGER" && (
          <>
            {app.status === "SUBMITTED" && (
              <>
                <button
                  className="btn primary full"
                  onClick={() => open("approve")}
                >
                  <Check size={16} />
                  신청 승인
                </button>
                <button
                  className="btn danger full"
                  onClick={() => open("reject")}
                >
                  신청 반려
                </button>
              </>
            )}
            {app.status === "APPROVED" && (
              <button
                className="btn primary full"
                onClick={() => open("schedule")}
              >
                <CalendarDays size={16} />
                지급 예정 등록
              </button>
            )}
            {app.status === "PAYMENT_SCHEDULED" && (
              <button className="btn primary full" onClick={() => open("pay")}>
                <Wallet size={16} />
                지급 완료 처리
              </button>
            )}
          </>
        )}
        {![
          "DRAFT",
          "SIGNATURE_REQUESTED",
          "SIGNED",
          "SIGNATURE_REJECTED",
          "REJECTED",
          "SUBMITTED",
          "APPROVED",
          "PAYMENT_SCHEDULED",
        ].includes(app.status) && (
          <p className="muted">신청서 처리가 완료되었습니다.</p>
        )}
      </section>
      {dialog && (
        <div className="modal-backdrop">
          <form
            onSubmit={execute}
            className="modal stack"
            role="dialog"
            aria-modal="true"
            aria-label={titles[dialog]}
          >
            <h2>{titles[dialog]}</h2>
            {messages[dialog] && <p className="muted">{messages[dialog]}</p>}
            {["refuse", "reject"].includes(dialog) && (
              <Field
                label={dialog === "refuse" ? "서명 거절 사유" : "반려 사유"}
                required
              >
                <textarea
                  name="reason"
                  required
                  autoFocus
                  rows={3}
                  maxLength={2000}
                />
              </Field>
            )}
            {dialog === "reject" && (
              <Field label="수정 요청" required>
                <textarea
                  name="correction"
                  required
                  rows={3}
                  maxLength={2000}
                />
              </Field>
            )}
            {["schedule", "pay"].includes(dialog) && (
              <>
                <Field
                  label={dialog === "pay" ? "실제 지급일" : "지급 예정일"}
                  required
                >
                  <input
                    name="date"
                    type="date"
                    required
                    max={dialog === "pay" ? today() : undefined}
                    defaultValue={
                      dialog === "pay"
                        ? today()
                        : app.payment?.scheduled_date || today()
                    }
                  />
                </Field>
                <Field
                  label={
                    dialog === "pay"
                      ? "실제 지급 금액 (원)"
                      : "지급 예정 금액 (원)"
                  }
                  required
                  hint={`최대 ${money(dialog === "pay" ? app.payment?.scheduled_amount : app.amount)}`}
                >
                  <input
                    name="amount"
                    type="number"
                    required
                    min={1}
                    max={
                      dialog === "pay"
                        ? app.payment?.scheduled_amount
                        : app.amount
                    }
                    step={1}
                    defaultValue={
                      dialog === "pay"
                        ? app.payment?.scheduled_amount
                        : app.amount
                    }
                  />
                </Field>
              </>
            )}
            {error && (
              <div role="alert" className="inline-error">
                {error}
              </div>
            )}
            <div className="actions">
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setDialog(null)}
              >
                닫기
              </button>
              <button
                className={`btn ${["delete", "refuse", "reject"].includes(dialog) ? "danger" : "primary"}`}
                disabled={busy}
              >
                {busy ? "처리 중…" : "확인"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
