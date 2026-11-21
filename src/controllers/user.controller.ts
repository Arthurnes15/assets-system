import type { Request, Response } from "express";
import { requireUserId } from "../middlewares/authenticate.js";
import * as userService from "../services/user/user.service.js";
import {
  createUserSchema,
  setUserDepartmentSchema,
  updateUserSchema,
} from "../schemas/UserSchema.js";
import { setRolesSchema } from "../schemas/RoleSchema.js";
import { paginationSchema } from "../schemas/PaginationSchema.js";
import { idParamSchema } from "../schemas/IdParamSchema.js";

export async function list(req: Request, res: Response): Promise<void> {
  const { page, limit } = paginationSchema.parse(req.query);
  const result = await userService.listUsers(page, limit);
  res.status(200).json(result);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const user = await userService.getUserById(id);
  res.status(200).json({ user });
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = createUserSchema.parse(req.body);
  const user = await userService.createUser(input, requireUserId(req));
  res.status(201).json({ user });
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const input = updateUserSchema.parse(req.body);
  const user = await userService.updateUser(id, input);
  res.status(200).json({ user });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await userService.deleteUser(id, requireUserId(req));
  res.status(204).send();
}

export async function setRoles(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const { roles } = setRolesSchema.parse(req.body);
  const user = await userService.setUserRoles(id, roles, requireUserId(req));
  res.status(200).json({ user });
}

export async function setUserDepartment(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const { departmentId } = setUserDepartmentSchema.parse(req.body);
  const user = await userService.setUserDepartment(id, departmentId);
  res.status(200).json({ user });
}
