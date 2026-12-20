//Denifición de endopoints
//Este archivo SOLO conecta rutas con controllers

import { Router } from "express";
import { UserRole } from "@forit/domain";
import { authMiddleware, requireRole } from "@presentation/controllers/middleware/index.js";
import { addItemToCartController, createCartController, getCartByUserIdController, getCartsController } from "@presentation/controllers/cart.controller.js";

const router = Router();

//protected
router.get("/", authMiddleware, requireRole(UserRole.ADMIN), getCartsController);
router.post("/create", authMiddleware, requireRole(UserRole.CLIENT), createCartController);
router.post("/addItem", authMiddleware, requireRole(UserRole.CLIENT), addItemToCartController);
router.get("/getByUserId", authMiddleware, requireRole(UserRole.CLIENT), getCartByUserIdController);

// router.get("/getById/:id", getCartByIdController);
// router.delete("/delete/:id", authMiddleware, deleteCartController);
// router.patch("/update/:id", authMiddleware, updateCartController);

export default router;
