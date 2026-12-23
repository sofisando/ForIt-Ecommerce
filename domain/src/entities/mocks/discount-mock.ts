import { faker } from "@faker-js/faker";
import { Discount, DiscountType, type DiscountParams } from "../discount.js";

export function discountMock(opts: Partial<DiscountParams> = {}): Discount {
  const value = opts.value ?? faker.number.int({ min: 1, max: 99 });

  return new Discount({
    id: opts.id ?? crypto.randomUUID(),
    name: opts.name ?? faker.internet.domainWord(),
    type: opts.type ?? faker.helpers.arrayElement(Object.values(DiscountType)),
    value,
    code: opts.code ?? null,
    productsApplied: opts.productsApplied ?? [faker.string.uuid()],
    categoriesApplied: opts.categoriesApplied ?? [],
    active: opts.active ?? true,
    dateFrom: opts.dateFrom ?? faker.date.past(),
    dateTo: opts.dateTo ?? faker.date.future(),
  });
}
