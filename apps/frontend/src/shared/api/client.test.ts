import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  api,
  getErrorMessage,
  getFieldErrors,
  setUnauthorizedHandler,
} from "./client";

function mockResponse(status: number, body?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
  } as Response;
}

describe("api client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.unstubAllGlobals();
  });

  it("llama al handler de no autorizado ante un 401", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(
      mockResponse(401, { message: "No autorizado" }),
    );

    await expect(api.get("/carts/getByUserId")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      message: "No autorizado",
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("no dispara el redirect global en peticiones con skipAuthRedirect", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(
      mockResponse(401, { message: "Credenciales inválidas" }),
    );

    await expect(
      api.post("/users/login", { email: "a@b.com", password: "x" }, {
        skipAuthRedirect: true,
      }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(handler).not.toHaveBeenCalled();
  });

  it("no desloguea ante un 403", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(
      mockResponse(403, { message: "Prohibido" }),
    );

    await expect(api.get("/admin")).rejects.toMatchObject({ status: 403 });
    expect(handler).not.toHaveBeenCalled();
  });

  it("parsea errores de validación por campo", async () => {
    fetchMock.mockResolvedValue(
      mockResponse(400, {
        message: "Validation error",
        errors: [
          { field: "price", message: "Debe ser mayor a cero" },
          { field: "name", message: "Requerido" },
        ],
      }),
    );

    let caught: unknown;

    try {
      await api.post("/products/create", {});
    } catch (error) {
      caught = error;
    }

    expect(getFieldErrors(caught)).toEqual({
      price: "Debe ser mayor a cero",
      name: "Requerido",
    });
    expect(getErrorMessage(caught)).toBe("Validation error");
  });

  it("devuelve null cuando la respuesta 204 no tiene body", async () => {
    fetchMock.mockResolvedValue(mockResponse(204));

    await expect(api.delete("/products/delete/1")).resolves.toBeNull();
  });

  it("envía FormData como multipart sin Content-Type JSON", async () => {
    fetchMock.mockResolvedValue(
      mockResponse(201, {
        url: "https://res.cloudinary.com/demo/img.jpg",
        publicId: "forit/products/img",
      }),
    );
    const formData = new FormData();
    formData.append(
      "image",
      new File(["fake-jpeg"], "foto.jpg", { type: "image/jpeg" }),
    );

    await expect(
      api.postForm("/uploads/images", formData),
    ).resolves.toEqual({
      url: "https://res.cloudinary.com/demo/img.jpg",
      publicId: "forit/products/img",
    });

    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(init?.body).toBe(formData);
    expect(init?.method).toBe("POST");
    expect(
      (init?.headers as Record<string, string> | undefined)?.["Content-Type"],
    ).toBeUndefined();
  });
});
