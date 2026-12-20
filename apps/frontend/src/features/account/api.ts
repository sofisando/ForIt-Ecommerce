import { api } from "@/shared/api/client";
import type { User } from "@/shared/api/types";

export interface UpdateProfileInput {
  name?: string;
  DNI?: string;
  email?: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export function updateProfile(
  id: string,
  input: UpdateProfileInput,
): Promise<User> {
  return api.patch<User>(`/users/update/${encodeURIComponent(id)}`, input);
}

export function changePassword(input: ChangePasswordInput): Promise<User> {
  return api.patch<User>("/users/changePassword", input);
}
