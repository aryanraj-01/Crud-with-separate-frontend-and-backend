import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import API from "../api/api";

const QUESTIONS = [
  "What was the name of your first pet?",
  "What is your mother's maiden name?",
  "What city were you born in?",
  "What was the name of your first school?",
  "What is your favourite book?",
  "What was your childhood nickname?",
  "What is your oldest sibling's middle name?",
  "What street did you grow up on?",
];

export default function SetSecurityQuestions() {
  const navigate  = useNavigate();
  const location  = useLocation();

  // userId comes from Register page via navigation state
  const userId = location.state?.userId || "";
  const email  = location.state?.email  || "";

  const [form, setForm] = useState({
    question1: QUESTIONS[0], answer1: "",
    question2: QUESTIONS[1], answer2: "",
  });
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  // Guard: if no userId in state, they navigated here directly
  if (!userId) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="alert alert-error">Session lost. Please register again.</div>
          <Link to="/register" className="btn btn-primary btn-full" style={{ marginTop: 16 }}>
            Back to Register
          </Link>
        </div>
      </div>
    );
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.answer1.trim() || !form.answer2.trim())
      return setError("Both answers are required.");

    if (form.question1 === form.question2)
      return setError("Please choose two different questions.");

    try {
      setLoading(true);
      await API.post("/AuthApi/set-security-questions", {
        userId:    userId,
        question1: form.question1, answer1: form.answer1,
        question2: form.question2, answer2: form.answer2,
      });
      navigate("/", { state: { message: "Registration complete! Please login." } });
    } catch (err) {
      setError(err?.response?.data || "Failed to save. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        {/* Progress indicator */}
        <div className="steps">
          <div className="step step-done">1 Register</div>
          <div className="step-divider" />
          <div className="step step-active">2 Security Questions</div>
          <div className="step-divider" />
          <div className="step">3 Done</div>
        </div>

        <div className="auth-header">
          <h1 className="auth-title" style={{ fontSize: 22 }}>Set Security Questions</h1>
          <p className="auth-subtitle">
            These will be used to verify your identity if you forget your password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="alert alert-error">{error}</div>}

          {/* Question 1 */}
          <div className="security-block">
            <div className="form-group">
              <label className="form-label">Question 1</label>
              <select className="form-input" value={form.question1} onChange={set("question1")}>
                {QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Your Answer</label>
              <input className="form-input" placeholder="Answer (case-insensitive)"
                value={form.answer1} onChange={set("answer1")} />
            </div>
          </div>

          {/* Question 2 */}
          <div className="security-block">
            <div className="form-group">
              <label className="form-label">Question 2</label>
              <select className="form-input" value={form.question2} onChange={set("question2")}>
                {QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Your Answer</label>
              <input className="form-input" placeholder="Answer (case-insensitive)"
                value={form.answer2} onChange={set("answer2")} />
            </div>
          </div>

          <div className="alert" style={{ background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: 13 }}>
            💡 Remember your answers — they are case-insensitive but must be exact.
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading
              ? <span className="loading-dots"><span>.</span><span>.</span><span>.</span></span>
              : "Save & Finish →"}
          </button>
        </form>
      </div>
    </div>
  );
}