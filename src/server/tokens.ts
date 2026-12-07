import { createHash, randomBytes, randomInt } from 'node:crypto'

export function newToken(): string {
  return randomBytes(32).toString('base64url')
}

export function newPin(): string {
  return String(randomInt(0, 10000)).padStart(4, '0')
}

export function newRoomCode(): string {
  return `RAU-${String(randomInt(0, 10000)).padStart(4, '0')}`
}

export function hash(s: string): string {
  return createHash('sha256').update(s).digest('hex')
}
