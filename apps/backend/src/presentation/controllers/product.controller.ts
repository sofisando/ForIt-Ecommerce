import { Request, Response } from "express";
import { findBestOfferForItem } from "@forit/domain";
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "@app/use-cases/index.js";
import {
  discountRepository,
  productRepository,
} from "@infra/container/repositories.js";
import { ProductMapper } from "@infra/mappers/product.mapper.js";
import {
  createProductSchema,
  deleteProductParamSchema,
  getProductByIdParamSchema,
  getProductsQuerySchema,
  updateProductSchema,
} from "@presentation/validation/index.js";

export const getProductsController = async (req: Request, res: Response) => {
  const dto = getProductsQuerySchema.parse(req.query);

  const result = await getProducts(
    {
      productRepository,
    },
    dto,
  );

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);

  res.status(200).json({
    ...result,
    items: result.items.map((product) =>
      ProductMapper.toResponseDTO(
        product,
        findBestOfferForItem({
          discounts,
          productId: product.id,
          categoryId: product.categoryId,
          unitPrice: product.price.toNumber(),
          now,
        }),
      ),
    ),
  });
};

export const getProductByIdController = async (req: Request, res: Response) => {
  const { id } = getProductByIdParamSchema.parse(req.params);

  const product = await getProductById({ productRepository }, { id });

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const bestOffer = findBestOfferForItem({
    discounts,
    productId: product.id,
    categoryId: product.categoryId,
    unitPrice: product.price.toNumber(),
    now,
  });

  res.status(200).json(ProductMapper.toResponseDTO(product, bestOffer));
};

// --------------------------- # protected endpoints # ------------------------------

export const createProductController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = createProductSchema.parse(req.body);

  const product = await createProduct(
    {
      productRepository,
    },
    { actor, dto },
  );

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const bestOffer = findBestOfferForItem({
    discounts,
    productId: product.id,
    categoryId: product.categoryId,
    unitPrice: product.price.toNumber(),
    now,
  });

  res.status(201).json(ProductMapper.toResponseDTO(product, bestOffer));
};

export const deleteProductController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = deleteProductParamSchema.parse(req.params);

  await deleteProduct({ productRepository }, { actor, dto: { id } });
  res.status(204).send();
};

export const updateProductController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = getProductByIdParamSchema.parse(req.params);
  const dto = updateProductSchema.parse(req.body);

  const updatedProduct = await updateProduct(
    { productRepository },
    { actor, id, dto },
  );

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const bestOffer = findBestOfferForItem({
    discounts,
    productId: updatedProduct.id,
    categoryId: updatedProduct.categoryId,
    unitPrice: updatedProduct.price.toNumber(),
    now,
  });

  res.status(200).json(ProductMapper.toResponseDTO(updatedProduct, bestOffer));
};
