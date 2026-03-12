import { NextResponse } from 'next/server'
import {
  AuthServiceError,
  buildSessionCookieOptions,
  getSessionCookieName,
  loginUser,
  registerUser,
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

    await registerUser(body)

    // Auto-login after successful registration to keep the current UX flow.
    const session = await loginUser({
      email: body?.email,
      password: body?.password,
    })

    const response = NextResponse.json({
      ok: true,
      user: session.user,
    })

    response.cookies.set(getSessionCookieName(), session.token, buildSessionCookieOptions(session.expiresAt))

    return response
  } catch (error) {
    return toErrorResponse(error)
  }
}
