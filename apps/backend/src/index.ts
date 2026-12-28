import express from "express";
import cookieParser from "cookie-parser";
import productRoutes from "./presentation/routes/product.routes.js";
import categoryRoutes from "./presentation/routes/category.routes.js";
import userRoutes from "./presentation/routes/user.routes.js";
import cartRoutes from "./presentation/routes/cart.routes.js"
import orderRoutes from "./presentation/routes/order.routes.js"
import discountRoutes from "./presentation/routes/discount.routes.js"
import uploadRoutes from "./presentation/routes/upload.routes.js"
import favoriteRoutes from "./presentation/routes/favorite.routes.js"
import { errorHandler } from "./presentation/controllers/middleware/index.js";
import { cleanupAbandonedImages } from "./application/use-cases/index.js";
import { imageUploadRepository } from "./infra/container/repositories.js";
import { imageStorage } from "./infra/container/services.js";

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser());

// 🔥 registrás rutas
app.use("/products", productRoutes); //se crea como blueprint
app.use("/categories", categoryRoutes);
app.use("/users", userRoutes);
app.use('/carts', cartRoutes)
app.use('/orders', orderRoutes)
app.use('/discounts', discountRoutes)
app.use('/uploads', uploadRoutes)
app.use('/favorites', favoriteRoutes)

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use(errorHandler);

app.listen(port, () => {
  console.log(`Servidor backend escuchando en http://localhost:${port}`);

  void cleanupAbandonedImages({ imageStorage, imageUploadRepository }).catch(
    (error) => console.error("Abandoned image cleanup failed:", error),
  );

  const cleanupTimer = setInterval(
    () => {
      void cleanupAbandonedImages({ imageStorage, imageUploadRepository }).catch(
        (error) => console.error("Abandoned image cleanup failed:", error),
      );
    },
    60 * 60 * 1000,
  );
  cleanupTimer.unref();
});

export default app;