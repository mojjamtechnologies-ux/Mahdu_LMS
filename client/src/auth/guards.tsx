import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Role } from "../lib/api";
import { useAuth } from "./AuthContext";
import { useTranslation } from "react-i18next";

export const homeFor = (role: Role) => `/${role}`;

export function RequireRole({ role }: { role: Role }) {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="p-8 text-muted">{t("shared:x.loading_your_account")}</p>;
  if (!user)
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

// Login, activate and reset pages: signed-in users go straight to their own dashboard.
export function PublicOnly() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-muted">{t("states.loading")}</p>;
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
