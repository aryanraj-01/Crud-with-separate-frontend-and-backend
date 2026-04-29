import { useEffect, useState } from "react";
import API from "../../api/api";
import AdminNavbar from "../../components/AdminNavbar";
import { useToast } from "../../components/Toast";
import { parseError } from "../../utils/parseError";

const EMPTY = { id: 0, name: "", email: "", salary: "", departmentId: "" };
const PAGE_SIZE = 8;

// ── Field-level validation ────────────────────────────────────────────────
function validate(form) {
  const errors = {};
  if (!form.name.trim() || form.name.trim().length < 2)
    errors.name = "Name must be at least 2 characters.";
  if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
    errors.email = "Enter a valid email address.";
  if (!form.salary || isNaN(form.salary) || Number(form.salary) <= 0)
    errors.salary = "Salary must be a positive number.";
  return errors;
}

export default function Employees() {
  const toast = useToast();

  const [employees,   setEmployees]   = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [search,      setSearch]      = useState("");
  const [filterStatus, setFilterStatus] = useState("all"); // "all" | "registered" | "pending"
  const [page,        setPage]        = useState(1);
  const [showModal,   setShowModal]   = useState(false);
  const [form,        setForm]        = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving,      setSaving]      = useState(false);
  const [deleteId,    setDeleteId]    = useState(null);
  const [deleteName,  setDeleteName]  = useState("");

  // Update browser tab title
  useEffect(() => { document.title = "Employees | EMS"; }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [empRes, deptRes] = await Promise.all([
        API.get("/v1/EmployeeApi/all"),
        API.get("/DepartmentApi/all"),
      ]);
      setEmployees(empRes.data);
      setDepartments(deptRes.data);
    } catch (err) {
      toast(parseError(err, "Failed to load employees."), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── Filter + search + paginate ────────────────────────────────────────
  const afterSearch = employees.filter(e => {
    const q = search.toLowerCase();
    const matchSearch =
      e.name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      (e.departmentName || "").toLowerCase().includes(q);

    const matchStatus =
      filterStatus === "all"        ? true :
      filterStatus === "registered" ? e.isRegistered :
                                      !e.isRegistered;

    return matchSearch && matchStatus;
  });

  const totalPages  = Math.max(1, Math.ceil(afterSearch.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated   = afterSearch.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Reset to page 1 when search/filter changes
  useEffect(() => { setPage(1); }, [search, filterStatus]);

  // ── Stats for filter buttons ──────────────────────────────────────────
  const registeredCount = employees.filter(e => e.isRegistered).length;
  const pendingCount    = employees.filter(e => !e.isRegistered).length;

  // ── Modal helpers ─────────────────────────────────────────────────────
  const openAdd  = () => { setForm(EMPTY); setFieldErrors({}); setShowModal(true); };
  const openEdit = (emp) => {
    setForm({ id: emp.id, name: emp.name, email: emp.email, salary: emp.salary, departmentId: emp.departmentId ?? "" });
    setFieldErrors({});
    setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setForm(EMPTY); setFieldErrors({}); };

  const handleSave = async (e) => {
    e.preventDefault();
    const errors = validate(form);
    if (Object.keys(errors).length > 0) { setFieldErrors(errors); return; }
    setFieldErrors({});

    const payload = {
      ...form,
      salary:       parseFloat(form.salary),
      departmentId: form.departmentId ? parseInt(form.departmentId) : null,
    };

    try {
      setSaving(true);
      if (form.id === 0) {
        await API.post("/v1/EmployeeApi/create", payload);
        toast("Employee added successfully!", "success");
      } else {
        await API.put(`/v1/EmployeeApi/update/${form.id}`, payload);
        toast("Employee updated successfully!", "success");
      }
      closeModal();
      fetchAll();
    } catch (err) {
      setFieldErrors({ general: parseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (emp) => { setDeleteId(emp.id); setDeleteName(emp.name); };

  const handleDelete = async () => {
    try {
      await API.delete(`/v1/EmployeeApi/delete/${deleteId}`);
      toast(`${deleteName} has been removed.`, "success");
      setDeleteId(null);
      fetchAll();
    } catch (err) {
      toast(parseError(err, "Failed to delete employee."), "error");
      setDeleteId(null);
    }
  };

  return (
    <div className="page">
      <AdminNavbar />
      <main className="main-content">

        {/* Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Employees</h1>
            <p className="page-subtitle">{employees.length} total records</p>
          </div>
          <button className="btn btn-primary" onClick={openAdd}>+ Add Employee</button>
        </div>

        {/* Filter status tabs */}
        <div className="filter-tabs">
          {[
            { key: "all",        label: "All",        count: employees.length },
            { key: "registered", label: "Registered", count: registeredCount },
            { key: "pending",    label: "Pending",     count: pendingCount },
          ].map(tab => (
            <button
              key={tab.key}
              className={`filter-tab ${filterStatus === tab.key ? "filter-tab-active" : ""}`}
              onClick={() => setFilterStatus(tab.key)}
            >
              {tab.label}
              <span className="filter-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="toolbar">
          <input
            className="search-input"
            placeholder="Search by name, email or department…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="btn btn-ghost btn-sm" onClick={() => setSearch("")}>
              ✕ Clear
            </button>
          )}
          <button className="btn btn-ghost" onClick={fetchAll} style={{ marginLeft: "auto" }}>
            ↻ Refresh
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <SkeletonTable cols={7} rows={5} />
        ) : paginated.length === 0 ? (
          <EmptyState search={search} filter={filterStatus} onAdd={openAdd} />
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Salary</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map(emp => (
                    <tr key={emp.id}>
                      <td className="text-muted">{emp.id}</td>
                      <td>
                        <div className="emp-name-cell">
                          <div className="emp-avatar-mini">
                            {emp.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium">{emp.name}</span>
                        </div>
                      </td>
                      <td className="text-muted">{emp.email}</td>
                      <td className="font-medium">
                        ₹{Number(emp.salary).toLocaleString("en-IN")}
                      </td>
                      <td>
                        {emp.departmentName
                          ? <span className="badge">{emp.departmentName}</span>
                          : <span className="text-muted">—</span>}
                      </td>
                      <td>
                        {emp.isRegistered
                          ? <span className="badge badge-green">✓ Registered</span>
                          : <span className="badge badge-orange">⏳ Pending</span>}
                      </td>
                      <td>
                        <div className="action-btns">
                          <button className="btn btn-sm btn-outline" onClick={() => openEdit(emp)}>
                            Edit
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => confirmDelete(emp)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <span className="pagination-info">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, afterSearch.length)} of {afterSearch.length}
                </span>
                <div className="pagination-btns">
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={currentPage === 1}
                    onClick={() => setPage(p => p - 1)}
                  >← Prev</button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <button
                      key={p}
                      className={`btn btn-sm ${p === currentPage ? "btn-primary" : "btn-ghost"}`}
                      onClick={() => setPage(p)}
                    >{p}</button>
                  ))}

                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(p => p + 1)}
                  >Next →</button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{form.id === 0 ? "Add Employee" : "Edit Employee"}</h2>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <form className="modal-body" onSubmit={handleSave}>
              {fieldErrors.general && (
                <div className="alert alert-error">{fieldErrors.general}</div>
              )}

              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  className={`form-input ${fieldErrors.name ? "input-error" : ""}`}
                  placeholder="John Doe"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Work Email *</label>
                <input
                  type="email"
                  className={`form-input ${fieldErrors.email ? "input-error" : ""}`}
                  placeholder="john@company.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Salary (₹) *</label>
                <input
                  type="number"
                  className={`form-input ${fieldErrors.salary ? "input-error" : ""}`}
                  placeholder="50000"
                  value={form.salary}
                  onChange={e => setForm({ ...form, salary: e.target.value })}
                />
                {fieldErrors.salary && <span className="field-error">{fieldErrors.salary}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Department</label>
                <select
                  className="form-input"
                  value={form.departmentId}
                  onChange={e => setForm({ ...form, departmentId: e.target.value })}
                >
                  <option value="">— None —</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving…" : form.id === 0 ? "Add Employee" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Delete Employee</h2>
              <button className="modal-close" onClick={() => setDeleteId(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p className="text-muted">
                Are you sure you want to remove <strong style={{ color: "var(--text)" }}>{deleteName}</strong>?
                This action cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Skeleton loader ────────────────────────────────────────────────────────
function SkeletonTable({ cols, rows }) {
  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>{Array.from({ length: cols }).map((_, i) => (
            <th key={i}><div className="skeleton" style={{ width: "60%", height: 12 }} /></th>
          ))}</tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>{Array.from({ length: cols }).map((_, c) => (
              <td key={c}><div className="skeleton" style={{ width: c === 1 ? "80%" : "60%", height: 14 }} /></td>
            ))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────
function EmptyState({ search, filter, onAdd }) {
  const isPending = filter === "pending";
  const isSearch  = search.length > 0;

  return (
    <div className="empty-state-rich">
      <div className="empty-icon">
        {isSearch ? "🔍" : isPending ? "✅" : "👥"}
      </div>
      <h3 className="empty-title">
        {isSearch
          ? `No results for "${search}"`
          : isPending
          ? "All employees have registered!"
          : "No employees yet"}
      </h3>
      <p className="empty-subtitle">
        {isSearch
          ? "Try a different name, email or department."
          : isPending
          ? "Every employee has created their account."
          : "Add your first employee to get started."}
      </p>
      {!isSearch && !isPending && (
        <button className="btn btn-primary" onClick={onAdd}>+ Add First Employee</button>
      )}
    </div>
  );
}
