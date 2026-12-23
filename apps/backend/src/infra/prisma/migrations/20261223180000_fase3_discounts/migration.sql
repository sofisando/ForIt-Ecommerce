-- AlterTable Discount: decimal value, optional coupon code, default active
ALTER TABLE "Discount" ALTER COLUMN "value" TYPE DECIMAL(10,2) USING "value"::numeric(10,2);
ALTER TABLE "Discount" ALTER COLUMN "active" SET DEFAULT true;
ALTER TABLE "Discount" ADD COLUMN "code" TEXT;
CREATE UNIQUE INDEX "Discount_code_key" ON "Discount"("code");
CREATE INDEX "Discount_active_dateFrom_dateTo_idx" ON "Discount"("active", "dateFrom", "dateTo");

-- AlterTable Cart: active coupon code
ALTER TABLE "Cart" ADD COLUMN "couponCode" TEXT;

-- AlterTable Order: discount breakdown and coupon snapshot
ALTER TABLE "Order" ADD COLUMN "subtotal" DECIMAL(10,2);
ALTER TABLE "Order" ADD COLUMN "offerDiscount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "couponDiscount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "couponCode" TEXT;
UPDATE "Order" SET "subtotal" = "total" WHERE "subtotal" IS NULL;
ALTER TABLE "Order" ALTER COLUMN "subtotal" SET NOT NULL;
