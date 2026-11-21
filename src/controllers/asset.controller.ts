import type { Request, Response } from "express";
import {
  createAssetSchema,
  updateAssetSchema,
} from "../schemas/AssetSchema.js";
import * as assetService from "../services/asset/asset.service.js";
import { paginationSchema } from "../schemas/PaginationSchema.js";
import { idParamSchema } from "../schemas/IdParamSchema.js";
import { emailSchema } from "../schemas/EmailSchema.js";

export async function list(req: Request, res: Response): Promise<void> {
  const { page, limit } = paginationSchema.parse(req.query);
  const result = await assetService.listAssets(page, limit);
  res.status(200).json(result);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const asset = await assetService.getAssetById(id);
  res.status(200).json({ asset });
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = createAssetSchema.parse(req.body);
  const asset = await assetService.createAsset(input);
  res.status(201).json({ asset });
}

export async function update(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const input = updateAssetSchema.parse(req.body);
  const user = await assetService.updateAsset(id, input);
  res.status(200).json({ user });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await assetService.deleteAsset(id);
  res.status(204).send();
}

export async function assignAssetUser(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const userEmail = emailSchema.parse(req.body.email);
  const asset = await assetService.assignAssetUser(id, userEmail);
  res.status(200).send({ asset });
}

export async function unassignAssetUser(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await assetService.unassignAssetUser(id);
  res.status(200).send();
}
