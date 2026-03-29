import { NextResponse } from 'next/server'
import {
  AuthServiceError,
  buildSessionCookieOptions,
  getSessionCookieName,
  loginUser,
} from '@/lib/server/services/auth/service'

function toErrorResponse(error: unknown) {
  if (error instanceof AuthServiceError) {
    return NextResponse.json(
      {
        ok: false,
        code: error.code,
        message: error.message,
      },
      { status: error.status }
    )
  }

  return NextResponse.json(
    {
      ok: false,
      code: 'UNKNOWN_ERROR',
      message: 'Something went wrong. Please try again.',
    },
    { status: 500 }
  )
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const result = await loginUser(body)

    if (result.type === 'two-factor') {
      return NextResponse.json({
        ok: true,
        requiresTwoFactor: true,
        challengeId: result.challengeId,
        email: result.email,
        expiresAt: result.expiresAt.toISOString(),
      })
    }

    const response = NextResponse.json({
      ok: true,
      requiresTwoFactor: false,
      user: result.user,
    })

    response.cookies.set(getSessionCookieName(), result.token, buildSessionCookieOptions(result.expiresAt))

    return response
  } catch (error) {
    return toErrorResponse(error)
  }
}
