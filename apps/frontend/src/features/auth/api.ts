import { api } from "@/shared/api/client";
import type { LoginResponse, User } from "@/shared/api/types";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  DNI: string;
  email: string;
  password: string;
}

export function loginRequest(input: LoginInput): Promise<LoginResponse> {
  return api.post<LoginResponse>("/users/login", input, {
    skipAuthRedirect: true,
  });
}

export function logoutRequest(): Promise<{ message: string }> {
  return api.post<{ message: string }>("/users/logout", undefined, {
    skipAuthRedirect: true,
  });
}

export function meRequest(): Promise<User> {
  return api.get<User>("/users/me", { skipAuthRedirect: true });
}

export function registerRequest(input: RegisterInput): Promise<User> {
  return api.post<User>("/users/register", input, {
    skipAuthRedirect: true,
  });
}
