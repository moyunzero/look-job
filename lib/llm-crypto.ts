import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

const ALGO = "aes-256-gcm";
const SALT = "lookjob-llm-byok";

function getEncryptionKey(): Buffer | null {
  const secret = process.env.LLM_ENCRYPTION_SECRET;
  if (!secret) {
    return null;
  }
  return scryptSync(secret, SALT, 32);
}

export function isLlmEncryptionConfigured(): boolean {
  return Boolean(getEncryptionKey());
}

export function encryptApiKey(plain: string): string {
  const key = getEncryptionKey();
  if (!key) {
    throw new Error("LLM_ENCRYPTION_SECRET is not configured.");
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptApiKey(stored: string): string {
  const key = getEncryptionKey();
  if (!key) {
    throw new Error("LLM_ENCRYPTION_SECRET is not configured.");
  }

  const buf = Buffer.from(stored, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const encrypted = buf.subarray(28);

  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}
