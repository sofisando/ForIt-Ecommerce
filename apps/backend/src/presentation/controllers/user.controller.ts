import { Request, Response } from "express";
import { prisma } from "@infra/prisma/prisma.js";

import { UserRepositoryPrisma } from "@infra/repos/index.js";
import { BcryptPasswordHasher } from "@infra/services/hash-service.js";
import { UserMapper } from "@infra/mappers/user.mapper.js";
import {
  changePassword,
  createUser,
  deleteUser,
  getMe,
  getUserById,
  getUsers,
  updateUser,
} from "@app/use-cases/index.js";
import { loginUser } from "@app/use-cases/user/loginUser.js";
import { JwtTokenProvider } from "@infra/services/JwtTokenProvider.js";
import {
  changePasswordSchema,
  createUserSchema,
  getUsersQuerySchema,
  loginUserSchema,
  userIdParamSchema,
  updateUserSchema,
} from "@presentation/validation/index.js";

const db = prisma;
const userRepository = new UserRepositoryPrisma(db);
const passwordHasher = new BcryptPasswordHasher();
const tokenProvider = new JwtTokenProvider();

export const createUserController = async (req: Request, res: Response) => {
  const dto = createUserSchema.parse(req.body);

  const user = await createUser(
    {
      userRepository,
      passwordHasher,
    },
    dto,
  );

  res.status(201).json(UserMapper.toResponseDTO(user));
};

export const loginUserController = async (req: Request, res: Response) => {
  const dto = loginUserSchema.parse(req.body);

  const user = await loginUser(
    {
      userRepository,
      passwordHasher,
      tokenProvider,
    },
    dto,
  );

  res
    .cookie("access_token", user.token, {
      httpOnly: true, //la cookie solo se puede acceder desde el servidor
      // secure: process.env.NODE_ENV === "production", //la cookie solo se envía en conexiones seguras https
      // sameSite: "strict", //la cookie solo se envía en solicitudes del mismo dominio
      maxAge: 1000 * 60 * 60 * 24, //la cookie expira en 1 día
    })
    .status(201)
    .json(user);
};

export const logoutUserController = async (req: Request, res: Response) => {
  res.clearCookie("access_token").status(200).json({
    message: "Logout successful",
  });
};

//---------------------- # protected endpoints # -----------------------------

export const getMeController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const user = await getMe({ userRepository }, { actor });
  res.status(200).json(UserMapper.toResponseDTO(user));
};

export const getUserController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = getUsersQuerySchema.parse(req.query);

  const result = await getUsers(
    {
      userRepository,
    },
    { actor, dto },
  );

  res.status(200).json({
    ...result,
    items: result.items.map(UserMapper.toResponseDTO),
  });
};

export const getUserByIdController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = userIdParamSchema.parse(req.params);

  const user = await getUserById({ userRepository }, { actor, dto: { id } });
  res.status(200).json(UserMapper.toResponseDTO(user));
};

// ver si se puede "borrar" el usuario o desabilitarlo en su defecto, o ver si tienen derecho a borrarlo, que creo que si
export const deleteUserController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id } = userIdParamSchema.parse(req.params);

  await deleteUser({ userRepository }, { actor, dto: { id } });
  res.status(204).send();
};

export const updateUserController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const { id: targetUserId } = userIdParamSchema.parse(req.params);
  const dto = updateUserSchema.parse(req.body);

  const updatedUser = await updateUser(
    { userRepository },
    { actor, targetUserId, dto },
  );
  res.status(200).json(UserMapper.toResponseDTO(updatedUser));
};

export const changePasswordController = async (req: Request, res: Response) => {
  const actor = req.user;

  if (!actor) {
    return res.status(401).json({
      message: "Unauthorized - token not found",
    });
  }

  const dto = changePasswordSchema.parse(req.body);

  const changedPassword = await changePassword(
    { userRepository, passwordHasher },
    { actor, dto },
  );
  res.status(200).json(UserMapper.toResponseDTO(changedPassword));
};
