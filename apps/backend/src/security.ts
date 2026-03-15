import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";

export function createId() {
  return randomUUID();
}

export function createOpaqueToken() {
  return randomBytes(32).toString("hex");
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedValue: string) {
  const [salt, existingHash] = storedValue.split(":");

  if (!salt || !existingHash) {
    return false;
  }

  const candidateHash = scryptSync(password, salt, 64);
  const expectedHash = Buffer.from(existingHash, "hex");

  if (candidateHash.length !== expectedHash.length) {
    return false;
  }

  return timingSafeEqual(candidateHash, expectedHash);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
