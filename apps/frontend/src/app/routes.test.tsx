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

const VARIANT_PRODUCT = {
  id: "p-var",
  name: "Remera Demo",
  description: "Remera con opciones.",
  imageUrl: "https://cdn.test/base.jpg",
  price: 100,
  finalPrice: 100,
  discount: null,
  stock: 7,
  categoryId: "c1",
  variants: [
    {
      id: "v-s",
      name: "Talle S",
      price: null,
      effectivePrice: 100,
      finalPrice: 100,
      discount: null,
      stock: 3,
      imageUrl: null,
    },
    {
      id: "v-m",
      name: "Talle M",
      price: 140,
      effectivePrice: 140,
      finalPrice: 140,
      discount: null,
      stock: 4,
      imageUrl: "https://cdn.test/talle-m.jpg",
    },
  ],
};

const FAVORITE_PRODUCT = {
  id: "p-fav",
  name: "Producto Favorito",
  description: "Guardado por el cliente.",
  imageUrl: "",
  price: 100,
  finalPrice: 100,
  discount: null,
  stock: 3,
  categoryId: "c1",
};

const OFFER_PRODUCT = {
  id: "p-offer",
  name: "Zapatillas Oferta",
  description: "Producto con descuento.",
  imageUrl: "",
  price: 200,
  finalPrice: 160,
  discount: {
    id: "discount-1",
    name: "Promo 20%",
    type: "PERCENTAGE" as const,
    value: 20,
  },
  stock: 5,
  categoryId: "c1",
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
  categories?: unknown;
  products?: unknown;
  bestSellers?: unknown;
}

