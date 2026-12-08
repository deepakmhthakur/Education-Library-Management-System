import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const PrivateRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();

  if (loading)
    return (
      <div className="boot-screen" role="status" aria-live="polite">
        <span className="boot-mark" aria-hidden="true">
          Sat
        </span>
        <span className="boot-label">Opening the register…</span>
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/" replace />;

  return children;
};

export default PrivateRoute;
