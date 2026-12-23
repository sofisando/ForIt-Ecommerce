import { Request, Response } from "express";
import {
  categoryRepository,
  discountRepository,
  productRepository,
} from "@infra/container/repositories.js";
import { DiscountMapper } from "@infra/mappers/discount.mapper.js";
import {
  createDiscount,
  deleteDiscount,
  getDiscountById,
  getDiscounts,
  getPublicDiscounts,
  updateDiscount,
} from "@app/use-cases/index.js";
import {
  createDiscountSchema,
  discountIdParamSchema,
  getDiscountsQuerySchema,
  publicDiscountsQuerySchema,
  updateDiscountSchema,
} from "@presentation/validation/index.js";

export const getPublicOffersController = async (
  req: Request,
  res: Response,
) => {
  const dto = publicDiscountsQuerySchema.parse(req.query);
  const result = await getPublicDiscounts(
    { discountRepository },
    { kind: "offer", dto },
  );

  res.status(200).json({
    ...result,
    items: result.items.map(DiscountMapper.toResponseDTO),
  });
};

export const getPublicCouponsController = async (
  req: Request,
  res: Response,
) => {
  const dto = publicDiscountsQuerySchema.parse(req.query);
  const result = await getPublicDiscounts(
    { discountRepository },
    { kind: "coupon", dto },
  );

  res.status(200).json({
    ...result,
    items: result.items.map(DiscountMapper.toResponseDTO),
  });
};

export const getDiscountsController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = getDiscountsQuerySchema.parse(req.query);
  const result = await getDiscounts({ discountRepository }, { actor, dto });

  res.status(200).json({
    ...result,
    items: result.items.map(DiscountMapper.toResponseDTO),
  });
};

export const getDiscountByIdController = async (
  req: Request,
  res: Response,
) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = discountIdParamSchema.parse(req.params);
  const discount = await getDiscountById(
    { discountRepository },
    { actor, id },
  );

  res.status(200).json(DiscountMapper.toResponseDTO(discount));
};

export const createDiscountController = async (
  req: Request,
  res: Response,
) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = createDiscountSchema.parse(req.body);
  const discount = await createDiscount(
    { discountRepository, productRepository, categoryRepository },
    { actor, dto },
  );

  res.status(201).json(DiscountMapper.toResponseDTO(discount));
};

export const updateDiscountController = async (
  req: Request,
  res: Response,
) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = discountIdParamSchema.parse(req.params);
  const dto = updateDiscountSchema.parse(req.body);
  const discount = await updateDiscount(
    { discountRepository, productRepository, categoryRepository },
    { actor, id, dto },
  );

  res.status(200).json(DiscountMapper.toResponseDTO(discount));
};

export const deleteDiscountController = async (
  req: Request,
  res: Response,
) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = discountIdParamSchema.parse(req.params);
  await deleteDiscount({ discountRepository }, { actor, id });

  res.status(204).send();
};
