import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { prisma } from '@/lib/server/db/prisma'
import { getServerEnv } from '@/lib/server/config/env'
import { hashPassword, verifyPassword } from '@/lib/server/services/security/password'
import { sendEmailMessage } from '@/lib/server/services/notifications/service'
import { getUserWalletSettings } from '@/lib/server/services/settings/service'

const SESSION_COOKIE_NAME = 'satsy_session'
const SESSION_ROTATION_WINDOW_DAYS = 3
const FALLBACK_DEV_SESSION_SECRET_PREFIX = 'dev-auth-secret-'
const TWO_FACTOR_CODE_TTL_MINUTES = 10
const TWO_FACTOR_MAX_ATTEMPTS = 5

const registerInputSchema = z.object({
  name: z.string().trim().min(2, 'Name must contain at least 2 characters.').max(80, 'Name is too long.').optional(),
  email: z.string().trim().email('Email must be valid.'),
  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(128, 'Password is too long.')
    .regex(/[a-z]/, 'Password must include a lowercase letter.')
    .regex(/[A-Z]/, 'Password must include an uppercase letter.')
    .regex(/\d/, 'Password must include a number.'),
})

const loginInputSchema = z.object({
  email: z.string().trim().email('Email must be valid.'),
  password: z.string().min(1, 'Password is required.'),
})

export type AuthUser = {
  id: string
  name: string | null
  email: string
}

type SessionState = {
  user: AuthUser
  expiresAt: Date
  rotatedToken?: string
}

type LoginSessionResult = {
  type: 'session'
  user: AuthUser
  token: string
  expiresAt: Date
}

type LoginTwoFactorResult = {
  type: 'two-factor'
  challengeId: string
  email: string
  expiresAt: Date
}

export type LoginResult = LoginSessionResult | LoginTwoFactorResult

const verifyLoginTwoFactorSchema = z.object({
  challengeId: z.string().min(1, 'Challenge is required.'),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
})

export class AuthServiceError extends Error {
  status: number
  code: string

  constructor(message: string, status: number, code: string) {
    super(message)
    this.name = 'AuthServiceError'
    this.status = status
    this.code = code
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function getSessionSecret() {
  const env = getServerEnv()

  if (env.AUTH_SESSION_SECRET) {
    return env.AUTH_SESSION_SECRET
  }

  if (env.NODE_ENV === 'production') {
    throw new AuthServiceError('Server is not configured for session security.', 500, 'CONFIG_ERROR')
  }

  const derived = createHash('sha256').update(env.DATABASE_URL).digest('hex')
  return `${FALLBACK_DEV_SESSION_SECRET_PREFIX}${derived}`
}

function getSessionTtlDays() {
  const env = getServerEnv()
  const parsed = Number.parseInt(env.AUTH_SESSION_TTL_DAYS, 10)

  if (Number.isNaN(parsed) || parsed < 1) {
    return 30
  }

  return Math.min(parsed, 90)
}

function hashSessionToken(token: string) {
  return createHmac('sha256', getSessionSecret()).update(token).digest('hex')
}

function hashTwoFactorCode(code: string) {
  return createHmac('sha256', getSessionSecret()).update(`two-factor:${code}`).digest('hex')
}

function createSessionDates() {
  const ttlDays = getSessionTtlDays()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000)

  return { now, expiresAt }
}

function toAuthUser(user: { id: string; email: string; name: string | null }): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
  }
}

function maskEmailAddress(email: string) {
  const [localPart, domain] = email.split('@')

  if (!localPart || !domain) {
    return email
  }

  const visiblePrefix = localPart.slice(0, 2)
  return `${visiblePrefix}${'*'.repeat(Math.max(localPart.length - visiblePrefix.length, 1))}@${domain}`
}

function generateTwoFactorCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, '0')
}

