import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./schemas";

describe("auth schemas", () => {
  it("valida login con email y contraseña", () => {
    expect(
      loginSchema.safeParse({
        email: "cliente@tienda.local",
        password: "secreta123",
      }).success,
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "no-es-email", password: "" }).success,
    ).toBe(false);
  });

  it("valida registro y coincidencia de contraseñas", () => {
    const valid = {
      name: "Sofía Pérez",
      DNI: "12345678",
      email: "sofia@example.com",
      password: "secreta123",
      confirmPassword: "secreta123",
    };

    expect(registerSchema.safeParse(valid).success).toBe(true);
    expect(
      registerSchema.safeParse({
        ...valid,
        confirmPassword: "otra12345",
      }).success,
    ).toBe(false);
    expect(registerSchema.safeParse({ ...valid, DNI: "123" }).success).toBe(
      false,
    );
    expect(
      registerSchema.safeParse({ ...valid, password: "corta", confirmPassword: "corta" })
        .success,
    ).toBe(false);
  });
});
