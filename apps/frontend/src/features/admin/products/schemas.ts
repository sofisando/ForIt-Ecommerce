import { z } from "zod";

export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp";
const IMAGE_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateImageFile(file: File): string | null {
  if (!IMAGE_UPLOAD_TYPES.includes(file.type)) {
    return "Elegí una imagen JPEG, PNG o WebP.";
  }

  if (file.size <= 0) {
    return "El archivo de imagen está vacío.";
  }

  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    return "La imagen no puede superar los 5 MB.";
  }

  return null;
}

export function parsePrice(value: string): number | null {
  const normalized = value.trim().replace(",", ".");

  if (!normalized) return null;

  const parsed = Number(normalized);

  if (!Number.isFinite(parsed)) return null;

  return parsed;
}

export function parseStock(value: string): number | null {
  const normalized = value.trim();

  if (!/^\d+$/.test(normalized)) return null;

  const parsed = Number(normalized);

  return Number.isSafeInteger(parsed) ? parsed : null;
}

function hasMaxTwoDecimals(value: number): boolean {
  const cents = value * 100;
  return Math.abs(cents - Math.round(cents)) < 1e-6;
}

function isValidImageUrl(value: string): boolean {
  if (value === "") return true;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const productVariantSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Ingresá el nombre de la opción")
    .max(80, "Máximo 80 caracteres"),
  price: z
    .string()
    .trim()
    .refine((value) => {
      if (value === "") return true;
      const parsed = parsePrice(value);
      return parsed !== null && parsed > 0;
    }, "Ingresá un precio mayor a 0 o dejalo vacío")
    .refine((value) => {
      if (value === "") return true;
      const parsed = parsePrice(value);
      return parsed === null || hasMaxTwoDecimals(parsed);
    }, "El precio admite hasta 2 decimales"),
  stock: z
    .string()
    .trim()
    .min(1, "Ingresá el stock disponible")
    .refine(
      (value) => parseStock(value) !== null,
      "Ingresá un número entero mayor o igual a 0",
    ),
  imageUrl: z
    .string()
    .trim()
    .refine(
      isValidImageUrl,
      "Usá una URL http/https válida o dejalo vacío",
    )
    .optional(),
  imagePublicId: z.string().optional(),
});

export type ProductVariantFormValues = z.infer<typeof productVariantSchema>;

function validateUniqueVariantNames(
  variants: { name: string }[],
  ctx: z.RefinementCtx,
) {
  const seen = new Map<string, number>();

  variants.forEach((variant, index) => {
    const normalized = variant.name.trim().toLowerCase();
    const previousIndex = seen.get(normalized);

    if (previousIndex !== undefined) {
      ctx.addIssue({
        code: "custom",
        message: "Los nombres de las opciones deben ser únicos",
        path: [index, "name"],
      });
      return;
    }

    seen.set(normalized, index);
  });
}

export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Ingresá el nombre del producto")
    .max(120, "Máximo 120 caracteres"),
  description: z
    .string()
    .trim()
    .min(1, "Ingresá una descripción")
    .max(2000, "Máximo 2000 caracteres"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      isValidImageUrl,
      "Usá una URL http/https válida o dejalo vacío",
    ),
  imagePublicId: z.string().optional(),
  price: z
    .string()
    .trim()
    .min(1, "Ingresá un precio")
    .refine((value) => {
      const parsed = parsePrice(value);
      return parsed !== null && parsed > 0;
    }, "Ingresá un precio mayor a 0")
    .refine((value) => {
      const parsed = parsePrice(value);
      return parsed === null || hasMaxTwoDecimals(parsed);
    }, "El precio admite hasta 2 decimales"),
  stock: z
    .string()
    .trim()
    .min(1, "Ingresá el stock disponible")
    .refine(
      (value) => parseStock(value) !== null,
      "Ingresá un número entero mayor o igual a 0",
    ),
  categoryId: z.string().min(1, "Elegí una categoría"),
  variants: z
    .array(productVariantSchema)
    .max(50, "Máximo 50 opciones")
    .superRefine(validateUniqueVariantNames)
    .optional(),
});

export type ProductFormValues = z.infer<typeof productSchema>;
