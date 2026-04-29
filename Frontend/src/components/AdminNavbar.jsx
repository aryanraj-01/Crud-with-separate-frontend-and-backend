import { useNavigate, useLocation } from "react-router-dom";
import { logout, getFullName } from "../api/api";

export default function AdminNavbar() {
  const navigate  = useNavigate();
  const location  = useLocation();

  const link = (path, label) => {
    const active = location.pathname === path;
    return (
      <button onClick={() => navigate(path)} className={`nav-link ${active ? "nav-link-active" : ""}`}>
        {label}
      </button>
    );
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => navigate("/admin/dashboard")}>
        <span className="brand-icon">⬡</span>
        <span className="brand-text">EMS</span>
        <span className="brand-badge">Admin</span>
      </div>

      <div className="navbar-links">
        {link("/admin/dashboard",   "Dashboard")}
        {link("/admin/employees",   "Employees")}
        {link("/admin/departments", "Departments")}
      </div>

      <div className="navbar-right">
        <span className="nav-user">👤 {getFullName() || "Admin"}</span>
        <button onClick={logout} className="logout-btn">Sign Out</button>
      </div>
    </nav>
  );
}