import { Request, Response } from "express";
import { prisma } from "@infra/prisma/prisma.js";

import { CategoryRepositoryPrisma } from "@infra/repos/index.js";
import { CategoryMapper } from "@infra/mappers/category.mapper.js";
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategoryById,
  updateCategory,
} from "@app/use-cases/index.js";
import {
  categoryIdParamSchema,
  createCategorySchema,
  getCategoriesQuerySchema,
  updateCategorySchema,
} from "@presentation/validation/index.js";

const db = prisma;
const categoryRepository = new CategoryRepositoryPrisma(db);

export const getCategoryController = async (req: Request, res: Response) => {
  const dto = getCategoriesQuerySchema.parse(req.query);

  const result = await getCategories(
    {
      categoryRepository,
    },
    dto,
  );

  res.status(200).json({
    ...result,
    items: result.items.map(CategoryMapper.toResponseDTO),
  });
};

export const getCategoryByIdController = async (
  req: Request,
  res: Response,
) => {
  const { id } = categoryIdParamSchema.parse(req.params);

  const category = await getCategoryById({ categoryRepository }, { id });
  res.status(200).json(CategoryMapper.toResponseDTO(category));
};

//------------------------- # protected endpoints # ------------------------

export const createCategoryController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = createCategorySchema.parse(req.body);

  const category = await createCategory(
    {
      categoryRepository,
    },
    { actor, dto },
  );

  res.status(201).json(CategoryMapper.toResponseDTO(category));
};

//borra si no el id de la categoria no esta siendo usada en algun producto
export const deleteCategoryController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = categoryIdParamSchema.parse(req.params);

  await deleteCategory({ categoryRepository }, { actor, dto: { id } });
  res.status(204).send();
};

export const updateCategoryController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = categoryIdParamSchema.parse(req.params);
  const dto = updateCategorySchema.parse(req.body);

  const updatedCategory = await updateCategory(
    { categoryRepository },
    { actor, id, dto },
  );
  res.status(200).json(CategoryMapper.toResponseDTO(updatedCategory));
};