async function createAndSendTwoFactorChallenge(user: { id: string; email: string; name: string | null }): Promise<LoginTwoFactorResult> {
  const code = generateTwoFactorCode()
  const codeHash = hashTwoFactorCode(code)
  const expiresAt = new Date(Date.now() + TWO_FACTOR_CODE_TTL_MINUTES * 60 * 1000)

  await prisma.loginTwoFactorChallenge.deleteMany({ where: { userId: user.id } })

  const challenge = await prisma.loginTwoFactorChallenge.create({
    data: {
      userId: user.id,
      codeHash,
      expiresAt,
    },
  })

  await sendEmailMessage({
    to: user.email,
    subject: 'Your Satsy verification code',
    text: `Use this verification code to finish signing in to Satsy: ${code}. This code expires in ${TWO_FACTOR_CODE_TTL_MINUTES} minutes.`,
    html: `<p>Use this verification code to finish signing in to Satsy:</p><p style="font-size:24px;font-weight:700;letter-spacing:0.2em;">${code}</p><p>This code expires in ${TWO_FACTOR_CODE_TTL_MINUTES} minutes.</p>`,
  })

  return {
    type: 'two-factor',
    challengeId: challenge.id,
    email: maskEmailAddress(user.email),
    expiresAt,
  }
}

function validateRegisterInput(input: unknown) {
  const parsed = registerInputSchema.safeParse(input)
  if (!parsed.success) {
    throw new AuthServiceError(parsed.error.issues[0]?.message ?? 'Invalid registration data.', 400, 'VALIDATION_ERROR')
  }

  return {
    ...parsed.data,
    email: normalizeEmail(parsed.data.email),
    name: parsed.data.name?.trim() || null,
  }
}

function validateLoginInput(input: unknown) {
  const parsed = loginInputSchema.safeParse(input)
  if (!parsed.success) {
    throw new AuthServiceError(parsed.error.issues[0]?.message ?? 'Invalid login data.', 400, 'VALIDATION_ERROR')
  }

  return {
    ...parsed.data,
    email: normalizeEmail(parsed.data.email),
  }
}

async function createPersistentSession(userId: string) {
  const token = randomBytes(32).toString('base64url')
  const tokenHash = hashSessionToken(token)
  const { expiresAt } = createSessionDates()

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  })

  return { token, expiresAt }
}

function shouldRotateSession(expiresAt: Date) {
  const rotateWindowMs = SESSION_ROTATION_WINDOW_DAYS * 24 * 60 * 60 * 1000
  return expiresAt.getTime() - Date.now() <= rotateWindowMs
}

async function rotateSession(sessionId: string) {
  const token = randomBytes(32).toString('base64url')
  const tokenHash = hashSessionToken(token)
  const { now, expiresAt } = createSessionDates()

  await prisma.session.update({
    where: { id: sessionId },
    data: {
      tokenHash,
      expiresAt,
      lastUsedAt: now,
    },
  })

  return { token, expiresAt }
}

