import { z } from "zod";

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Ingresá tu nombre")
    .max(100, "Máximo 100 caracteres"),
  email: z.email("Ingresá un email válido"),
  DNI: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d{7,8}$/.test(value),
      "El DNI debe tener 7 u 8 dígitos",
    ),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresá tu contraseña actual"),
    newPassword: z
      .string()
      .min(8, "Mínimo 8 caracteres")
      .max(72, "Máximo 72 caracteres"),
    confirmPassword: z.string().min(1, "Repetí la nueva contraseña"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export type PasswordFormValues = z.infer<typeof passwordSchema>;
