const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export interface ValidationDetail {
  field: string;
  message: string;
}

interface ApiErrorBody {
  message?: string;
  errors?: ValidationDetail[];
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  skipAuthRedirect?: boolean;
  keepalive?: boolean;
}

export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    formData,
    headers,
    signal,
    timeoutMs = 15_000,
    skipAuthRedirect = false,
    keepalive = false,
  } = options;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(body !== undefined && formData === undefined
        ? { "Content-Type": "application/json" }
        : {}),
      ...headers,
    },
    body:
      formData !== undefined
        ? formData
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
    signal: signal ?? AbortSignal.timeout(timeoutMs),
    keepalive,
  });

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect) {
      unauthorizedHandler?.();
    }

    const errorBody = (data ?? {}) as ApiErrorBody;
    const message =
      typeof errorBody.message === "string"
        ? errorBody.message
        : `Error ${response.status}`;

    throw new ApiError(response.status, message, data);
  }

  return data as T;
}

export const api = {
  get: <T>(
    path: string,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, options),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "POST", body }),
  postForm: <T>(
    path: string,
    formData: FormData,
    options?: Omit<RequestOptions, "method" | "body" | "formData">,
  ) => request<T>(path, { ...options, method: "POST", formData }),
  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(
    path: string,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "DELETE" }),
};

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "No tenés permiso para realizar esta acción.";
    }

    if (error.status === 401) {
      return "Tu sesión venció. Volvé a iniciar sesión.";
    }

    return error.message;
  }

  if (error instanceof Error) return error.message;

  return "Ocurrió un error inesperado.";
}

export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};

  const body = error.details as ApiErrorBody | null;

  if (!body?.errors) return {};

  return body.errors.reduce<Record<string, string>>((accumulator, item) => {
    if (item.field && item.message) {
      accumulator[item.field] = item.message;
    }

    return accumulator;
  }, {});
}
