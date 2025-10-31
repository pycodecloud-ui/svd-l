import sodium from "libsodium-wrappers";
import fs from "fs-extra";
import path from "path";
import os from "os";

const META_DIR = path.join(os.homedir(), ".mixnote");
const KEYS_FILE = path.join(META_DIR, "keys.json");

// derive key from passphrase using libsodium pwhash
export async function deriveKeyFromPassphrase(passphrase: string, salt?: Uint8Array) {
  await sodium.ready;
  if (!salt) salt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
  const key = sodium.crypto_pwhash(
    32,
    passphrase,
    salt,
    sodium.crypto_pwhash_OPSLIMIT_MODERATE,
    sodium.crypto_pwhash_MEMLIMIT_MODERATE,
    sodium.crypto_pwhash_ALG_DEFAULT
  );
  return { key, salt };
}

// Encrypt plain text, return base64 ciphertext with nonce prefixed
export async function encryptText(plain: string, key: Uint8Array) {
  await sodium.ready;
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  const cipher = sodium.crypto_secretbox_easy(plain, nonce, key);
  const combined = new Uint8Array(nonce.length + cipher.length);
  combined.set(nonce, 0);
  combined.set(cipher, nonce.length);
  return Buffer.from(combined).toString("base64");
}

// Decrypt base64 ciphertext (nonce prefixed)
export async function decryptText(ctBase64: string, key: Uint8Array) {
  await sodium.ready;
  const combined = Buffer.from(ctBase64, "base64");
  const nonce = combined.slice(0, sodium.crypto_secretbox_NONCEBYTES);
  const cipher = combined.slice(sodium.crypto_secretbox_NONCEBYTES);
  const plain = sodium.crypto_secretbox_open_easy(cipher, nonce, key);
  return Buffer.from(plain).toString("utf8");
}

// MVP wrappers: check for vault-level key in .mixnote/keys.json
export async function encryptTextIfNeeded(vaultPath: string, plain: string) {
  // For MVP, check for a key file in META_DIR named based on vault path hash
  const keyMeta = await loadKeyForVault(vaultPath);
  if (!keyMeta) return plain;
  const key = Buffer.from(keyMeta.key, "base64");
  return await encryptText(plain, key);
}

export async function decryptTextIfNeeded(vaultPath: string, cipherOrPlain: string) {
  const keyMeta = await loadKeyForVault(vaultPath);
  if (!keyMeta) return cipherOrPlain;
  try {
    const key = Buffer.from(keyMeta.key, "base64");
    return await decryptText(cipherOrPlain, key);
  } catch (e) {
    // decrypt failed: return original
    return cipherOrPlain;
  }
}

async function loadKeyForVault(vaultPath: string) {
  await fs.ensureDir(META_DIR);
  if (!(await fs.pathExists(KEYS_FILE))) return null;
  const all = await fs.readJSON(KEYS_FILE);
  const k = all[vaultPath];
  return k || null;
}

// For vault setup: store base64 key with salt for vault path
export async function setupVaultKey(vaultPath: string, base64Key: string, saltBase64: string) {
  await fs.ensureDir(META_DIR);
  const all = (await fs.pathExists(KEYS_FILE)) ? await fs.readJSON(KEYS_FILE) : {};
  all[vaultPath] = { key: base64Key, salt: saltBase64 };
  await fs.writeJSON(KEYS_FILE, all, { spaces: 2 });
}