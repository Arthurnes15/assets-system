import type { Request, Response } from "express";
import {
  createDepartmentSchema,
  updateDepartmentSchema,
} from "../schemas/DepartmentSchema.js";
import * as departmentService from "../services/department/department.service.js";
import { paginationSchema } from "../schemas/PaginationSchema.js";
import { idParamSchema } from "../schemas/IdParamSchema.js";
import { emailSchema } from "../schemas/EmailSchema.js";

export async function list(req: Request, res: Response): Promise<void> {
  const { page, limit } = paginationSchema.parse(req.query);
  const result = await departmentService.listDepartments(page, limit);
  res.status(200).json(result);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const department = await departmentService.getDepartmentById(id);
  res.status(200).json({ department });
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = createDepartmentSchema.parse(req.body);
  const department = await departmentService.createDepartment(input);
  res.status(201).json({ department });
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const input = updateDepartmentSchema.parse(req.body);
  const user = await departmentService.updateDepartment(id, input);
  res.status(200).json({ user });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await departmentService.deleteDepartment(id);
  res.status(204).send();
}

export async function changeDepartmentHead(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const headDepartmentEmail = emailSchema.parse(req.body.email);
  const department = await departmentService.changeDepartmentHead(
    id,
    headDepartmentEmail,
  );
  res.status(200).send({ department });
}

export async function removeDepartmentHead(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await departmentService.removeDepartmentHead(id);
  res.status(204).send();
}
