import crypto from "crypto";
import type { TelegramUser } from "./types";

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export interface VerifiedInitData {
  user: TelegramUser;
  authDate: number;
  startParam?: string;
}

const DEFAULT_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours

/**
 * Verifies Telegram Mini App initData string using HMAC-SHA256
 * as specified in https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  maxAgeSeconds = DEFAULT_MAX_AGE_SECONDS
): VerifiedInitData {
  if (!initData || !initData.trim()) {
    throw new AuthError("Missing Telegram initData", 401);
  }
  if (!botToken || !botToken.trim()) {
    throw new AuthError("Server TELEGRAM_BOT_TOKEN is not configured", 500);
  }

  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) {
    throw new AuthError("Invalid or missing Telegram hash", 401);
  }

  const pairs: string[] = [];
  for (const [key, value] of params.entries()) {
    if (key === "hash") continue;
    pairs.push(`${key}=${value}`);
  }
  pairs.sort((a, b) => a.localeCompare(b));
  const dataCheckString = pairs.join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const expectedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHash.toLowerCase(), "hex");

  if (
    receivedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    throw new AuthError("Telegram initData signature mismatch", 401);
  }

  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? Number(authDateRaw) : NaN;
  if (!Number.isFinite(authDate) || authDate <= 0) {
    throw new AuthError("Invalid auth_date in Telegram initData", 401);
  }

  if (maxAgeSeconds > 0 && nowSeconds - authDate > maxAgeSeconds) {
    throw new AuthError("Telegram session expired, please reopen Mini App", 401);
  }

  if (authDate - nowSeconds > 300) {
    throw new AuthError("Invalid future auth_date", 401);
  }

  const userRaw = params.get("user");
  if (!userRaw) {
    throw new AuthError("Missing user object in Telegram initData", 401);
  }

  let parsedUser: unknown;
  try {
    parsedUser = JSON.parse(userRaw);
  } catch {
    throw new AuthError("Malformed user JSON in Telegram initData", 401);
  }

  if (
    !parsedUser ||
    typeof parsedUser !== "object" ||
    typeof (parsedUser as TelegramUser).id !== "number" ||
    typeof (parsedUser as TelegramUser).first_name !== "string"
  ) {
    throw new AuthError("Invalid Telegram user payload", 401);
  }

  const user = parsedUser as TelegramUser;
  const startParam = params.get("start_param") ?? undefined;

  return { user, authDate, startParam };
}

export function isDevBypassAllowed(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === "true"
  );
}

export function authenticateRequest(request: Request): TelegramUser {
  const authHeader = request.headers.get("authorization") ?? "";

  if (authHeader.startsWith("tma ")) {
    const initData = authHeader.slice(4).trim();
    const botToken = process.env.TELEGRAM_BOT_TOKEN ?? "";
    return verifyTelegramInitData(initData, botToken).user;
  }

  if (isDevBypassAllowed() && authHeader === "dev-bypass") {
    return {
      id: 999999001,
      first_name: "Local Dev",
      username: "tierme_dev",
    };
  }

  throw new AuthError(
    "Unauthorized: open this app inside Telegram",
    401
  );
}
