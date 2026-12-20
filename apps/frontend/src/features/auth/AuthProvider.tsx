import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, setUnauthorizedHandler } from "@/shared/api/client";
import {
  loginRequest,
  logoutRequest,
  meRequest,
  type LoginInput,
} from "./api";
import { AuthContext, type AuthState, type AuthContextValue } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: "loading",
    user: null,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setState({ status: "anonymous", user: null });
      queryClient.clear();

      const current = `${window.location.pathname}${window.location.search}`;

      if (!current.startsWith("/login") && !current.startsWith("/registro")) {
        navigate(`/login?from=${encodeURIComponent(current)}`, {
          replace: true,
        });
      }
    });

    return () => setUnauthorizedHandler(null);
  }, [navigate, queryClient]);

  useEffect(() => {
    let cancelled = false;

    setState((previous) =>
      previous.user ? previous : { status: "loading", user: null },
    );

    meRequest()
      .then((user) => {
        if (!cancelled && mounted.current) {
          setState({ status: "authenticated", user });
        }
      })
      .catch((error: unknown) => {
        if (cancelled || !mounted.current) return;

        if (error instanceof ApiError && error.status === 401) {
          setState({ status: "anonymous", user: null });
          return;
        }

        setState({ status: "error", user: null });
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const login = useCallback(async (input: LoginInput) => {
    const { user } = await loginRequest(input);
    queryClient.clear();
    setState({ status: "authenticated", user });
    return user;
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // La sesión local se limpia igual aunque el backend no responda.
    }

    setState({ status: "anonymous", user: null });
    queryClient.clear();
    navigate("/login", { replace: true });
  }, [navigate, queryClient]);

  const refresh = useCallback(async () => {
    try {
      const user = await meRequest();
      setState({ status: "authenticated", user });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setState({ status: "anonymous", user: null });
        return;
      }

      setState({ status: "error", user: null });
    }
  }, []);

  const retry = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, login, logout, refresh, retry }),
    [state, login, logout, refresh, retry],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
