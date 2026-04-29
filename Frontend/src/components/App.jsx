import { Routes, Route } from "react-router-dom";

// Auth pages
import Login                from "../pages/Login";
import Register             from "../pages/Register";
import SetSecurityQuestions from "../pages/SetSecurityQuestions";
import ForgotPassword       from "../pages/ForgotPassword";

// Admin pages
import AdminDashboard from "../pages/admin/AdminDashboard";
import Employees      from "../pages/admin/Employees";
import Departments    from "../pages/admin/Departments";

// Employee pages
import EmployeeDashboard from "../pages/employee/EmployeeDashboard";

// Guards
import RoleRoute from "./RoleRoute";

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/"                        element={<Login />} />
      <Route path="/register"                element={<Register />} />
      <Route path="/set-security-questions"  element={<SetSecurityQuestions />} />
      <Route path="/forgot-password"         element={<ForgotPassword />} />

      {/* Admin */}
      <Route path="/admin/dashboard"   element={<RoleRoute role="Admin"><AdminDashboard /></RoleRoute>} />
      <Route path="/admin/employees"   element={<RoleRoute role="Admin"><Employees /></RoleRoute>} />
      <Route path="/admin/departments" element={<RoleRoute role="Admin"><Departments /></RoleRoute>} />

      {/* Employee */}
      <Route path="/employee/dashboard" element={<RoleRoute role="Employee"><EmployeeDashboard /></RoleRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Login />} />
    </Routes>
  );
}