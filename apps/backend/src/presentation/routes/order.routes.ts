// Definición de endpoints
// Este archivo SOLO conecta rutas con controllers

import { Router } from "express";
import { UserRole } from "@forit/domain";
import {
  authMiddleware,
  requireRole,
} from "@presentation/controllers/middleware/index.js";
import {
  checkoutController,
  getMyOrdersController,
  getOrderByIdController,
  getOrdersController,
  updateOrderStateController,
} from "@presentation/controllers/order.controller.js";

const router = Router();

router.post(
  "/checkout",
  authMiddleware,
  requireRole(UserRole.CLIENT),
  checkoutController,
);
router.get(
  "/myOrders",
  authMiddleware,
  requireRole(UserRole.CLIENT),
  getMyOrdersController,
);
router.get(
  "/",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  getOrdersController,
);
router.get("/getById/:id", authMiddleware, getOrderByIdController);
router.patch(
  "/updateState/:id",
  authMiddleware,
  requireRole(UserRole.ADMIN),
  updateOrderStateController,
);

export default router;
