//Denifición de endopoints
//Este archivo SOLO conecta rutas con controllers

import { Router } from "express";
import { UserRole } from "@forit/domain";
import { createCategoryController, deleteCategoryController, getCategoryByIdController, getCategoryController, updateCategoryController } from "../controllers/category.controller.js";
import { authMiddleware, requireRole } from "@presentation/controllers/middleware/index.js";

const router = Router();

router.get("/", getCategoryController);
router.get("/getById/:id", getCategoryByIdController);

//protected
router.post("/create", authMiddleware, requireRole(UserRole.ADMIN), createCategoryController);
router.delete("/delete/:id", authMiddleware, requireRole(UserRole.ADMIN), deleteCategoryController);
router.patch("/update/:id", authMiddleware, requireRole(UserRole.ADMIN), updateCategoryController);

export default router;
