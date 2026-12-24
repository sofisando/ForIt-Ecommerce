import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Order } from "@/shared/api/types";
import { OrderItemsList } from "./components/OrderItemsList";
import { OrderTotals } from "./components/OrderTotals";

const order: Order = {
  id: "order-1",
  userId: "user-1",
  customerName: "Cliente",
  customerEmail: "cliente@tienda.local",
  state: "PENDING",
  subtotal: 200,
  offerDiscount: 20,
  couponDiscount: 18,
  discountTotal: 38,
  couponCode: "CUPON10",
  coupon: {
    code: "CUPON10",
    name: "Cupón 10%",
    type: "PERCENTAGE",
    value: 10,
    amount: 18,
  },
  total: 162,
  date: "2026-12-23T12:00:00.000Z",
  items: [
    {
      productId: "p1",
      name: "Producto Demo",
      imageUrl: "",
      unitPrice: 90,
      originalUnitPrice: 100,
      discount: 20,
      discountApplied: {
        id: "offer-1",
        name: "Oferta 10%",
        type: "PERCENTAGE",
        value: 10,
        amount: 20,
      },
      quantity: 2,
      subtotal: 180,
    },
  ],
};

describe("order discount display", () => {
  it("shows item offer snapshots", () => {
    render(<OrderItemsList items={order.items} />);

    expect(screen.getByText("Producto Demo")).toBeInTheDocument();
    expect(screen.getByText(/Oferta 10%: −/)).toBeInTheDocument();
    expect(screen.getByText(/100,00/)).toBeInTheDocument();
    expect(screen.getByText(/90,00/)).toBeInTheDocument();
  });

  it("shows the selected variant snapshot on the item", () => {
    render(
      <OrderItemsList
        items={[
          {
            ...order.items[0]!,
            productId: "p2",
            unitPrice: 140,
            originalUnitPrice: 140,
            subtotal: 280,
            variant: { id: "v-m", name: "Talle M" },
          },
        ]}
      />,
    );

    expect(screen.getByText(/Talle M/)).toBeInTheDocument();
  });

  it("shows offer and coupon discount breakdown from snapshots", () => {
    render(<OrderTotals order={order} />);

    expect(screen.getByText("Subtotal")).toBeInTheDocument();
    expect(screen.getByText(/200,00/)).toBeInTheDocument();
    expect(screen.getByText("Descuento por ofertas")).toBeInTheDocument();
    expect(screen.getByText(/−.*20,00/)).toBeInTheDocument();
    expect(
      screen.getByText(/Cupón CUPON10 · Cupón 10%/),
    ).toBeInTheDocument();
    expect(screen.getByText(/−.*18,00/)).toBeInTheDocument();
    expect(screen.getByText(/162,00/)).toBeInTheDocument();
  });
});
