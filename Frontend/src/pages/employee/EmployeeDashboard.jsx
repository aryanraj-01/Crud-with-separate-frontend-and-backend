import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API, { getEmail, getFullName, logout } from "../../api/api";

export default function EmployeeDashboard() {
  const navigate   = useNavigate();
  const fileRef    = useRef(null);

  const [profile,  setProfile]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [photo,    setPhoto]    = useState(null);       // base64 data URL
  const [showPwModal, setShowPwModal] = useState(false);

  // Change password form
  const [pwForm,   setPwForm]   = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwError,  setPwError]  = useState("");
  const [pwOk,     setPwOk]     = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  // Security question verification (needed to change password)
  const [verifyStep,  setVerifyStep]  = useState("questions"); // "questions" | "newpass"
  const [secQuestion1, setSecQuestion1] = useState("");
  const [secQuestion2, setSecQuestion2] = useState("");
  const [answer1,     setAnswer1]     = useState("");
  const [answer2,     setAnswer2]     = useState("");
  const [userId,      setUserId]      = useState("");

  // Load profile
  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get("/v1/EmployeeApi/me");
        setProfile(res.data);
      } catch {
        // profile not found — still show basic info from token
        setProfile({ name: getFullName(), email: getEmail() });
      } finally {
        setLoading(false);
      }
    };
    load();

    // Restore saved photo from localStorage
    const saved = localStorage.getItem("profilePhoto");
    if (saved) setPhoto(saved);
  }, []);

  // Photo upload handler
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Photo must be under 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setPhoto(dataUrl);
      localStorage.setItem("profilePhoto", dataUrl); // persist locally
    };
    reader.readAsDataURL(file);
  };

  // Open change-password: first fetch security questions
  const openChangePassword = async () => {
    setPwError(""); setPwOk(""); setAnswer1(""); setAnswer2(""); setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setVerifyStep("questions");
    try {
      const res = await API.post("/AuthApi/forgot-password", { email: getEmail() });
      setUserId(res.data.userId);
      setSecQuestion1(res.data.question1);
      setSecQuestion2(res.data.question2);
      setShowPwModal(true);
    } catch {
      setPwError("Could not load security questions.");
      setShowPwModal(true);
    }
  };

  // Step 1: verify security answers
  const handleVerifyAnswers = async (e) => {
    e.preventDefault(); setPwError("");
    if (!answer1.trim() || !answer2.trim()) return setPwError("Both answers are required.");
    try {
      setPwSaving(true);
      await API.post("/AuthApi/verify-security-questions", { userId, answer1, answer2 });
      setVerifyStep("newpass");
    } catch (err) {
      setPwError(err?.response?.data || "Incorrect answers.");
    } finally {
      setPwSaving(false);
    }
  };

  // Step 2: submit new password
  const handleChangePassword = async (e) => {
    e.preventDefault(); setPwError(""); setPwOk("");
    if (!pwForm.newPassword || !pwForm.confirmPassword) return setPwError("All fields are required.");
    if (pwForm.newPassword !== pwForm.confirmPassword)  return setPwError("Passwords do not match.");
    if (pwForm.newPassword.length < 6)                  return setPwError("Password must be at least 6 characters.");
    try {
      setPwSaving(true);
      await API.post("/AuthApi/reset-password", {
        userId, newPassword: pwForm.newPassword, confirmPassword: pwForm.confirmPassword,
      });
      setPwOk("Password changed! Please login again.");
      setTimeout(() => { setShowPwModal(false); logout(); }, 2000);
    } catch (err) {
      setPwError(err?.response?.data || "Failed to change password.");
    } finally {
      setPwSaving(false);
    }
  };

  const initials = (name) => name ? name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : "??";

  if (loading) return (
    <div className="page">
      <EmployeeTopBar />
      <div className="loading-state" style={{ marginTop: 80 }}>Loading your profile…</div>
    </div>
  );

  return (
    <div className="page">
      <EmployeeTopBar onChangePassword={openChangePassword} />

      <main className="main-content" style={{ maxWidth: 760 }}>

        {/* Profile Card */}
        <div className="emp-profile-card">

          {/* Avatar */}
          <div className="emp-avatar-wrap">
            <div className="emp-avatar" onClick={() => fileRef.current?.click()}>
              {photo
                ? <img src={photo} alt="Profile" className="emp-avatar-img" />
                : <span className="emp-avatar-initials">{initials(profile?.name || "")}</span>
              }
              <div className="emp-avatar-overlay">📷 Change</div>
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
              onChange={handlePhotoChange} />
            <p className="emp-avatar-hint">Click photo to change</p>
          </div>

          {/* Details */}
          <div className="emp-details">
            <h2 className="emp-name">{profile?.name || getFullName()}</h2>
            <p className="emp-role-badge">Employee</p>

            <div className="emp-info-grid">
              <InfoRow icon="✉️" label="Email"      value={profile?.email      || getEmail()} />
              <InfoRow icon="💰" label="Salary"     value={profile?.salary ? `$${Number(profile.salary).toLocaleString()}` : "—"} />
              <InfoRow icon="🏢" label="Department" value={profile?.departmentName || "—"} />
              <InfoRow icon="🆔" label="Employee ID" value={profile?.id ? `#${profile.id}` : "—"} />
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="emp-actions">
          <button className="btn btn-outline" onClick={openChangePassword}>
            🔑 Change Password
          </button>
          <button className="btn btn-danger" onClick={logout}>
            Sign Out
          </button>
        </div>

      </main>

      {/* Change Password Modal */}
      {showPwModal && (
        <div className="modal-overlay" onClick={() => setShowPwModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Change Password</h2>
              <button className="modal-close" onClick={() => setShowPwModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              {pwError && <div className="alert alert-error">{pwError}</div>}
              {pwOk    && <div className="alert alert-success">{pwOk}</div>}

              {/* Step indicator */}
              <div className="steps" style={{ marginBottom: 20 }}>
                <div className={`step ${verifyStep === "questions" ? "step-active" : "step-done"}`}>
                  {verifyStep === "newpass" ? "✓" : "1"} Verify Identity
                </div>
                <div className="step-divider" />
                <div className={`step ${verifyStep === "newpass" ? "step-active" : ""}`}>
                  2 New Password
                </div>
              </div>

              {/* Step 1: verify security answers */}
              {verifyStep === "questions" && (
                <form onSubmit={handleVerifyAnswers}>
                  <div className="security-block">
                    <p className="security-question">{secQuestion1}</p>
                    <input className="form-input" placeholder="Your answer"
                      value={answer1} onChange={e => setAnswer1(e.target.value)} autoFocus />
                  </div>
                  <div className="security-block">
                    <p className="security-question">{secQuestion2}</p>
                    <input className="form-input" placeholder="Your answer"
                      value={answer2} onChange={e => setAnswer2(e.target.value)} />
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-ghost" onClick={() => setShowPwModal(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={pwSaving}>
                      {pwSaving ? "Verifying…" : "Verify →"}
                    </button>
                  </div>
                </form>
              )}

              {/* Step 2: new password */}
              {verifyStep === "newpass" && (
                <form onSubmit={handleChangePassword}>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input type="password" className="form-input" placeholder="Min 6 characters"
                      value={pwForm.newPassword}
                      onChange={e => setPwForm({...pwForm, newPassword: e.target.value})} autoFocus />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm Password</label>
                    <input type="password" className="form-input" placeholder="Repeat password"
                      value={pwForm.confirmPassword}
                      onChange={e => setPwForm({...pwForm, confirmPassword: e.target.value})} />
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-ghost" onClick={() => setShowPwModal(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={pwSaving}>
                      {pwSaving ? "Saving…" : "Change Password"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function EmployeeTopBar({ onChangePassword }) {
  const navigate = useNavigate();
  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => navigate("/employee/dashboard")}>
        <span className="brand-icon">⬡</span>
        <span className="brand-text">EMS</span>
        <span className="brand-badge emp">Employee</span>
      </div>
      <div className="navbar-links">
        <button className="nav-link nav-link-active">My Profile</button>
      </div>
      <div className="navbar-right">
        <span className="nav-user">👤 {getFullName()}</span>
        <button onClick={logout} className="logout-btn">Sign Out</button>
      </div>
    </nav>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="info-row">
      <span className="info-icon">{icon}</span>
      <div className="info-content">
        <span className="info-label">{label}</span>
        <span className="info-value">{value}</span>
      </div>
    </div>
  );
}