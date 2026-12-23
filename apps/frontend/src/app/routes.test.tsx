import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "./routes";

const CLIENT = {
  id: "u-client",
  name: "Cliente Demo",
  email: "cliente@tienda.local",
  role: "CLIENT" as const,
};

const ADMIN = {
  id: "u-admin",
  name: "Admin Demo",
  email: "admin@tienda.local",
  role: "ADMIN" as const,
};

const ORDER = {
  id: "order-12345678",
  userId: CLIENT.id,
  customerName: CLIENT.name,
  customerEmail: CLIENT.email,
  state: "PENDING" as const,
  subtotal: 1299.99,
  offerDiscount: 0,
  couponDiscount: 0,
  discountTotal: 0,
  couponCode: null,
  coupon: null,
  total: 1299.99,
  date: "2026-12-23T12:00:00.000Z",
  items: [
    {
      productId: "p1",
      name: "Producto Demo",
      imageUrl: "",
      unitPrice: 1299.99,
      originalUnitPrice: 1299.99,
      discount: 0,
      discountApplied: null,
      quantity: 1,
      subtotal: 1299.99,
    },
  ],
};

function json(status: number, body?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
  } as Response;
}

function emptyPage(limit = 10) {
  return { items: [], total: 0, page: 1, limit };
}

interface MockOptions {
  me: { status: number; body?: unknown };
  loginAs?: typeof ADMIN | typeof CLIENT;
}

function setupFetch({ me, loginAs }: MockOptions) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const path = url.split("?")[0] ?? url;
    const method = init?.method ?? "GET";

    if (path.endsWith("/users/me")) return json(me.status, me.body);
    if (path.endsWith("/users/login") && method === "POST") {
      return json(201, { token: "fake-token", user: loginAs ?? CLIENT });
    }
    if (path.endsWith("/users/logout")) {
      return json(200, { message: "Sesión cerrada" });
    }
    if (path.endsWith("/carts/getByUserId")) {
      return json(404, { message: "Cart not found" });
    }
    if (path.endsWith("/products")) return json(200, emptyPage());
    if (path.endsWith("/categories")) return json(200, emptyPage(100));
    if (
      path.endsWith("/discounts/offers") ||
      path.endsWith("/discounts/coupons")
    ) {
      return json(200, emptyPage(30));
    }
    if (path.endsWith("/discounts")) return json(200, emptyPage(10));
    if (path.includes("/orders/updateState/") && method === "PATCH") {
      const body =
        typeof init?.body === "string"
          ? (JSON.parse(init.body) as { state?: string })
          : {};
      return json(200, { ...ORDER, state: body.state ?? ORDER.state });
    }
    if (path.includes("/orders/getById/")) {
      return json(200, ORDER);
    }
    if (path.endsWith("/orders/myOrders") || path.endsWith("/orders")) {
      return json(200, emptyPage());
    }

    return json(404, { message: "Not found" });
  });
}

