//Denifición de endopoints
//Este archivo SOLO conecta rutas con controllers

import { Router } from "express";
import { UserRole } from "@forit/domain";
import { authMiddleware, requireRole } from "@presentation/controllers/middleware/index.js";
import {
  addItemToCartController,
  clearCartController,
  createCartController,
  getCartByUserIdController,
  getCartsController,
  removeCartItemController,
  updateCartItemController,
} from "@presentation/controllers/cart.controller.js";

const router = Router();

//protected
router.get("/", authMiddleware, requireRole(UserRole.ADMIN), getCartsController);
router.post("/create", authMiddleware, requireRole(UserRole.CLIENT), createCartController);
router.post("/addItem", authMiddleware, requireRole(UserRole.CLIENT), addItemToCartController);
router.patch("/updateItem", authMiddleware, requireRole(UserRole.CLIENT), updateCartItemController);
router.delete("/removeItem/:productId", authMiddleware, requireRole(UserRole.CLIENT), removeCartItemController);
router.post("/clear", authMiddleware, requireRole(UserRole.CLIENT), clearCartController);
router.get("/getByUserId", authMiddleware, requireRole(UserRole.CLIENT), getCartByUserIdController);

export default router;
