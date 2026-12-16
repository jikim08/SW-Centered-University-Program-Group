import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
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
      <main className="login-box" aria-labelledby="login-title">
        <header className="login-intro">
          <h1 id="login-title">
            SW중심대학사업단
            <br />
            지원금 신청 서류 관리
          </h1>
          <p>전북대학교</p>
        </header>
        <section
          className="login-form-area"
          aria-label={register ? "학생 회원가입" : "로그인"}
        >
          {register && <h2>학생 회원가입</h2>}
          {!register && (
            <div className="role-tabs" role="group" aria-label="로그인 권한">
              {[
                ["STUDENT", "학생"],
                ["PROFESSOR", "교수"],
                ["MANAGER", "사업 담당자"],
              ].map(([r, text]) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={role === r}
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
              {busy ? "처리 중…" : register ? "회원가입" : "로그인"}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="signup-toggle">
            <button
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "로그인" : "학생 회원가입"}
            </button>
          </div>
          <p className="login-note">
            교수·사업 담당자 계정은 관리자가 발급합니다.
          </p>
        </section>
      </main>
    </div>
  );
}
