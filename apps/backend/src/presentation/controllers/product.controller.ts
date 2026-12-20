import { Request, Response } from "express";
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "@app/use-cases/index.js";
import { productRepository } from "@infra/container/repositories.js";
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

  res.status(200).json({
    ...result,
    items: result.items.map(ProductMapper.toResponseDTO),
  });
};

export const getProductByIdController = async (req: Request, res: Response) => {
  const { id } = getProductByIdParamSchema.parse(req.params);

  const product = await getProductById({ productRepository }, { id });
  res.status(200).json(ProductMapper.toResponseDTO(product));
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

  res.status(201).json(ProductMapper.toResponseDTO(product));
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
  res.status(200).json(ProductMapper.toResponseDTO(updatedProduct));
};
