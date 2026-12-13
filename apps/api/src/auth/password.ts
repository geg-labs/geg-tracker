/**
 * Hash de senha com PBKDF2-SHA256 via WebCrypto (roda no Workers e no Node 22).
 * 100 000 iterações é o limite suportado pelo Workers. Ver ARCHITECTURE.md §6.
 * Usado também por scripts/create-user.ts: não importar nada específico do Workers aqui.
 */
import { constantTimeEqual, fromBase64, toBase64 } from './encoding';

export const PBKDF2_ITERATIONS = 100_000;
const KEY_BITS = 256;

export interface PasswordHash {
  hash: string;
  salt: string;
  iterations: number;
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    KEY_BITS,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(
  password: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<PasswordHash> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, iterations);
  return { hash: toBase64(hash), salt: toBase64(salt), iterations };
}

export async function verifyPassword(password: string, stored: PasswordHash): Promise<boolean> {
  const hash = await derive(password, fromBase64(stored.salt), stored.iterations);
  return constantTimeEqual(hash, fromBase64(stored.hash));
}

/**
 * Hash fixo usado quando o usuário não existe, para que a resposta leve o mesmo tempo
 * (não revela quais usernames existem).
 */
export const DUMMY_HASH: PasswordHash = {
  hash: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
  salt: 'AAAAAAAAAAAAAAAAAAAAAA==',
  iterations: PBKDF2_ITERATIONS,
};
