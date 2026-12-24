import { Request, Response } from "express";
import {
  cartRepository,
  discountRepository,
  productRepository,
  variantRepository,
} from "@infra/container/repositories.js";
import { CartMapper } from "@infra/mappers/cart.mapper.js";
import {
  addItemToCart,
  applyCoupon,
  clearCart,
  createCart,
  getCartByUserId,
  getCarts,
  removeCartItem,
  removeCouponFromCart,
  updateCartItemQuantity,
} from "@app/use-cases/index.js";
import {
  addItemToCartSchema,
  applyCouponSchema,
  getCartsQuerySchema,
  removeCartItemParamSchema,
  removeCartItemQuerySchema,
  updateCartItemSchema,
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

  const cart = await getCartByUserId(
    {
      cartRepository,
      productRepository,
      discountRepository,
      variantRepository,
    },
    { actor },
  );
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

export const addItemToCartController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = addItemToCartSchema.parse(req.body);

  const cart = await addItemToCart(
    {
      cartRepository,
      productRepository,
      discountRepository,
      variantRepository,
    },
    { actor, dto },
  );

  res.status(200).json(cart);
};

export const updateCartItemController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = updateCartItemSchema.parse(req.body);

  const cart = await updateCartItemQuantity(
    {
      cartRepository,
      productRepository,
      discountRepository,
      variantRepository,
    },
    { actor, dto },
  );

  res.status(200).json(cart);
};

export const removeCartItemController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { productId } = removeCartItemParamSchema.parse(req.params);
  const { variantId } = removeCartItemQuerySchema.parse(req.query);

  const cart = await removeCartItem(
    {
      cartRepository,
      productRepository,
      discountRepository,
      variantRepository,
    },
    { actor, dto: { productId, variantId } },
  );

  res.status(200).json(cart);
};

export const clearCartController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const cart = await clearCart(
    {
      cartRepository,
      productRepository,
      discountRepository,
      variantRepository,
    },
    { actor },
  );

  res.status(200).json(cart);
};

export const applyCouponController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = applyCouponSchema.parse(req.body);
  const cart = await applyCoupon(
    {
      cartRepository,
      productRepository,
      discountRepository,
      variantRepository,
    },
    { actor, dto },
  );

  res.status(200).json(cart);
};

export const removeCouponController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const cart = await removeCouponFromCart(
    {
      cartRepository,
      productRepository,
      discountRepository,
      variantRepository,
    },
    { actor },
  );

  res.status(200).json(cart);
};
