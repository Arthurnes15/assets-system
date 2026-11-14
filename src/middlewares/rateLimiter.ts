import { rateLimit } from "express-rate-limit";
import type { LimitValues } from "../types/rateLimit/LimitValue.js";

// A07: limita tentativas de login (força bruta e credential stuffing).
/* Só as tentativas que falham contam (skipSuccessfulRequests). O contador fica  
em memória: reiniciar o servidor zera, o que é útil nos testes com o Postman. */

const SECONDS = 60;
const MILLISECONDS = 1000;

const loginLimitsValues: LimitValues = {
  WINDOW_SIZE: 15,
  ATTEMPT_LIMIT: 5,
}

const registerAccountLimitsValues: LimitValues = {
  WINDOW_SIZE: 5,
  ATTEMPT_LIMIT: 20,
}

export const loginRateLimiter = rateLimit({
  windowMs: loginLimitsValues.WINDOW_SIZE * SECONDS * MILLISECONDS,
  limit: loginLimitsValues.ATTEMPT_LIMIT,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Muitas tentativas de login. Tente novamente mais tarde." },
});

// Limita criação de contas em massa pelo cadastro público.
export const registerRateLimiter = rateLimit({
  windowMs: registerAccountLimitsValues.WINDOW_SIZE * SECONDS * MILLISECONDS,
  limit: registerAccountLimitsValues.ATTEMPT_LIMIT,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Muitos cadastros a partir deste endereço. Tente mais tarde." },
});
