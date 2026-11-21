import type { CookieOptions, Request, Response } from "express";
import { requireUserId } from "../middlewares/authenticate.js";
import * as authService from "../services/auth/auth.service.js";
import { loginSchema, registerSchema } from "../schemas/UserSchema.js";

// A07: cookie do JWT.
// - httpOnly: o JavaScript do navegador não lê o cookie (mitiga roubo por XSS)
// - secure: só trafega por HTTPS em produção
// - sameSite strict: não é enviado em requisições vindas de outros sites (mitiga CSRF)
const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

export async function register(req: Request, res: Response): Promise<void> {
  const input = registerSchema.parse(req.body);
  const user = await authService.register(input);
  res.status(201).json({ user });
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body);
  const { token, user } = await authService.login(input);

  // O token é entregue somente via Set-Cookie, nunca no corpo da resposta.
  res.cookie(authService.AUTH_COOKIE_NAME, token, {
    ...baseCookieOptions,
    maxAge: authService.TOKEN_TTL_SECONDS * 1000,
  });
  res.status(200).json({ user });
}

// Logout stateless: remove o cookie do navegador. O JWT em si continua válido até
// expirar, por isso a expiração é curta e o usuário é reconsultado a cada requisição.
export function logout(_req: Request, res: Response): void {
  res.clearCookie(authService.AUTH_COOKIE_NAME, baseCookieOptions);
  res.status(204).send();
}

export async function me(req: Request, res: Response): Promise<void> {
  // O ID vem do token validado, nunca de parâmetro da requisição.
  const user = await authService.getProfile(requireUserId(req));
  res.status(200).json({ user });
}
