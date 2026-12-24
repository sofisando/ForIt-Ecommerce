import { Request, Response } from "express";
import {
  addFavorite,
  listFavorites,
  removeFavorite,
} from "@app/use-cases/index.js";
import {
  discountRepository,
  favoriteRepository,
  productRepository,
  variantRepository,
} from "@infra/container/repositories.js";
import { FavoriteMapper } from "@infra/mappers/favorite.mapper.js";
import { ProductMapper } from "@infra/mappers/product.mapper.js";
import { favoriteProductParamSchema } from "@presentation/validation/index.js";

export const getFavoritesController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const products = await listFavorites(
    { favoriteRepository, productRepository },
    { actor },
  );

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const productIds = products.map((product) => product.id);
  const variants = await variantRepository.getByProductIds(productIds);
  const variantsByProduct = new Map<string, typeof variants>();

  for (const variant of variants) {
    const list = variantsByProduct.get(variant.productId) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.productId, list);
  }

  const items = products.map((product) =>
    ProductMapper.toResponseDTO(product, {
      variants: variantsByProduct.get(product.id) ?? [],
      discounts,
      now,
    }),
  );

  res.status(200).json({ items, total: items.length });
};

export const addFavoriteController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { productId } = favoriteProductParamSchema.parse(req.params);
  const favorite = await addFavorite(
    { favoriteRepository, productRepository },
    { actor, dto: { productId } },
  );

  res.status(201).json(FavoriteMapper.toResponseDTO(favorite));
};

export const removeFavoriteController = async (
  req: Request,
  res: Response,
) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { productId } = favoriteProductParamSchema.parse(req.params);
  await removeFavorite(
    { favoriteRepository },
    { actor, dto: { productId } },
  );

  res.status(204).send();
};
