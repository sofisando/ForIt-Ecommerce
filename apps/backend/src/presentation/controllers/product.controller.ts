import { Request, Response } from "express";
import type { Product } from "@forit/domain";
import {
  createProduct,
  deleteProduct,
  getBestSellers,
  getProductById,
  getProducts,
  updateProduct,
} from "@app/use-cases/index.js";
import {
  discountRepository,
  imageUploadRepository,
  productRepository,
  variantRepository,
} from "@infra/container/repositories.js";
import { imageStorage } from "@infra/container/services.js";
import { ProductMapper } from "@infra/mappers/product.mapper.js";
import {
  createProductSchema,
  deleteProductParamSchema,
  getBestSellersQuerySchema,
  getProductByIdParamSchema,
  getProductsQuerySchema,
  updateProductSchema,
} from "@presentation/validation/index.js";

async function mapProductsForResponse(products: Product[]) {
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

  return products.map((product) =>
    ProductMapper.toResponseDTO(product, {
      variants: variantsByProduct.get(product.id) ?? [],
      discounts,
      now,
    }),
  );
}

export const getProductsController = async (req: Request, res: Response) => {
  const dto = getProductsQuerySchema.parse(req.query);

  const result = await getProducts(
    {
      productRepository,
    },
    dto,
  );

  res.status(200).json({
    ...result,
    items: await mapProductsForResponse(result.items),
  });
};

export const getBestSellersController = async (req: Request, res: Response) => {
  const dto = getBestSellersQuerySchema.parse(req.query);
  const products = await getBestSellers({ productRepository }, dto);

  res.status(200).json({
    items: await mapProductsForResponse(products),
  });
};

export const getProductByIdController = async (req: Request, res: Response) => {
  const { id } = getProductByIdParamSchema.parse(req.params);

  const product = await getProductById({ productRepository }, { id });

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const variants = await variantRepository.getByProductId(product.id);

  res.status(200).json(
    ProductMapper.toResponseDTO(product, {
      variants,
      discounts,
      now,
    }),
  );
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
      variantRepository,
      imageUploadRepository,
    },
    { actor, dto },
  );

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const variants = await variantRepository.getByProductId(product.id);

  res.status(201).json(
    ProductMapper.toResponseDTO(product, {
      variants,
      discounts,
      now,
    }),
  );
};

export const deleteProductController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = deleteProductParamSchema.parse(req.params);

  await deleteProduct(
    { productRepository, variantRepository, imageStorage },
    { actor, dto: { id } },
  );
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
    {
      productRepository,
      variantRepository,
      imageStorage,
      imageUploadRepository,
    },
    { actor, id, dto },
  );

  const now = new Date();
  const discounts = await discountRepository.getActiveAt(now);
  const variants = await variantRepository.getByProductId(updatedProduct.id);

  res.status(200).json(
    ProductMapper.toResponseDTO(updatedProduct, {
      variants,
      discounts,
      now,
    }),
  );
};
