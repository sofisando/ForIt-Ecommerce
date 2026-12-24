import { InvalidVariantError } from "@forit/domain";

interface VariantNameInput {
  name: string;
}

export function assertUniqueVariantNames(variants: VariantNameInput[]): void {
  const seen = new Set<string>();

  for (const variant of variants) {
    const normalized = variant.name.trim().toLowerCase();

    if (!normalized) {
      throw new InvalidVariantError("Variant name is required");
    }

    if (seen.has(normalized)) {
      throw new InvalidVariantError("Variant names must be unique");
    }

    seen.add(normalized);
  }
}
