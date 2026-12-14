import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { verifyTelegramInitData } from "../src/lib/telegram-auth.ts";
import {
  DEFAULT_TIERS,
  buildTierDistributionGradient,
  generateSlug,
  isValidCategory,
  isValidMode,
  sanitizeTiers,
} from "../src/lib/types.ts";

function buildSignedInitData(
  botToken: string,
  fields: Record<string, string>
): string {
  const entries = Object.entries(fields).sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join("\n");
  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();
  const hash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const params = new URLSearchParams(fields);
  params.set("hash", hash);
  return params.toString();
}

const BOT_TOKEN = "123456:TEST_TOKEN_FOR_TIERME";

test("verifyTelegramInitData accepts valid signed initData", () => {
  const now = 1765000000;
  const userObj = { id: 424242, first_name: "Alex", username: "alex_dev" };
  const initData = buildSignedInitData(BOT_TOKEN, {
    auth_date: String(now - 60),
    query_id: "AAEAAQ",
    user: JSON.stringify(userObj),
    start_param: "abc12345",
  });

  const verified = verifyTelegramInitData(initData, BOT_TOKEN, now);
  assert.equal(verified.user.id, 424242);
  assert.equal(verified.user.first_name, "Alex");
  assert.equal(verified.user.username, "alex_dev");
  assert.equal(verified.startParam, "abc12345");
});

test("verifyTelegramInitData rejects tampered payload", () => {
  const now = 1765000000;
  const initData = buildSignedInitData(BOT_TOKEN, {
    auth_date: String(now - 10),
    user: JSON.stringify({ id: 1, first_name: "Alice" }),
  });

  const tampered = initData.replace("Alice", "Bob");
  assert.throws(
    () => verifyTelegramInitData(tampered, BOT_TOKEN, now),
    /signature mismatch/i
  );
});

test("verifyTelegramInitData rejects expired auth_date", () => {
  const now = 1765000000;
  const initData = buildSignedInitData(BOT_TOKEN, {
    auth_date: String(now - 100000),
    user: JSON.stringify({ id: 1, first_name: "Alice" }),
  });

  assert.throws(
    () => verifyTelegramInitData(initData, BOT_TOKEN, now, 3600),
    /expired/i
  );
});

test("verifyTelegramInitData rejects wrong bot token", () => {
  const now = 1765000000;
  const initData = buildSignedInitData(BOT_TOKEN, {
    auth_date: String(now - 5),
    user: JSON.stringify({ id: 7, first_name: "Neo" }),
  });

  assert.throws(
    () => verifyTelegramInitData(initData, "999999:OTHER_TOKEN", now),
    /signature mismatch/i
  );
});

test("types helpers validate categories, modes, slugs, and sanitize tiers", () => {
  assert.equal(isValidCategory("anime"), true);
  assert.equal(isValidCategory("food"), true);
  assert.equal(isValidCategory("invalid"), false);

  assert.equal(isValidMode("tier"), true);
  assert.equal(isValidMode("rank"), true);
  assert.equal(isValidMode("other"), false);

  const slug = generateSlug(8);
  assert.match(slug, /^[a-z0-9]{8}$/);

  const fallback = sanitizeTiers([]);
  assert.equal(fallback.length, DEFAULT_TIERS.length);

  const cleaned = sanitizeTiers([
    { id: "S+", label: "GOAT", color: "#ff0000" },
    { id: "S+", label: "Duplicate", color: "#00ff00" },
    { id: "F", label: "Nope", color: "not-a-color" },
  ]);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0].label, "GOAT");
  assert.equal(cleaned[0].color, "#ff0000");
  assert.match(cleaned[1].color, /^#[0-9a-fA-F]{6}$/);
});

test("buildTierDistributionGradient reflects per-tier item percentages", () => {
  // 50% S, 25% B, 25% D -> excludes empty tiers A and C
  const grad = buildTierDistributionGradient(DEFAULT_TIERS, {
    S: 2,
    B: 1,
    D: 1,
  });
  assert.ok(grad);
  assert.ok(grad.includes("#ff595e 0.0%"));
  assert.ok(grad.includes("#ffca3a"));
  assert.ok(grad.includes("#1982c4 100.0%"));
  assert.equal(grad.includes("#ff924c"), false);
  assert.equal(grad.includes("#8ac926"), false);

  // Single active tier -> 100% of that tier's color
  const single = buildTierDistributionGradient(DEFAULT_TIERS, { C: 3 });
  assert.equal(single, "linear-gradient(90deg, #8ac926 0%, #8ac926 100%)");

  // Empty counts -> falls back to equal tier palette
  const emptyFallback = buildTierDistributionGradient(DEFAULT_TIERS, {});
  assert.ok(emptyFallback);
  for (const tier of DEFAULT_TIERS) {
    assert.ok(emptyFallback.includes(tier.color));
  }
});
