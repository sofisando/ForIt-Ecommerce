//Denifición de endopoints
//Este archivo SOLO conecta rutas con controllers

import { Router } from "express";
import { UserRole } from "@forit/domain";
import { createProductController, deleteProductController, getBestSellersController, getProductByIdController, getProductsController, updateProductController } from "../controllers/product.controller.js";
import { authMiddleware, requireRole } from "@presentation/controllers/middleware/index.js";

const router = Router();

router.get("/", getProductsController);
router.get("/best-sellers", getBestSellersController);
router.get("/getById/:id", getProductByIdController);

//protected
router.post("/create", authMiddleware, requireRole(UserRole.ADMIN), createProductController);
router.delete("/delete/:id", authMiddleware, requireRole(UserRole.ADMIN), deleteProductController);
router.patch("/update/:id", authMiddleware, requireRole(UserRole.ADMIN), updateProductController);

export default router;