function setupFetch({
  me,
  loginAs,
  categories,
  products,
  bestSellers,
}: MockOptions) {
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
    if (path.endsWith("/carts/create") && method === "POST") {
      return json(409, { message: "Cart already exists" });
    }
    if (path.endsWith("/carts/addItem") && method === "POST") {
      return json(200, {
        id: "cart-1",
        userId: CLIENT.id,
        totalItems: 1,
        subtotal: 140,
        offerDiscount: 0,
        couponDiscount: 0,
        discountTotal: 0,
        total: 140,
        couponCode: null,
        coupon: null,
        items: [],
        createdAt: "2026-12-23T12:00:00.000Z",
        updatedAt: "2026-12-23T12:00:00.000Z",
      });
    }
    if (path.endsWith("/products/getById/p-var")) {
      return json(200, VARIANT_PRODUCT);
    }
    if (path.endsWith("/products/create") && method === "POST") {
      return json(201, VARIANT_PRODUCT);
    }
    if (path.endsWith("/products/update/p-var") && method === "PATCH") {
      return json(200, VARIANT_PRODUCT);
    }
    if (path.endsWith("/uploads/images") && method === "POST") {
      return json(201, {
        url: "https://cdn.test/uploaded.jpg",
        publicId: "forit/products/uploaded",
      });
    }
    if (path.endsWith("/uploads/images") && method === "DELETE") {
      return json(204);
    }
    if (path.endsWith("/favorites") && method === "GET") {
      return json(200, { items: [FAVORITE_PRODUCT], total: 1 });
    }
    if (path.includes("/favorites/") && method === "DELETE") {
      return json(204);
    }
    if (path.includes("/favorites/") && method === "POST") {
      return json(201, {
        productId: FAVORITE_PRODUCT.id,
        createdAt: "2026-12-23T12:00:00.000Z",
      });
    }
    if (path.endsWith("/products/best-sellers")) {
      return json(200, { items: bestSellers ?? [] });
    }
    if (path.endsWith("/products")) {
      return json(200, products ?? emptyPage());
    }
    if (path.endsWith("/categories")) {
      return json(200, categories ?? emptyPage(100));
    }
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

  it("CLIENT puede ver y quitar un favorito", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    renderAt("/favoritos");

    expect(
      await screen.findByRole("heading", { name: /mis favoritos/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Producto Favorito"),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: /quitar producto favorito de favoritos/i,
      }),
    );

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).includes("/favorites/p-fav") &&
            init?.method === "DELETE",
        ),
      ).toBe(true),
    );
  });

  it("ADMIN en /favoritos es redirigido a /admin", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    const router = renderAt("/favoritos");

    expect(
      await screen.findByRole("heading", {
        name: /panel de administración/i,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin");
  });

  it("muestra carruseles en el home y filtro lateral en resultados", async () => {
    fetchMock.mockImplementation(
      setupFetch({
        me: { status: 401 },
        categories: {
          items: [
            { id: "c1", name: "Ropa" },
            { id: "c2", name: "Calzado" },
          ],
          total: 2,
          page: 1,
          limit: 100,
        },
        products: {
          items: [OFFER_PRODUCT],
          total: 1,
          page: 1,
          limit: 100,
        },
        bestSellers: [OFFER_PRODUCT],
      }),
    );
    const router = renderAt("/");

    expect(
      await screen.findByRole("heading", { name: "Lo más vendido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Ofertas" }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link")
        .some((link) => link.getAttribute("href") === "/?cat=c1#catalogo"),
    ).toBe(true);
    expect(
      screen.queryByRole("heading", { name: "Catálogo" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Precio mínimo")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Todas$/i }),
    ).not.toBeInTheDocument();

    await router.navigate("/?cat=c1#catalogo");

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Lo más vendido" }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { level: 1, name: "Ropa" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Buscar productos"),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Precio mínimo")).toBeInTheDocument();
    expect(screen.getByLabelText("Precio máximo")).toBeInTheDocument();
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

  it("ADMIN ve las ayudas contextuales en el formulario de descuento", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: ADMIN } }),
    );
    renderAt("/admin/descuentos/nuevo");

    expect(
      await screen.findByRole("button", {
        name: "Más información sobre Código de cupón",
      }),
    ).toHaveAttribute("aria-describedby", "discount-code-info");
    expect(
      screen.getByRole("button", { name: "Más información sobre Tipo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Más información sobre Porcentaje (%)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Más información sobre Nombre" }),
    ).not.toBeInTheDocument();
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

  it("CLIENT elige una variante en el detalle y la envía al carrito", async () => {
    fetchMock.mockImplementation(
      setupFetch({ me: { status: 200, body: CLIENT } }),
    );
    renderAt("/productos/p-var");

    expect(
      await screen.findByRole("heading", { name: "Remera Demo" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Stock disponible: 3/)).toBeInTheDocument();
    expect(screen.getByText(/100,00/, { selector: "p" })).toBeInTheDocument();
    expect(
      screen.getByAltText("Remera Demo"),
    ).toHaveAttribute("src", "https://cdn.test/base.jpg");

    fireEvent.click(screen.getByRole("radio", { name: /Talle M/ }));

    expect(await screen.findByText(/Stock disponible: 4/)).toBeInTheDocument();
    expect(screen.getByText(/140,00/, { selector: "p" })).toBeInTheDocument();
    expect(
      screen.getByAltText("Remera Demo - Talle M"),
    ).toHaveAttribute("src", "https://cdn.test/talle-m.jpg");

    fireEvent.click(
      screen.getByRole("button", { name: /agregar al carrito/i }),
    );

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/carts/addItem") &&
            init?.method === "POST" &&
            String(init.body).includes('"variantId":"v-m"'),
        ),
      ).toBe(true),
    );
  });

  it("ADMIN crea un producto con opciones desde el formulario", async () => {
    fetchMock.mockImplementation(
      setupFetch({
        me: { status: 200, body: ADMIN },
        categories: {
          items: [{ id: "c1", name: "Ropa" }],
          total: 1,
          page: 1,
          limit: 100,
        },
      }),
    );
    const router = renderAt("/admin/productos/nuevo");

    const nameInput = await screen.findByLabelText(/^Nombre/);
    expect(
      screen.queryByLabelText(/URL manual/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Más información sobre Precio" }),
    ).toHaveAttribute("aria-describedby", "product-price-info");
    fireEvent.change(nameInput, { target: { value: "Remera" } });
    fireEvent.change(
      screen.getByLabelText(/^Precio/, { selector: "#product-price" }),
      { target: { value: "100" } },
    );
    fireEvent.change(
      screen.getByLabelText(/^Stock/, { selector: "#product-stock" }),
      { target: { value: "0" } },
    );
    await screen.findByRole("option", { name: "Ropa" });
    fireEvent.change(screen.getByLabelText(/^Categoría/), {
      target: { value: "c1" },
    });
    fireEvent.change(screen.getByLabelText(/^Descripción/), {
      target: { value: "Remera de algodón" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /agregar opción/i }),
    );
    fireEvent.change(screen.getByLabelText(/^Nombre de la opción/), {
      target: { value: "Talle M" },
    });
    expect(
      screen.getByRole("button", {
        name: "Más información sobre Precio propio",
      }),
    ).toHaveAttribute("aria-describedby", "variant-price-0-info");
    expect(
      screen.getByText(/reemplaza al precio base para esta opción/i),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Precio propio/), {
      target: { value: "140" },
    });
    fireEvent.change(
      screen.getByLabelText(/^Stock/, { selector: "#variant-stock-0" }),
      { target: { value: "4" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: /crear producto/i }),
    );

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/products/create") &&
            init?.method === "POST",
        ),
      ).toBe(true),
    );

    const createCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/products/create") && init?.method === "POST",
    );
    const body = JSON.parse(String(createCall?.[1]?.body)) as {
      variants: {
        name: string;
        price: number | null;
        stock: number;
        imageUrl: string;
      }[];
    };
    expect(body.variants).toEqual([
      { name: "Talle M", price: 140, stock: 4, imageUrl: "" },
    ]);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/admin/productos"),
    );
  });

  it("ADMIN edita un producto conservando los ids de sus opciones", async () => {
    fetchMock.mockImplementation(
      setupFetch({
        me: { status: 200, body: ADMIN },
        categories: {
          items: [{ id: "c1", name: "Ropa" }],
          total: 1,
          page: 1,
          limit: 100,
        },
      }),
    );
    const router = renderAt("/admin/productos/p-var/editar");

    expect(
      await screen.findByRole("heading", { name: "Editar producto" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText(/^Nombre/, { selector: "#product-name" })).toHaveValue(
        "Remera Demo",
      ),
    );
    expect(screen.getAllByLabelText(/^Nombre de la opción/)).toHaveLength(2);
    expect(screen.getAllByLabelText(/^Nombre de la opción/)[0]).toHaveValue(
      "Talle S",
    );
    expect(screen.getAllByLabelText(/^Precio propio/)[0]).toHaveValue("");
    expect(screen.getAllByLabelText(/^Precio propio/)[1]).toHaveValue("140");

    fireEvent.click(
      screen.getByRole("button", { name: /guardar cambios/i }),
    );

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/products/update/p-var") &&
            init?.method === "PATCH",
        ),
      ).toBe(true),
    );

    const updateCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/products/update/p-var") &&
        init?.method === "PATCH",
    );
    const body = JSON.parse(String(updateCall?.[1]?.body)) as {
      variants: {
        id?: string;
        name: string;
        price: number | null;
        stock: number;
        imageUrl: string;
      }[];
    };
    expect(body.variants).toEqual([
      { id: "v-s", name: "Talle S", price: null, stock: 3, imageUrl: "" },
      {
        id: "v-m",
        name: "Talle M",
        price: 140,
        stock: 4,
        imageUrl: "https://cdn.test/talle-m.jpg",
      },
    ]);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/admin/productos"),
    );
  });

  it("ADMIN sube una imagen de opción y la envía al crear el producto", async () => {
    fetchMock.mockImplementation(
      setupFetch({
        me: { status: 200, body: ADMIN },
        categories: {
          items: [{ id: "c1", name: "Ropa" }],
          total: 1,
          page: 1,
          limit: 100,
        },
      }),
    );
    renderAt("/admin/productos/nuevo");

    await screen.findByLabelText(/^Nombre/);
    fireEvent.change(screen.getByLabelText(/^Nombre/), {
      target: { value: "Remera" },
    });
    fireEvent.change(
      screen.getByLabelText(/^Precio/, { selector: "#product-price" }),
      { target: { value: "100" } },
    );
    fireEvent.change(
      screen.getByLabelText(/^Stock/, { selector: "#product-stock" }),
      { target: { value: "0" } },
    );
    await screen.findByRole("option", { name: "Ropa" });
    fireEvent.change(screen.getByLabelText(/^Categoría/), {
      target: { value: "c1" },
    });
    fireEvent.change(screen.getByLabelText(/^Descripción/), {
      target: { value: "Remera de algodón" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /agregar opción/i }),
    );
    fireEvent.change(screen.getByLabelText(/^Nombre de la opción/), {
      target: { value: "Talle M" },
    });
    fireEvent.change(screen.getByLabelText(/^Precio propio/), {
      target: { value: "140" },
    });
    fireEvent.change(
      screen.getByLabelText(/^Stock/, { selector: "#variant-stock-0" }),
      { target: { value: "4" } },
    );

    const fileInput = screen.getByLabelText(/^Imagen de la opción/, {
      selector: "#variant-image-upload-0",
    });
    fireEvent.change(fileInput, {
      target: {
        files: [new File(["fake-jpeg"], "opcion.jpg", { type: "image/jpeg" })],
      },
    });

    expect(
      await screen.findByAltText("Vista previa de la opción 1"),
    ).toHaveAttribute("src", "https://cdn.test/uploaded.jpg");

    fireEvent.click(
      screen.getByRole("button", { name: /crear producto/i }),
    );

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith("/products/create") &&
            init?.method === "POST",
        ),
      ).toBe(true),
    );

    const createCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith("/products/create") && init?.method === "POST",
    );
    const body = JSON.parse(String(createCall?.[1]?.body)) as {
      variants: {
        name: string;
        price: number | null;
        stock: number;
        imageUrl: string;
        imagePublicId?: string;
      }[];
    };
    expect(body.variants).toEqual([
      {
        name: "Talle M",
        price: 140,
        stock: 4,
        imageUrl: "https://cdn.test/uploaded.jpg",
        imagePublicId: "forit/products/uploaded",
      },
    ]);
  });

  it("ADMIN libera la imagen subida si abandona el formulario", async () => {
    fetchMock.mockImplementation(
      setupFetch({
        me: { status: 200, body: ADMIN },
        categories: {
          items: [{ id: "c1", name: "Ropa" }],
          total: 1,
          page: 1,
          limit: 100,
        },
      }),
    );
    renderAt("/admin/productos/nuevo");

    await screen.findByLabelText(/^Nombre/);
    fireEvent.click(
      screen.getByRole("button", { name: /agregar opción/i }),
    );

    const fileInput = screen.getByLabelText(/^Imagen de la opción/, {
      selector: "#variant-image-upload-0",
    });
    fireEvent.change(fileInput, {
      target: {
        files: [new File(["fake-jpeg"], "opcion.jpg", { type: "image/jpeg" })],
      },
    });

    expect(
      await screen.findByAltText("Vista previa de la opción 1"),
    ).toHaveAttribute("src", "https://cdn.test/uploaded.jpg");

    fireEvent.click(screen.getByRole("link", { name: /cancelar/i }));

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).includes(
              "/uploads/images?publicId=forit%2Fproducts%2Fuploaded",
            ) && init?.method === "DELETE",
        ),
      ).toBe(true),
    );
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
