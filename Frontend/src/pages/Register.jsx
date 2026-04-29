import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api/api";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirm: "" });
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.fullName || !form.email || !form.password)
      return setError("All fields are required.");

    if (form.password !== form.confirm)
      return setError("Passwords do not match.");

    if (form.password.length < 6)
      return setError("Password must be at least 6 characters.");

    try {
      setLoading(true);
      const res = await API.post("/AuthApi/register", {
        fullName: form.fullName,
        email:    form.email,
        password: form.password,
      });

      // Pass userId to next step via navigation state
      navigate("/set-security-questions", { state: { userId: res.data.userId, email: form.email } });
    } catch (err) {
      setError(err?.response?.data || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <div className="auth-logo">⬡</div>
          <h1 className="auth-title">Register</h1>
          <p className="auth-subtitle">Create your employee account</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" placeholder="John Doe"
              value={form.fullName} onChange={set("fullName")} autoFocus />
          </div>

          <div className="form-group">
            <label className="form-label">Work Email</label>
            <input type="email" className="form-input" placeholder="john@company.com"
              value={form.email} onChange={set("email")} />
            <span className="form-hint">Must match the email your Admin added you with</span>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" className="form-input" placeholder="Min 6 characters"
                value={form.password} onChange={set("password")} />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input type="password" className="form-input" placeholder="Repeat password"
                value={form.confirm} onChange={set("confirm")} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading
              ? <span className="loading-dots"><span>.</span><span>.</span><span>.</span></span>
              : "Create Account →"}
          </button>
        </form>

        <div className="auth-links">
          <Link to="/" className="auth-link">Already registered? Sign in</Link>
        </div>
      </div>
    </div>
  );
}