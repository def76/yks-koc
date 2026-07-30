import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

/** Girişsiz erişilemeyen route'ları sarmak için (bkz. /koc-programi — netler ve program hesaba kayıtlı olmak zorunda). */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;
  if (!session) return <Navigate to="/hesabim" state={{ redirectTo: location.pathname }} replace />;
  return <>{children}</>;
}
