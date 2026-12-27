/**
 * Cifra da autorização do Google e assinatura do `state` (ADR 30). As duas chaves saem do segredo do cliente do Google
 * (HKDF): não há outro segredo para guardar, e trocar aquele invalida as autorizações, que é o que se quer.
 */
import { fromBase64, toBase64Url } from '../auth/encoding';

const utf8 = new TextEncoder();
const fromBase64Url = (s: string) => fromBase64(s.replace(/-/g, '+').replace(/_/g, '/'));

async function derive(
  secret: string,
  use: string,
  algorithm: SubtleCryptoImportKeyAlgorithm,
  usages: string[],
) {
  const base = await crypto.subtle.importKey('raw', utf8.encode(secret), 'HKDF', false, [
    'deriveKey',
  ]);
  const params = {
    name: 'HKDF',
    hash: 'SHA-256',
    salt: new Uint8Array(),
    info: utf8.encode(`geg-calendar/${use}`),
  };
  return crypto.subtle.deriveKey(params, base, algorithm, false, usages);
}
const cipherKey = (secret: string) =>
  derive(secret, 'token', { name: 'AES-GCM', length: 256 }, ['encrypt', 'decrypt']);
const signKey = (secret: string) =>
  derive(secret, 'state', { name: 'HMAC', hash: 'SHA-256', length: 256 }, ['sign', 'verify']);

/** Cifra para um usuário: a linha de um não abre como se fosse de outro. */
export async function seal(secret: string, userId: string, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const params = { name: 'AES-GCM', iv, additionalData: utf8.encode(userId) };
  const data = await crypto.subtle.encrypt(params, await cipherKey(secret), utf8.encode(text));
  return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(data))}`;
}

/** Nulo se não abre: outro segredo, outro usuário ou dado estragado. */
export async function unseal(
  secret: string,
  userId: string,
  sealed: string,
): Promise<string | null> {
  try {
    const [iv, data] = sealed.split('.').map(fromBase64Url) as [Uint8Array, Uint8Array];
    const params = { name: 'AES-GCM', iv, additionalData: utf8.encode(userId) };
    return new TextDecoder().decode(
      await crypto.subtle.decrypt(params, await cipherKey(secret), data),
    );
  } catch {
    return null;
  }
}

export interface State {
  user: string;
  session: string;
  client: 'web' | 'app';
  /** Vale até (ms). */ exp: number;
}

export async function signState(secret: string, state: State): Promise<string> {
  const payload = utf8.encode(JSON.stringify(state));
  const mac = await crypto.subtle.sign('HMAC', await signKey(secret), payload);
  return `${toBase64Url(payload)}.${toBase64Url(new Uint8Array(mac))}`;
}

/** Nulo se não foi este servidor que assinou, ou se já venceu. */
export async function readState(secret: string, s: string, now: number): Promise<State | null> {
  try {
    const [payload, mac] = s.split('.').map(fromBase64Url) as [Uint8Array, Uint8Array];
    if (!(await crypto.subtle.verify('HMAC', await signKey(secret), mac, payload))) return null;
    const state = JSON.parse(new TextDecoder().decode(payload)) as State;
    return state.exp > now ? state : null;
  } catch {
    return null;
  }
}
