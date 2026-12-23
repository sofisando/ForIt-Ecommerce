import { describe, expect, it } from "vitest";
import {
  NEXT_ORDER_STATES,
  ORDER_STATE_LABELS,
  isOrderState,
} from "./order-status";

describe("estados de pedido", () => {
  it("reconoce solo estados válidos del contrato", () => {
    expect(isOrderState("PENDING")).toBe(true);
    expect(isOrderState("ACCEPTED")).toBe(true);
    expect(isOrderState("ACEPTED")).toBe(false);
    expect(isOrderState("OTRO")).toBe(false);
  });

  it("define etiquetas para todos los estados", () => {
    expect(ORDER_STATE_LABELS.PENDING).toBe("Pendiente");
    expect(ORDER_STATE_LABELS.ACCEPTED).toBe("Aceptado");
    expect(ORDER_STATE_LABELS.READY).toBe("Listo");
    expect(ORDER_STATE_LABELS.DELIVERED).toBe("Entregado");
    expect(ORDER_STATE_LABELS.CANCELED).toBe("Cancelado");
  });

  it("refleja transiciones válidas y estados terminales", () => {
    expect(NEXT_ORDER_STATES.PENDING).toEqual(["ACCEPTED", "CANCELED"]);
    expect(NEXT_ORDER_STATES.ACCEPTED).toEqual(["READY", "CANCELED"]);
    expect(NEXT_ORDER_STATES.READY).toEqual(["DELIVERED", "CANCELED"]);
    expect(NEXT_ORDER_STATES.DELIVERED).toEqual([]);
    expect(NEXT_ORDER_STATES.CANCELED).toEqual([]);
  });
});
