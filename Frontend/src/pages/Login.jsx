import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import API, { saveSession, isLoggedIn, getRole } from "../api/api";

export default function Login() {
  const navigate = useNavigate();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  useEffect(() => {
    if (isLoggedIn())
      navigate(getRole() === "Admin" ? "/admin/dashboard" : "/employee/dashboard", { replace: true });
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("Please enter email and password."); return; }

    try {
      setLoading(true);
      const res = await API.post("/AuthApi/login", { email, password });
      saveSession(res.data);
      navigate(res.data.role === "Admin" ? "/admin/dashboard" : "/employee/dashboard", { replace: true });
    } catch (err) {
      setError(err?.response?.data || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">⬡</div>
          <h1 className="auth-title">EMS</h1>
          <p className="auth-subtitle">Sign in to your account</p>
        </div>

        <form onSubmit={handleLogin} className="auth-form">
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" placeholder="you@company.com"
              value={email} onChange={e => setEmail(e.target.value)} autoFocus />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-input" placeholder="••••••••"
              value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading
              ? <span className="loading-dots"><span>.</span><span>.</span><span>.</span></span>
              : "Sign In"}
          </button>
        </form>

        <div className="auth-links">
          <Link to="/register"       className="auth-link">New employee? Register here</Link>
          <Link to="/forgot-password" className="auth-link">Forgot password?</Link>
        </div>
      </div>
    </div>
  );
}