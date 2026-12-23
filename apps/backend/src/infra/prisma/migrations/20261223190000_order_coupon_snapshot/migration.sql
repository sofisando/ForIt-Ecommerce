-- AlterTable Order: snapshot of the applied coupon at checkout
ALTER TABLE "Order" ADD COLUMN "couponSnapshot" JSONB;
