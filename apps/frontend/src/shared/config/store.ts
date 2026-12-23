const configuredStoreName = import.meta.env.VITE_STORE_NAME?.trim();

export const STORE_NAME =
  configuredStoreName && configuredStoreName.length > 0
    ? configuredStoreName
    : "Mi Tienda";
