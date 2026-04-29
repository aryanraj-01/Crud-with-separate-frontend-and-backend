import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import { ToastProvider } from "./components/Toast";

import Login                from "./pages/Login";
import Register             from "./pages/Register";
import SetSecurityQuestions from "./pages/SetSecurityQuestions";
import ForgotPassword       from "./pages/ForgotPassword";
import AdminDashboard       from "./pages/admin/AdminDashboard";
import Employees            from "./pages/admin/Employees";
import Departments          from "./pages/admin/Departments";
import EmployeeDashboard    from "./pages/employee/EmployeeDashboard";
import RoleRoute            from "./components/RoleRoute";

function App() {
  return (
    <Routes>
      <Route path="/"                       element={<Login />} />
      <Route path="/register"               element={<Register />} />
      <Route path="/set-security-questions" element={<SetSecurityQuestions />} />
      <Route path="/forgot-password"        element={<ForgotPassword />} />
      <Route path="/admin/dashboard"        element={<RoleRoute role="Admin"><AdminDashboard /></RoleRoute>} />
      <Route path="/admin/employees"        element={<RoleRoute role="Admin"><Employees /></RoleRoute>} />
      <Route path="/admin/departments"      element={<RoleRoute role="Admin"><Departments /></RoleRoute>} />
      <Route path="/employee/dashboard"     element={<RoleRoute role="Employee"><EmployeeDashboard /></RoleRoute>} />
      <Route path="*"                       element={<Login />} />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ToastProvider>
      <App />
    </ToastProvider>
  </BrowserRouter>
);