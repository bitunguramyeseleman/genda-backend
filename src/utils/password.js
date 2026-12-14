import {
  randomBytes,
  timingSafeEqual,
  scrypt as scryptCallback,
} from 'node:crypto'

import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)

const KEY_LENGTH = 64

const PARAMETERS = {
  N: 32768,
  r: 8,
  p: 1,
  maxmem: 128 * 1024 * 1024,
}

// Generate secure password hash
export async function hashPassword(password) {
  if (
    typeof password !== 'string' ||
    password.length < 12
  ) {
    throw new Error(
      'Password igomba kuba nibura inyuguti 12.'
    )
  }

  const salt = randomBytes(16)

  const derivedKey = await scrypt(
    password,
    salt,
    KEY_LENGTH,
    PARAMETERS
  )

  return [
    'scrypt',
    PARAMETERS.N,
    PARAMETERS.r,
    PARAMETERS.p,
    salt.toString('base64url'),
    Buffer.from(derivedKey).toString('base64url'),
  ].join('$')
}

// Verify password during login
export async function verifyPassword(
  password,
  storedHash
) {
  if (
    typeof password !== 'string' ||
    typeof storedHash !== 'string'
  ) {
    return false
  }

  try {
    const parts = storedHash.split('$')

    if (parts.length !== 6 || parts[0] !== 'scrypt') {
      return false
    }

    const [, n, r, p, saltEncoded, hashEncoded] = parts

    const N = Number(n)
    const R = Number(r)
    const P = Number(p)

    if (
      N !== PARAMETERS.N ||
      R !== PARAMETERS.r ||
      P !== PARAMETERS.p
    ) {
      return false
    }

    const salt = Buffer.from(saltEncoded, 'base64url')
    const originalHash = Buffer.from(
      hashEncoded,
      'base64url'
    )

    if (
      salt.length !== 16 ||
      originalHash.length !== KEY_LENGTH
    ) {
      return false
    }

    const derivedKey = await scrypt(
      password,
      salt,
      KEY_LENGTH,
      PARAMETERS
    )

    return timingSafeEqual(
      Buffer.from(derivedKey),
      originalHash
    )
  } catch {
    return false
  }
}