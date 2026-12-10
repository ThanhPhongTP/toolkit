import { createHash, randomBytes } from 'node:crypto'

/** Zalo yêu cầu code_verifier dài 43 ký tự, code_challenge = Base64URL(SHA-256(verifier)). */
export function createCodeVerifier(): string {
  return randomBytes(32).toString('base64url')
}

export function createCodeChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url')
}

export function createState(): string {
  return randomBytes(16).toString('base64url')
}
