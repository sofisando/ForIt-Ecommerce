import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import type { Role } from "@/shared/api/types";
import { ErrorState } from "@/shared/ui/error-state";
import { FullPageLoader } from "@/shared/ui/spinner";
import { useAuth } from "./use-auth";

interface GateProps {
  roles?: Role[];
  fallback?: string;
  children: ReactNode;
}

function Gate({ roles, fallback = "/sin-permiso", children }: GateProps) {
  const { status, user, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <FullPageLoader label="Verificando sesión..." />;
  }

  if (status === "error") {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-16">
        <ErrorState
          title="No pudimos verificar tu sesión"
          message="Revisá tu conexión e intentá de nuevo."
          onRetry={retry}
        />
      </div>
    );
  }

  if (status === "anonymous" || !user) {
    const from = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/login?from=${encodeURIComponent(from)}`}
        replace
      />
    );
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}

export function RequireAuth({ children }: { children: ReactNode }) {
  return <Gate>{children}</Gate>;
}

export function RequireRole({
  roles,
  fallback,
  children,
}: {
  roles: Role[];
  fallback?: string;
  children: ReactNode;
}) {
  return (
    <Gate roles={roles} fallback={fallback}>
      {children}
    </Gate>
  );
}