function renderAt(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(routes, {
    initialEntries: [initialPath],
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}

describe("rutas y control de acceso", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("anónimo en ruta protegida va a /login con from", async () => {
    fetchMock.mockImplementation(setupFetch({ me: { status: 401 } }));
    const router = renderAt("/carrito");

    expect(
      await screen.findByRole("heading", { name: /ingresá a tu cuenta/i }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.location.search).toBe("?from=%2Fcarrito");
  });

  it("CLIENT en /admin termina en /sin-permiso", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    const router = renderAt("/admin");

    expect(
      await screen.findByRole("heading", {
        name: /no tenés permiso para entrar acá/i,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/sin-permiso");
  });

  it("ADMIN en /carrito es redirigido a /admin", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    const router = renderAt("/carrito");

    expect(
      await screen.findByRole("heading", {
        name: /panel de administración/i,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin");
  });

  it("ADMIN en /mi-cuenta es redirigido a /admin", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    const router = renderAt("/mi-cuenta");

    expect(
      await screen.findByRole("heading", {
        name: /panel de administración/i,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin");
  });

  it("CLIENT puede ver su carrito vacío y su cuenta", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    const router = renderAt("/carrito");

    expect(
      await screen.findByRole("heading", { name: /tu carrito está vacío/i }),
    ).toBeInTheDocument();

    await router.navigate("/mi-cuenta");

    expect(
      await screen.findByRole("heading", { name: /mi cuenta/i }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("Cliente Demo")).toBeInTheDocument();
  });

  it("CLIENT puede ver sus pedidos", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    renderAt("/mis-pedidos");

    expect(
      await screen.findByRole("heading", { name: /mis pedidos/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /todavía no tenés pedidos/i }),
    ).toBeInTheDocument();
  });

  it("ADMIN puede ver la lista de pedidos", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    renderAt("/admin/pedidos");

    expect(
      await screen.findByRole("heading", { name: /^pedidos$/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /todavía no hay pedidos/i }),
    ).toBeInTheDocument();
  });

  it("CLIENT en /admin/pedidos va a /sin-permiso", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    const router = renderAt("/admin/pedidos");

    expect(
      await screen.findByRole("heading", {
        name: /no tenés permiso para entrar acá/i,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/sin-permiso");
  });

  it("CLIENT puede ver el detalle de su pedido", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    renderAt(`/mis-pedidos/${ORDER.id}`);

    expect(
      await screen.findByRole("heading", { name: /pedido #order-12/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Producto Demo")).toBeInTheDocument();
    expect(screen.getByText(/volver a mis pedidos/i)).toBeInTheDocument();
  });

  it("ADMIN puede ver el detalle de un pedido", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    renderAt(`/admin/pedidos/${ORDER.id}`);

    expect(
      await screen.findByRole("heading", { name: /pedido #order-12/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Cliente Demo")).toBeInTheDocument();
    expect(screen.getByText("cliente@tienda.local")).toBeInTheDocument();
    expect(screen.getByText("Producto Demo")).toBeInTheDocument();
  });

  it("CLIENT en /admin/pedidos/:id va a /sin-permiso", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    const router = renderAt(`/admin/pedidos/${ORDER.id}`);

    expect(
      await screen.findByRole("heading", {
        name: /no tenés permiso para entrar acá/i,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/sin-permiso");
  });

  it("ADMIN debe confirmar antes de cancelar un pedido", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    renderAt(`/admin/pedidos/${ORDER.id}`);

    const select = await screen.findByLabelText(
      `Cambiar estado del pedido ${ORDER.id}`,
    );
    const patchCalls = () =>
      fetchMock.mock.calls.filter(
        ([, init]) => init?.method === "PATCH",
      );

    fireEvent.change(select, { target: { value: "CANCELED" } });

    expect(
      screen.getByRole("heading", { name: /¿cancelar el pedido\?/i }),
    ).toBeInTheDocument();
    expect(patchCalls()).toHaveLength(0);

    fireEvent.click(
      screen.getByRole("button", { name: /sí, cancelar pedido/i }),
    );

    await waitFor(() => expect(patchCalls()).toHaveLength(1));
    expect(String(patchCalls()[0]?.[0])).toContain(
      `/orders/updateState/${ORDER.id}`,
    );
  });

  it("un 500 en /users/me muestra error con reintento y no redirige", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 500, body: { message: "Error" } } }),
    );
    const router = renderAt("/carrito");

    expect(
      await screen.findByText(/no pudimos verificar tu sesión/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /reintentar/i }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/carrito");
  });

  it("ADMIN que inicia sesión en /login va directo a /admin", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 401 }, loginAs: ADMIN }),
    );
    const router = renderAt("/login");

    const email = await screen.findByRole("textbox", { name: /email/i });
    fireEvent.change(email, {
      target: { value: "admin@tienda.local" },
    });
    fireEvent.change(screen.getByLabelText(/contraseña/i), {
      target: { value: "secreta123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /ingresar/i }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/admin");
    });

    expect(
      await screen.findByRole("heading", {
        name: /panel de administración/i,
      }),
    ).toBeInTheDocument();
  });

  it("Ofertas y Cupones muestran datos reales o su estado vacío", async () => {
    fetchMock.mockImplementation(setupFetch({ me: { status: 401 } }));
    const router = renderAt("/ofertas");

    expect(
      await screen.findByRole("heading", { name: /^ofertas$/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /no hay ofertas activas/i }),
    ).toBeInTheDocument();

    await router.navigate("/cupones");

    expect(
      await screen.findByRole("heading", { name: /^cupones$/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: /no hay cupones disponibles/i,
      }),
    ).toBeInTheDocument();
  });

  it("ADMIN puede ver la lista de descuentos", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    renderAt("/admin/descuentos");

    expect(
      await screen.findByRole("heading", { name: /descuentos y cupones/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        name: /todavía no hay descuentos/i,
      }),
    ).toBeInTheDocument();
  });

  it("CLIENT en /admin/descuentos va a /sin-permiso", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    const router = renderAt("/admin/descuentos");

    expect(
      await screen.findByRole("heading", {
        name: /no tenés permiso para entrar acá/i,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/sin-permiso");
  });

  it("una ruta inexistente muestra 404", async () => {
    fetchMock.mockImplementation(setupFetch({ me: { status: 401 } }));
    renderAt("/ruta-que-no-existe");

    expect(
      await screen.findByRole("heading", {
        name: /no encontramos esta página/i,
      }),
    ).toBeInTheDocument();
  });
});
