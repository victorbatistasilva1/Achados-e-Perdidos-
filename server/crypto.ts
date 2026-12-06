import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const SCRYPT_KEY_LEN = 64;

/**
 * Gera hash de senha com salt aleatório de 16 bytes usando crypto.scrypt.
 */
export async function gerarHashSenhaServidor(senha: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derivado = (await scryptAsync(senha, salt, SCRYPT_KEY_LEN)) as Buffer;
  return `scrypt$${salt}$${derivado.toString('hex')}`;
}

/**
 * Verifica senha contra hash scrypt armazenado usando comparação em tempo constante.
 */
export async function verificarHashSenhaServidor(
  senha: string,
  hashArmazenado: string
): Promise<boolean> {
  if (!senha || !hashArmazenado || !hashArmazenado.startsWith('scrypt$')) {
    return false;
  }
  const partes = hashArmazenado.split('$');
  if (partes.length !== 3) {
    return false;
  }
  const [, salt, esperadoHex] = partes;
  if (!salt || !esperadoHex || !/^[a-f0-9]+$/i.test(esperadoHex)) {
    return false;
  }

  const esperadoBuf = Buffer.from(esperadoHex, 'hex');
  const derivado = (await scryptAsync(senha, salt, esperadoBuf.length)) as Buffer;
  if (derivado.length !== esperadoBuf.length) {
    return false;
  }
  return timingSafeEqual(derivado, esperadoBuf);
}

/**
 * Gera token aleatório criptograficamente seguro (256 bits em hexadecimal).
 */
export function gerarTokenAleatorioHex(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}

/**
 * Calcula digest SHA-256 em hexadecimal para armazenar hashes de tokens de sessão/reset.
 */
export function hashSha256Hex(valor: string): string {
  return createHash('sha256').update(valor, 'utf8').digest('hex');
}

/**
 * Compara dois digests hexadecimais em tempo constante.
 */
export function compararHashConstante(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
