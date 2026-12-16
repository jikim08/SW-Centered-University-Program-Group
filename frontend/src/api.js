export async function api(path, options = {}) {
  const token = sessionStorage.getItem("token");
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  if (options.body && !(options.body instanceof FormData))
    headers["Content-Type"] = "application/json";
  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    body:
      options.body instanceof FormData
        ? options.body
        : options.body
          ? JSON.stringify(options.body)
          : undefined,
  });
  if (!response.ok) {
    if (response.status === 401 && token)
      window.dispatchEvent(new Event("session-expired"));
    const data = await response.json().catch(() => ({}));
    throw new Error(
      data.message || `요청을 처리하지 못했습니다. (${response.status})`,
    );
  }
  return options.blob ? response.blob() : response.json();
}
export const post = (path, body = {}) => api(path, { method: "POST", body });
export async function upload(file, kind = "EVIDENCE") {
  const data = new FormData();
  data.append("file", file);
  data.append("kind", kind);
  return api("/files", { method: "POST", body: data });
}
export async function download(file) {
  const blob = await api(`/files/${file.id}`, { blob: true });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const money = (n) => `${Number(n || 0).toLocaleString("ko-KR")}원`;
export const dateTime = (s) =>
  s ? new Date(s).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) : "—";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(
    new Date(),
  );
export const TYPES = {
  MEETING: "회의비",
  EXPERT: "전문가활용비",
  MATERIAL: "재료비",
  SOFTWARE: "SW비",
  TRAVEL: "출장비",
  OTHER: "기타",
};
export const STATES = {
  OPEN: "모집 중",
  CLOSED: "모집 마감",
  ENDED: "사업 종료",
  NONE: "미신청",
  PENDING: "참여 승인 대기",
  DRAFT: "임시저장",
  SIGNATURE_REQUESTED: "서명 대기",
  SIGNATURE_REJECTED: "서명 거절",
  SIGNED: "서명 완료",
  SUBMITTED: "심사 대기",
  REJECTED: "반려",
  APPROVED: "승인",
  PAYMENT_SCHEDULED: "지급 예정",
  PAID: "지급 완료",
};
