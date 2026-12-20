//Denifición de endopoints
//Este archivo SOLO conecta rutas con controllers

import { Router } from "express";
import { UserRole } from "@forit/domain";
import { changePasswordController, createUserController, deleteUserController, getMeController, getUserByIdController, getUserController, loginUserController, logoutUserController, updateUserController } from "../controllers/user.controller.js";
import { authMiddleware, requireRole } from "@presentation/controllers/middleware/index.js";

const router = Router();

router.post("/register", createUserController);
router.post("/login", loginUserController);
router.post("/logout", logoutUserController);

//protegidas
router.get("/me", authMiddleware, getMeController);
router.get("/", authMiddleware, requireRole(UserRole.ADMIN), getUserController);
router.get("/getById/:id", authMiddleware, requireRole(UserRole.ADMIN), getUserByIdController);
router.delete("/delete/:id", authMiddleware, requireRole(UserRole.ADMIN), deleteUserController);
router.patch("/update/:id", authMiddleware, updateUserController);
router.patch("/changePassword", authMiddleware, changePasswordController)

export default router;
