import { z } from "zod";

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,29}$/;

export function parseDiscountNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");

  if (!normalized) return null;

  const parsed = Number(normalized);

  if (!Number.isFinite(parsed)) return null;

  return parsed;
}

function hasMaxTwoDecimals(value: number): boolean {
  const cents = value * 100;
  return Math.abs(cents - Math.round(cents)) < 1e-6;
}

export function toDateTimeLocal(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const pad = (part: number) => String(part).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const discountSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Ingresá el nombre del descuento")
      .max(120, "Máximo 120 caracteres"),
    code: z
      .string()
      .trim()
      .transform((value) => value.toUpperCase())
      .refine(
        (value) => value === "" || CODE_PATTERN.test(value),
        "Usá 3 a 30 caracteres: letras, números, - o _",
      ),
    type: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
    value: z
      .string()
      .trim()
      .min(1, "Ingresá un valor")
      .refine((value) => {
        const parsed = parseDiscountNumber(value);
        return parsed !== null && parsed > 0;
      }, "Ingresá un valor mayor a 0")
      .refine((value) => {
        const parsed = parseDiscountNumber(value);
        return parsed === null || hasMaxTwoDecimals(parsed);
      }, "El valor admite hasta 2 decimales"),
    active: z.boolean(),
    dateFrom: z
      .string()
      .min(1, "Elegí la fecha de inicio")
      .refine(
        (value) => !Number.isNaN(Date.parse(value)),
        "Fecha de inicio inválida",
      ),
    dateTo: z
      .string()
      .min(1, "Elegí la fecha de fin")
      .refine(
        (value) => !Number.isNaN(Date.parse(value)),
        "Fecha de fin inválida",
      ),
    productsApplied: z.array(z.string()),
    categoriesApplied: z.array(z.string()),
  })
  .refine(
    (data) => {
      if (data.type !== "PERCENTAGE") return true;
      const parsed = parseDiscountNumber(data.value);
      return parsed === null || parsed <= 100;
    },
    {
      message: "Un porcentaje no puede superar 100%",
      path: ["value"],
    },
  )
  .refine(
    (data) => {
      const from = Date.parse(data.dateFrom);
      const to = Date.parse(data.dateTo);
      return Number.isNaN(from) || Number.isNaN(to) || from < to;
    },
    {
      message: "La fecha de fin debe ser posterior al inicio",
      path: ["dateTo"],
    },
  );

export type DiscountFormValues = z.infer<typeof discountSchema>;
