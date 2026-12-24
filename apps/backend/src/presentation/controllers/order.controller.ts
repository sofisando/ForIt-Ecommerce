import { Request, Response } from "express";
import {
  cartRepository,
  discountRepository,
  orderRepository,
  productRepository,
  variantRepository,
} from "@infra/container/repositories.js";
import { OrderMapper } from "@infra/mappers/order.mapper.js";
import {
  checkout,
  getMyOrders,
  getOrderById,
  getOrders,
  updateOrderState,
} from "@app/use-cases/index.js";
import {
  getOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStateSchema,
} from "@presentation/validation/index.js";

export const checkoutController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const order = await checkout(
    {
      cartRepository,
      productRepository,
      orderRepository,
      discountRepository,
      variantRepository,
    },
    { actor },
  );

  res.status(201).json(OrderMapper.toResponseDTO(order));
};

export const getMyOrdersController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = getOrdersQuerySchema.parse(req.query);

  const result = await getMyOrders({ orderRepository }, { actor, dto });

  res.status(200).json({
    ...result,
    items: result.items.map(OrderMapper.toResponseDTO),
  });
};

export const getOrdersController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = getOrdersQuerySchema.parse(req.query);

  const result = await getOrders({ orderRepository }, { actor, dto });

  res.status(200).json({
    ...result,
    items: result.items.map(OrderMapper.toResponseDTO),
  });
};

export const getOrderByIdController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = orderIdParamSchema.parse(req.params);

  const order = await getOrderById({ orderRepository }, { actor, id });

  res.status(200).json(OrderMapper.toResponseDTO(order));
};

export const updateOrderStateController = async (
  req: Request,
  res: Response,
) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = orderIdParamSchema.parse(req.params);
  const dto = updateOrderStateSchema.parse(req.body);

  const order = await updateOrderState(
    { orderRepository },
    { actor, id, dto },
  );

  res.status(200).json(OrderMapper.toResponseDTO(order));
};
