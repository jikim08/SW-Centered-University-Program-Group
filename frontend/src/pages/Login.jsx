import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layers3, ArrowRight, Check, ShieldCheck } from "lucide-react";
import { post } from "../api";
import { useAuth } from "../auth";
import { Field } from "../components/UI";
export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [register, setRegister] = useState(false),
    [role, setRole] = useState("STUDENT"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    try {
      login(
        await post(
          register ? "/auth/register" : "/auth/login",
          register ? values : { ...values, role },
        ),
      );
      navigate("/programs", { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <div className="brand">
          <span className="brand-icon">
            <Layers3 />
          </span>
          <span>
            SW지원<small>SW UNIVERSITY</small>
          </span>
        </div>
        <div className="story-main">
          <div className="eyebrow">YOUR NEXT POSSIBILITY</div>
          <h1>
            아이디어에 집중하세요.
            <br />
            지원은 더 간편하게.
          </h1>
          <p>
            사업 참여부터 교수 서명, 지원금 지급까지.
            <br />
            나의 모든 지원 현황을 한곳에서 관리하세요.
          </p>
          <div className="story-steps">
            {[
              "사업 참여 신청",
              "온라인 신청과 서명",
              "심사와 지급 현황 확인",
            ].map((s, i) => (
              <div key={s}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {s}
                <Check size={16} />
              </div>
            ))}
          </div>
        </div>
        <small>SW중심대학 사업 참여 및 지원금 신청 관리 서비스</small>
      </section>
      <section className="login-form-area">
        <div className="login-box">
          <div className="eyebrow">WELCOME TO SW UNIVERSITY</div>
          <h2>{register ? "학생 회원가입" : "다시 만나 반갑습니다"}</h2>
          <p>
            {register
              ? "학생 계정으로 가입하고 지원 사업에 참여하세요."
              : "계정의 역할을 선택하고 로그인해주세요."}
          </p>
          {!register && (
            <div className="role-tabs">
              {[
                ["STUDENT", "학생"],
                ["PROFESSOR", "교수"],
                ["MANAGER", "사업 담당자"],
              ].map(([r, text]) => (
                <button
                  key={r}
                  onClick={() => {
                    setRole(r);
                    setError("");
                  }}
                  className={role === r ? "active" : ""}
                >
                  {text}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="stack">
            {register && (
              <>
                <Field label="이름" required>
                  <input
                    name="name"
                    required
                    maxLength={60}
                    autoComplete="name"
                  />
                </Field>
                <div className="form-grid">
                  <Field label="학번" required>
                    <input name="student_number" required maxLength={30} />
                  </Field>
                  <Field label="학과" required>
                    <input name="department" required maxLength={100} />
                  </Field>
                </div>
              </>
            )}
            <Field label="이메일" required>
              <input
                name="email"
                type="email"
                required
                maxLength={150}
                autoComplete="email"
                placeholder="name@university.ac.kr"
              />
            </Field>
            <Field
              label="비밀번호"
              required
              hint={
                register ? "8~64자, 영문·숫자 사용을 권장합니다." : undefined
              }
            >
              <input
                name="password"
                type="password"
                required
                minLength={register ? 8 : undefined}
                maxLength={64}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder="비밀번호를 입력하세요"
              />
            </Field>
            {error && (
              <div className="inline-error" role="alert">
                {error}
              </div>
            )}
            <button className="btn primary login-submit" disabled={busy}>
              {busy ? "처리 중…" : register ? "가입하고 시작하기" : "로그인"}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="signup-toggle">
            {register ? "이미 계정이 있으신가요?" : "아직 계정이 없으신가요?"}{" "}
            <button
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "로그인" : "학생 회원가입"}
            </button>
          </div>
          <div className="login-note">
            <ShieldCheck size={18} />
            <span>
              교수와 사업 담당자 계정은 관리자가 생성합니다.
              <br />
              데모 계정은 README의 시연 안내를 확인하세요.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
