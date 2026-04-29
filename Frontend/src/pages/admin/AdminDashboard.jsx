import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/AdminNavbar";
import API from "../../api/api";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats,   setStats]   = useState({ employees: 0, departments: 0, registered: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [empRes, deptRes] = await Promise.allSettled([
          API.get("/v1/EmployeeApi/all"),
          API.get("/DepartmentApi/all"),
        ]);
        const employees   = empRes.status  === "fulfilled" ? empRes.value.data  : [];
        const departments = deptRes.status === "fulfilled" ? deptRes.value.data : [];
        setStats({
          employees:   employees.length,
          departments: departments.length,
          registered:  employees.filter(e => e.isRegistered).length,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="page">
      <AdminNavbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of your organisation</p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card stat-card-blue" onClick={() => navigate("/admin/employees")}>
            <div className="stat-icon">👥</div>
            <div className="stat-body">
              <p className="stat-label">Total Employees</p>
              <p className="stat-value">{loading ? "—" : stats.employees}</p>
            </div>
            <span className="stat-arrow">→</span>
          </div>

          <div className="stat-card stat-card-green" onClick={() => navigate("/admin/departments")}>
            <div className="stat-icon">🏢</div>
            <div className="stat-body">
              <p className="stat-label">Departments</p>
              <p className="stat-value">{loading ? "—" : stats.departments}</p>
            </div>
            <span className="stat-arrow">→</span>
          </div>

          <div className="stat-card stat-card-purple">
            <div className="stat-icon">✅</div>
            <div className="stat-body">
              <p className="stat-label">Registered</p>
              <p className="stat-value">{loading ? "—" : stats.registered}</p>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: "3px solid #f59e0b" }}>
            <div className="stat-icon">⏳</div>
            <div className="stat-body">
              <p className="stat-label">Pending Registration</p>
              <p className="stat-value">{loading ? "—" : stats.employees - stats.registered}</p>
            </div>
          </div>
        </div>

        <div className="quick-actions">
          <h2 className="section-title">Quick Actions</h2>
          <div className="action-row">
            <button className="btn btn-primary" onClick={() => navigate("/admin/employees")}>
              + Add Employee
            </button>
            <button className="btn btn-secondary" onClick={() => navigate("/admin/departments")}>
              + Add Department
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}