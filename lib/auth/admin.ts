import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { config } from "@/lib/config";

// Used so a wrong username takes as long to reject as a wrong password.
let dummyHash: string | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync(randomBytes(12).toString("hex"), 12));

function configuredHash(): string | null {
  const b64 = process.env.ADMIN_PASSWORD_HASH_B64;
  if (b64) return Buffer.from(b64, "base64").toString("utf8").trim();
  const raw = process.env.ADMIN_PASSWORD_HASH;
  return raw ? raw.trim() : null;
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(new Uint8Array(ab), new Uint8Array(bb));
}

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const allowed = [process.env.ADMIN_USERNAME || "admin", process.env.ADMIN_EMAIL].filter(Boolean).map((s) => s!.toLowerCase());
  const userOk = allowed.includes(username.trim().toLowerCase());

  const hash = configuredHash();
  if (hash) {
    const passOk = await bcrypt.compare(password, userOk ? hash : getDummyHash());
    return userOk && passOk;
  }

  // Development convenience only. In production a bcrypt hash is mandatory.
  const plain = process.env.ADMIN_PASSWORD;
  if (!config.isProduction && plain) {
    return userOk && safeEqual(password, plain);
  }
  await bcrypt.compare(password, getDummyHash());
  return false;
}
