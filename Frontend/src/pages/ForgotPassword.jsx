import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api/api";

export default function ForgotPassword() {
  const navigate = useNavigate();

  // step: "email" | "verify" | "reset" | "done"
  const [step,    setStep]    = useState("email");
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  // Step 1 state
  const [email, setEmail] = useState("");

  // Step 2 state (received from API)
  const [userId,    setUserId]    = useState("");
  const [question1, setQuestion1] = useState("");
  const [question2, setQuestion2] = useState("");
  const [answer1,   setAnswer1]   = useState("");
  const [answer2,   setAnswer2]   = useState("");

  // Step 3 state
  const [newPass,     setNewPass]     = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  // ── Step 1: look up email ────────────────────────────────────────────
  const handleFindAccount = async (e) => {
    e.preventDefault();
    setError("");
    if (!email) return setError("Please enter your email.");
    try {
      setLoading(true);
      const res = await API.post("/AuthApi/forgot-password", { email });
      setUserId(res.data.userId);
      setQuestion1(res.data.question1);
      setQuestion2(res.data.question2);
      setStep("verify");
    } catch (err) {
      setError(err?.response?.data || "Account not found.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: verify answers ───────────────────────────────────────────
  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    if (!answer1.trim() || !answer2.trim()) return setError("Both answers are required.");
    try {
      setLoading(true);
      await API.post("/AuthApi/verify-security-questions", {
        userId, answer1, answer2,
      });
      setStep("reset");
    } catch (err) {
      setError(err?.response?.data || "Answers are incorrect.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: reset password ───────────────────────────────────────────
  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    if (!newPass || !confirmPass) return setError("Please fill in all fields.");
    if (newPass !== confirmPass)   return setError("Passwords do not match.");
    if (newPass.length < 6)        return setError("Password must be at least 6 characters.");
    try {
      setLoading(true);
      await API.post("/AuthApi/reset-password", {
        userId, newPassword: newPass, confirmPassword: confirmPass,
      });
      setStep("done");
    } catch (err) {
      setError(err?.response?.data || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step indicators ──────────────────────────────────────────────────
  const stepNum = { email: 1, verify: 2, reset: 3, done: 3 };
  const isDone  = (n) => stepNum[step] > n;
  const isActive= (n) => stepNum[step] === n;

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">

        <div className="steps">
          {[["1","Find Account"], ["2","Verify Identity"], ["3","New Password"]].map(([n, label], i) => (
            <>
              {i > 0 && <div key={`d${i}`} className="step-divider" />}
              <div key={n} className={`step ${isDone(+n) ? "step-done" : isActive(+n) ? "step-active" : ""}`}>
                {isDone(+n) ? "✓" : n} {label}
              </div>
            </>
          ))}
        </div>

        {/* ── STEP 1: Email ── */}
        {step === "email" && (
          <>
            <div className="auth-header">
              <h1 className="auth-title" style={{ fontSize: 22 }}>Forgot Password</h1>
              <p className="auth-subtitle">Enter your email to find your account</p>
            </div>
            <form onSubmit={handleFindAccount} className="auth-form">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="form-group">
                <label className="form-label">Work Email</label>
                <input type="email" className="form-input" placeholder="you@company.com"
                  value={email} onChange={e => setEmail(e.target.value)} autoFocus />
              </div>
              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? <span className="loading-dots"><span>.</span><span>.</span><span>.</span></span> : "Find Account →"}
              </button>
            </form>
          </>
        )}

        {/* ── STEP 2: Security Questions ── */}
        {step === "verify" && (
          <>
            <div className="auth-header">
              <h1 className="auth-title" style={{ fontSize: 22 }}>Verify Identity</h1>
              <p className="auth-subtitle">Answer your security questions</p>
            </div>
            <form onSubmit={handleVerify} className="auth-form">
              {error && <div className="alert alert-error">{error}</div>}

              <div className="security-block">
                <p className="security-question">{question1}</p>
                <input className="form-input" placeholder="Your answer"
                  value={answer1} onChange={e => setAnswer1(e.target.value)} autoFocus />
              </div>

              <div className="security-block">
                <p className="security-question">{question2}</p>
                <input className="form-input" placeholder="Your answer"
                  value={answer2} onChange={e => setAnswer2(e.target.value)} />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? <span className="loading-dots"><span>.</span><span>.</span><span>.</span></span> : "Verify →"}
              </button>
            </form>
          </>
        )}

        {/* ── STEP 3: New Password ── */}
        {step === "reset" && (
          <>
            <div className="auth-header">
              <h1 className="auth-title" style={{ fontSize: 22 }}>Set New Password</h1>
              <p className="auth-subtitle">Choose a strong password</p>
            </div>
            <form onSubmit={handleReset} className="auth-form">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input type="password" className="form-input" placeholder="Min 6 characters"
                  value={newPass} onChange={e => setNewPass(e.target.value)} autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input type="password" className="form-input" placeholder="Repeat password"
                  value={confirmPass} onChange={e => setConfirmPass(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? <span className="loading-dots"><span>.</span><span>.</span><span>.</span></span> : "Reset Password →"}
              </button>
            </form>
          </>
        )}

        {/* ── DONE ── */}
        {step === "done" && (
          <div className="auth-form" style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
            <h2 style={{ marginBottom: 8 }}>Password Reset!</h2>
            <p className="text-muted" style={{ marginBottom: 24 }}>You can now login with your new password.</p>
            <button className="btn btn-primary" onClick={() => navigate("/")}>Go to Login</button>
          </div>
        )}

        {step !== "done" && (
          <div className="auth-links">
            <Link to="/" className="auth-link">Back to Login</Link>
          </div>
        )}
      </div>
    </div>
  );
}