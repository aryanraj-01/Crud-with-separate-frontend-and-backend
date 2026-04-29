import { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext(null);

let _id = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info", duration = 3500) => {
    const id = ++_id;
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(t => t.filter(x => x.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx.addToast;
}

// ── Icons ──────────────────────────────────────────────────────────────────
const ICONS = {
  success: "✅",
  error:   "❌",
  warning: "⚠️",
  info:    "ℹ️",
};

const COLORS = {
  success: { bg: "#f0fdf4", border: "#bbf7d0", text: "#15803d", bar: "#22c55e" },
  error:   { bg: "#fef2f2", border: "#fecaca", text: "#dc2626", bar: "#ef4444" },
  warning: { bg: "#fffbeb", border: "#fde68a", text: "#d97706", bar: "#f59e0b" },
  info:    { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8", bar: "#3b82f6" },
};

function ToastContainer({ toasts, onRemove }) {
  return (
    <div style={{
      position: "fixed", top: 20, right: 20,
      zIndex: 9999, display: "flex", flexDirection: "column", gap: 10,
      maxWidth: 360, width: "100%",
    }}>
      {toasts.map(t => (
        <Toast key={t.id} toast={t} onRemove={onRemove} />
      ))}
    </div>
  );
}

function Toast({ toast, onRemove }) {
  const c = COLORS[toast.type] || COLORS.info;
  return (
    <div
      onClick={() => onRemove(toast.id)}
      style={{
        background: c.bg, border: `1px solid ${c.border}`,
        borderRadius: 10, padding: "12px 16px",
        display: "flex", alignItems: "flex-start", gap: 10,
        boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
        cursor: "pointer", position: "relative", overflow: "hidden",
        animation: "toast-in 0.25s ease",
      }}
    >
      {/* Colour bar on left */}
      <div style={{
        position: "absolute", left: 0, top: 0, bottom: 0,
        width: 4, background: c.bar, borderRadius: "10px 0 0 10px",
      }} />

      <span style={{ fontSize: 16, flexShrink: 0, marginLeft: 6 }}>
        {ICONS[toast.type]}
      </span>

      <p style={{
        margin: 0, fontSize: 13, fontWeight: 500,
        color: c.text, lineHeight: 1.4, flex: 1,
        fontFamily: "'DM Sans', sans-serif",
      }}>
        {toast.message}
      </p>

      <button
        onClick={e => { e.stopPropagation(); onRemove(toast.id); }}
        style={{
          background: "none", border: "none", cursor: "pointer",
          color: c.text, opacity: 0.6, fontSize: 14, padding: 0,
          flexShrink: 0, lineHeight: 1,
        }}
      >✕</button>

      {/* Auto-dismiss progress bar */}
      <div style={{
        position: "absolute", bottom: 0, left: 0,
        height: 2, background: c.bar, opacity: 0.4,
        animation: "toast-bar 3.5s linear forwards",
        transformOrigin: "left",
      }} />

      <style>{`
        @keyframes toast-in {
          from { opacity: 0; transform: translateX(40px) scale(0.95); }
          to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes toast-bar {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
    </div>
  );
}