export async function registerUser(input: unknown) {
  const payload = validateRegisterInput(input)

  const existing = await prisma.user.findUnique({
    where: { email: payload.email },
    select: { id: true },
  })

  if (existing) {
    throw new AuthServiceError('An account with that email already exists.', 409, 'EMAIL_IN_USE')
  }

  const passwordHash = await hashPassword(payload.password)

  const user = await prisma.user.create({
    data: {
      name: payload.name,
      email: payload.email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  })

  return toAuthUser(user)
}

export async function loginUser(input: unknown): Promise<LoginResult> {
  const payload = validateLoginInput(input)

  const user = await prisma.user.findUnique({
    where: { email: payload.email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
    },
  })

  if (!user) {
    throw new AuthServiceError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
  }

  const validPassword = await verifyPassword(payload.password, user.passwordHash)
  if (!validPassword) {
    throw new AuthServiceError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
  }

  const settings = await getUserWalletSettings(user.id)

  if (settings.security.twoFactor) {
    try {
      return await createAndSendTwoFactorChallenge(user)
    } catch {
      throw new AuthServiceError('Two-factor authentication is unavailable right now.', 503, 'TWO_FACTOR_UNAVAILABLE')
    }
  }

  await prisma.session.deleteMany({ where: { userId: user.id } })
  const session = await createPersistentSession(user.id)

  return {
    type: 'session',
    user: toAuthUser(user),
    token: session.token,
    expiresAt: session.expiresAt,
  }
}

export async function verifyLoginTwoFactor(input: unknown): Promise<LoginSessionResult> {
  const parsed = verifyLoginTwoFactorSchema.safeParse(input)

  if (!parsed.success) {
    throw new AuthServiceError(parsed.error.issues[0]?.message ?? 'Invalid verification code.', 400, 'VALIDATION_ERROR')
  }

  const now = new Date()
  const challenge = await prisma.loginTwoFactorChallenge.findUnique({
    where: { id: parsed.data.challengeId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  })

  if (!challenge || challenge.consumedAt || challenge.expiresAt <= now) {
    if (challenge) {
      await prisma.loginTwoFactorChallenge.delete({ where: { id: challenge.id } })
    }
    throw new AuthServiceError('The verification code expired. Please sign in again.', 401, 'TWO_FACTOR_EXPIRED')
  }

  if (challenge.failedAttempts >= TWO_FACTOR_MAX_ATTEMPTS) {
    await prisma.loginTwoFactorChallenge.delete({ where: { id: challenge.id } })
    throw new AuthServiceError('Too many invalid attempts. Please sign in again.', 429, 'TWO_FACTOR_LOCKED')
  }

  if (challenge.codeHash !== hashTwoFactorCode(parsed.data.code)) {
    await prisma.loginTwoFactorChallenge.update({
      where: { id: challenge.id },
      data: {
        failedAttempts: {
          increment: 1,
        },
      },
    })

    throw new AuthServiceError('Invalid verification code.', 401, 'INVALID_TWO_FACTOR_CODE')
  }

  await prisma.session.deleteMany({ where: { userId: challenge.userId } })
  const session = await createPersistentSession(challenge.userId)

  await prisma.loginTwoFactorChallenge.update({
    where: { id: challenge.id },
    data: {
      consumedAt: now,
    },
  })

  return {
    type: 'session',
    user: toAuthUser(challenge.user),
    token: session.token,
    expiresAt: session.expiresAt,
  }
}

export async function logoutByToken(sessionToken: string) {
  if (!sessionToken) {
    return
  }

  const tokenHash = hashSessionToken(sessionToken)
  await prisma.session.deleteMany({ where: { tokenHash } })
}

export async function getSessionStateByToken(sessionToken: string): Promise<SessionState | null> {
  if (!sessionToken) {
    return null
  }

  const tokenHash = hashSessionToken(sessionToken)
  const now = new Date()

  const session = await prisma.session.findFirst({
    where: {
      tokenHash,
      expiresAt: {
        gt: now,
      },
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  })

  if (!session) {
    return null
  }

  if (shouldRotateSession(session.expiresAt)) {
    const rotated = await rotateSession(session.id)
    return {
      user: toAuthUser(session.user),
      expiresAt: rotated.expiresAt,
      rotatedToken: rotated.token,
    }
  }

  await prisma.session.update({
    where: { id: session.id },
    data: { lastUsedAt: now },
  })

  return {
    user: toAuthUser(session.user),
    expiresAt: session.expiresAt,
  }
}

export function getSessionCookieName() {
  return SESSION_COOKIE_NAME
}

export function buildSessionCookieOptions(expiresAt: Date) {
  const env = getServerEnv()

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  }
}

export function buildClearedSessionCookieOptions() {
  const env = getServerEnv()

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(0),
  }
}

/**
 * Read the session cookie from the current request and return the
 * authenticated user, or `null` when the session is missing / expired.
 */
export async function getAuthenticatedUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!token) return null
  const state = await getSessionStateByToken(token)
  return state?.user ?? null
}
