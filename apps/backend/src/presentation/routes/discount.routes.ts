// Definición de endpoints
// Este archivo SOLO conecta rutas con controllers

import { Router } from "express";
import { UserRole } from "@forit/domain";
import {
  authMiddleware,
  requireRole,
} from "@presentation/controllers/middleware/index.js";
import {
  createDiscountController,
  deleteDiscountController,
  getDiscountByIdController,
  getDiscountsController,
  getPublicCouponsController,
  getPublicOffersController,
  updateDiscountController,
} from "@presentation/controllers/discount.controller.js";

const router = Router();

// public
router.get("/offers", getPublicOffersController);
router.get("/coupons", getPublicCouponsController);

// protected (ADMIN)
router.get(
  "/",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  getDiscountsController,
);
router.get(
  "/getById/:id",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  getDiscountByIdController,
);
router.post(
  "/create",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  createDiscountController,
);
router.patch(
  "/update/:id",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  updateDiscountController,
);
router.delete(
  "/delete/:id",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  deleteDiscountController,
);

export default router;
