import { Router } from "express";
import { UserRole } from "@forit/domain";
import {
  authMiddleware,
  requireRole,
} from "@presentation/controllers/middleware/index.js";
import {
  addFavoriteController,
  getFavoritesController,
  removeFavoriteController,
} from "@presentation/controllers/favorite.controller.js";

const router = Router();

router.get(
  "/",
  authMiddleware,
  requireRole(UserRole.CLIENT),
  getFavoritesController,
);
router.post(
  "/:productId",
  authMiddleware,
  requireRole(UserRole.CLIENT),
  addFavoriteController,
);
router.delete(
  "/:productId",
  authMiddleware,
  requireRole(UserRole.CLIENT),
  removeFavoriteController,
);

export default router;
