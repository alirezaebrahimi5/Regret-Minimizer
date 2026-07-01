/**
 * Optional client-side AES-GCM encryption for cloud sync payloads.
 * Server stores opaque ciphertext — decryption requires the user's passphrase.
 */

const ENABLED_KEY = 'regret-minimizer:encryption-enabled';
const SALT_KEY = 'regret-minimizer:encryption-salt';
const VERIFIER_KEY = 'regret-minimizer:encryption-verifier';
const VERIFY_PLAINTEXT = 'regret-minimizer-v1';

export interface EncryptedSyncPayload {
  id: string;
  updatedAt: string;
  createdAt: string;
  _deleted?: boolean;
  _enc: {
    v: 1;
    iv: string;
    data: string;
  };
}

let sessionKey: CryptoKey | null = null;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach(b => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptBytes(key: CryptoKey, plaintext: string): Promise<{ iv: string; data: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  return { iv: bytesToBase64(iv), data: bytesToBase64(new Uint8Array(ciphertext)) };
}

async function decryptBytes(key: CryptoKey, ivB64: string, dataB64: string): Promise<string> {
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(ivB64) },
    key,
    base64ToBytes(dataB64),
  );
  return new TextDecoder().decode(plainBuffer);
}

export function isEncryptionEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) === '1';
}

export function isEncryptionUnlocked(): boolean {
  return isEncryptionEnabled() && sessionKey !== null;
}

export function lockEncryption(): void {
  sessionKey = null;
}

export async function enableEncryption(passphrase: string): Promise<void> {
  if (passphrase.length < 8) {
    throw new Error('Passphrase must be at least 8 characters.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(passphrase, salt);
  const verifier = await encryptBytes(key, VERIFY_PLAINTEXT);
  localStorage.setItem(SALT_KEY, bytesToBase64(salt));
  localStorage.setItem(VERIFIER_KEY, JSON.stringify(verifier));
  localStorage.setItem(ENABLED_KEY, '1');
  sessionKey = key;
}

export async function unlockEncryption(passphrase: string): Promise<boolean> {
  if (!isEncryptionEnabled()) return false;
  const saltB64 = localStorage.getItem(SALT_KEY);
  const verifierRaw = localStorage.getItem(VERIFIER_KEY);
  if (!saltB64 || !verifierRaw) return false;

  try {
    const key = await deriveKey(passphrase, base64ToBytes(saltB64));
    const verifier = JSON.parse(verifierRaw) as { iv: string; data: string };
    const plain = await decryptBytes(key, verifier.iv, verifier.data);
    if (plain !== VERIFY_PLAINTEXT) return false;
    sessionKey = key;
    return true;
  } catch {
    return false;
  }
}

export function disableEncryption(): void {
  localStorage.removeItem(ENABLED_KEY);
  localStorage.removeItem(SALT_KEY);
  localStorage.removeItem(VERIFIER_KEY);
  sessionKey = null;
}

export function isEncryptedSyncPayload(raw: unknown): raw is EncryptedSyncPayload {
  return Boolean(
    raw &&
      typeof raw === 'object' &&
      '_enc' in raw &&
      typeof (raw as EncryptedSyncPayload)._enc?.data === 'string',
  );
}

export async function wrapDecisionForSync<T extends Record<string, unknown>>(
  decision: T,
): Promise<T | EncryptedSyncPayload> {
  if (!isEncryptionUnlocked() || !sessionKey) return decision;

  const { id, updatedAt, createdAt, _deleted, ...rest } = decision as T & {
    id: string;
    updatedAt: string;
    createdAt?: string;
    _deleted?: boolean;
  };
  const payload = JSON.stringify(rest);
  const encrypted = await encryptBytes(sessionKey, payload);

  return {
    id,
    updatedAt,
    createdAt: createdAt ?? updatedAt,
    ...(_deleted ? { _deleted: true } : {}),
    _enc: { v: 1, ...encrypted },
  };
}

export async function unwrapDecisionFromSync<T extends Record<string, unknown>>(
  raw: T | EncryptedSyncPayload,
): Promise<T | null> {
  if (!isEncryptedSyncPayload(raw)) return raw as T;
  if (!sessionKey) return null;

  try {
    const inner = await decryptBytes(sessionKey, raw._enc.iv, raw._enc.data);
    const parsed = JSON.parse(inner) as Record<string, unknown>;
    return {
      ...parsed,
      id: raw.id,
      updatedAt: raw.updatedAt,
      createdAt: raw.createdAt,
      ...(raw._deleted ? { _deleted: true } : {}),
    } as unknown as T;
  } catch {
    return null;
  }
}
