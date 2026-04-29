import { useEffect, useState } from "react";
import API from "../../api/api";
import AdminNavbar from "../../components/AdminNavbar";

const EMPTY = { id: 0, name: "", description: "" };

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [showModal,   setShowModal]   = useState(false);
  const [form,        setForm]        = useState(EMPTY);
  const [formError,   setFormError]   = useState("");
  const [saving,      setSaving]      = useState(false);
  const [deleteId,    setDeleteId]    = useState(null);

  const fetchAll = async () => {
    try { setLoading(true); const res = await API.get("/DepartmentApi/all"); setDepartments(res.data); }
    catch { alert("Failed to load departments."); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openAdd  = () => { setForm(EMPTY); setFormError(""); setShowModal(true); };
  const openEdit = (d) => { setForm({ id: d.id, name: d.name, description: d.description }); setFormError(""); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setForm(EMPTY); };

  const handleSave = async (e) => {
    e.preventDefault(); setFormError("");
    if (!form.name.trim()) return setFormError("Department name is required.");
    try {
      setSaving(true);
      if (form.id === 0) await API.post("/DepartmentApi/create", form);
      else               await API.put(`/DepartmentApi/update/${form.id}`, form);
      closeModal(); fetchAll();
    } catch (err) { setFormError(err?.response?.data || "Failed to save."); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await API.delete(`/DepartmentApi/delete/${deleteId}`); setDeleteId(null); fetchAll(); }
    catch { alert("Failed to delete."); setDeleteId(null); }
  };

  return (
    <div className="page">
      <AdminNavbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Departments</h1>
            <p className="page-subtitle">{departments.length} departments</p>
          </div>
          <button className="btn btn-primary" onClick={openAdd}>+ Add Department</button>
        </div>

        {loading ? <div className="loading-state">Loading…</div>
          : departments.length === 0 ? <div className="empty-state"><p>No departments yet.</p></div>
          : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>#</th><th>Name</th><th>Description</th><th>Actions</th></tr></thead>
              <tbody>
                {departments.map(d => (
                  <tr key={d.id}>
                    <td className="text-muted">{d.id}</td>
                    <td className="font-medium">{d.name}</td>
                    <td className="text-muted">{d.description || "—"}</td>
                    <td>
                      <div className="action-btns">
                        <button className="btn btn-sm btn-outline" onClick={() => openEdit(d)}>Edit</button>
                        <button className="btn btn-sm btn-danger"  onClick={() => setDeleteId(d.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{form.id === 0 ? "Add Department" : "Edit Department"}</h2>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <form className="modal-body" onSubmit={handleSave}>
              {formError && <div className="alert alert-error">{formError}</div>}
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" placeholder="e.g. Engineering"
                  value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} placeholder="Brief description…"
                  value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving…" : form.id === 0 ? "Add" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Confirm Delete</h2>
              <button className="modal-close" onClick={() => setDeleteId(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p className="text-muted">Employees in this department will be unassigned.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost"  onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}