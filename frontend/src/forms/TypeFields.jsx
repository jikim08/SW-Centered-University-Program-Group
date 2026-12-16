import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field } from "../components/UI";
import { money } from "../api";
export function calculatedAmount(type, d, amount) {
  if (type === "MATERIAL" || type === "OTHER")
    return (d.items || []).reduce(
      (s, i) => s + Number(i.quantity || 0) * Number(i.unit_price || 0),
      0,
    );
  if (type === "SOFTWARE")
    return Number(d.quantity || 0) * Number(d.unit_price || 0);
  if (type === "TRAVEL")
    return ["transport", "lodging", "meals", "other"].reduce(
      (s, k) => s + Number(d[k] || 0),
      0,
    );
  return Number(amount || 0);
}
export default function TypeFields({ type, value: d, onChange }) {
  const set = (key, value) => onChange({ ...d, [key]: value });
  const input = (key, label, kind = "text", hint) => (
    <Field key={key} label={label} hint={hint}>
      {kind === "textarea" ? (
        <textarea
          rows={3}
          value={d[key] || ""}
          onChange={(e) => set(key, e.target.value)}
          maxLength={4000}
        />
      ) : (
        <input
          type={kind}
          min={kind === "number" ? 0 : undefined}
          step={key === "hours" ? 0.5 : 1}
          max={kind === "number" ? 100000000 : undefined}
          value={d[key] ?? ""}
          onChange={(e) => set(key, e.target.value)}
          maxLength={500}
        />
      )}
    </Field>
  );
  return (
    <div className="stack">
      {type === "MEETING" && (
        <>
          <div className="form-grid">
            {input("meeting_name", "회의명")}
            {input("place", "회의 장소")}
          </div>
          <div className="form-grid">
            {input("attendee_count", "참석 인원", "number")}
            {input(
              "participants",
              "참석자 명단",
              "textarea",
              "이름을 쉼표 또는 줄바꿈으로 구분하세요.",
            )}
          </div>
          {input("minutes", "회의 내용", "textarea")}
        </>
      )}
      {type === "EXPERT" && (
        <>
          <div className="form-grid">
            {input("expert_name", "전문가 이름")}
            {input("affiliation", "소속")}
          </div>
          {input("work", "전문가 활용 내용", "textarea")}
          <div className="form-grid">
            {input("datetime", "활용 일시", "datetime-local")}
            {input("hours", "활용 시간 (시간)", "number")}
          </div>
        </>
      )}
      {(type === "MATERIAL" || type === "OTHER") && (
        <>
          {type === "OTHER" && input("usage", "사용 내용", "textarea")}
          <div className="item-table" role="region" aria-label="품목 입력 목록">
            <div className="item-labels">
              <span>품목 / 비용 항목명</span>
              <span>수량</span>
              <span>단가 (원)</span>
              <span>합계</span>
              <span />
            </div>
            {(d.items || []).map((item, idx) => (
              <div className="item-row" key={idx}>
                <input
                  aria-label={`품목 ${idx + 1} 이름`}
                  value={item.name}
                  maxLength={200}
                  onChange={(e) =>
                    set(
                      "items",
                      d.items.map((it, i) =>
                        i === idx ? { ...it, name: e.target.value } : it,
                      ),
                    )
                  }
                />
                {["quantity", "unit_price"].map((key) => (
                  <input
                    key={key}
                    aria-label={`품목 ${idx + 1} ${key === "quantity" ? "수량" : "단가"}`}
                    type="number"
                    min={0}
                    max={key === "quantity" ? 1000000 : 100000000}
                    value={item[key]}
                    onChange={(e) =>
                      set(
                        "items",
                        d.items.map((it, i) =>
                          i === idx ? { ...it, [key]: e.target.value } : it,
                        ),
                      )
                    }
                  />
                ))}
                <strong>
                  {money(
                    Number(item.quantity || 0) * Number(item.unit_price || 0),
                  )}
                </strong>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={`품목 ${idx + 1} 삭제`}
                  onClick={() =>
                    set(
                      "items",
                      d.items.filter((_, i) => i !== idx),
                    )
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn fit"
            onClick={() =>
              set("items", [
                ...(d.items || []),
                { name: "", quantity: 1, unit_price: 0 },
              ])
            }
            disabled={(d.items || []).length >= 100}
          >
            <Plus size={16} />
            품목 추가
          </button>
        </>
      )}
      {type === "SOFTWARE" && (
        <>
          {input("software_name", "소프트웨어명")}
          {input("usage", "사용 목적", "textarea")}
          <div className="form-grid">
            {input("quantity", "수량", "number")}
            {input("unit_price", "단가 (원)", "number")}
          </div>
          <p className="muted">이용 기간은 위의 사용 기간에 입력해주세요.</p>
        </>
      )}
      {type === "TRAVEL" && (
        <>
          {input("travel_purpose", "출장 목적", "textarea")}
          {input("destination", "출장지")}
          <div className="form-grid">
            {input("transport", "교통비 (원)", "number")}
            {input("lodging", "숙박비 (원)", "number")}
            {input("meals", "식비 (원)", "number")}
            {input("other", "기타 비용 (원)", "number")}
          </div>
          {input("other_reason", "기타 비용 사유", "textarea")}
          <p className="muted">출장 기간은 위의 사용 기간에 입력해주세요.</p>
        </>
      )}
    </div>
  );
}
