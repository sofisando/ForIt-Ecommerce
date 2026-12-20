import { Request, Response } from "express";
import {
  cartRepository,
  productRepository,
} from "@infra/container/repositories.js";
import { CartMapper } from "@infra/mappers/cart.mapper.js";
import { addItemToCart, createCart, getCartByUserId, getCarts } from "@app/use-cases/index.js";
import {
  addItemToCartSchema,
  getCartsQuerySchema,
} from "@presentation/validation/index.js";

// --------------------------- # protected endpoints # ------------------------------

export const getCartsController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = getCartsQuerySchema.parse(req.query);

  const result = await getCarts(
    {
      cartRepository,
    },
    { actor, dto },
  );

  res.status(200).json({
    ...result,
    items: result.items.map(CartMapper.toSummaryDTO),
  });
};

export const getCartByUserIdController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const cart = await getCartByUserId({ cartRepository, productRepository }, { actor });
  res.status(200).json(cart);
};

export const createCartController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const cart = await createCart(
    {
      cartRepository,
    },
    { actor },
  );

  res.status(201).json(CartMapper.toSummaryDTO(cart));
};

// export const deleteProductController = async (req: Request, res: Response) => {
//   const actor = req.user;

//   if (!actor) {
//     return res.status(401).json({
//       message: "Unauthorized - token not found",
//     });
//   }
//   if (!req.params.id) {
//     return res.status(400).json({ message: "Id is required" });
//   }
//   const dto: DeleteProductDTO = {
//     id: String(req.params.id),
//   };

//   try {
//     await deleteProduct({ cartRepository }, { actor, dto });
//     res.status(204).send();
//   } catch (error: any) {
//     console.error(error);
//     if (error instanceof UnauthorizedError) {
//       return res.status(401).json({ message: "Unauthorized" });
//     }
//     if (error instanceof ProductNotFoundError) {
//       return res.status(404).json({ message: "Product not found" });
//     }
//     res.status(500).json({
//       message: "Error deleting cart",
//     });
//   }
// };

export const addItemToCartController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = addItemToCartSchema.parse(req.body);

  await addItemToCart(
    { cartRepository },
    { actor, dto },
  );
  res.status(204).send();
};
