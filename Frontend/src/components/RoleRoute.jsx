import { Navigate } from "react-router-dom";
import { isLoggedIn, getRole } from "../api/api";

export default function RoleRoute({ role, children }) {
  if (!isLoggedIn()) return <Navigate to="/" replace />;

  const userRole = getRole();
  if (userRole !== role) {
    // Redirect to their own dashboard
    return <Navigate to={userRole === "Admin" ? "/admin/dashboard" : "/employee/dashboard"} replace />;
  }

  return children;
}