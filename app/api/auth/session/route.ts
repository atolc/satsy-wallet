import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  AuthServiceError,
  buildSessionCookieOptions,
  getSessionCookieName,
  getSessionStateByToken,
} from '@/lib/server/services/auth/service'

export async function GET() {
  try {
    const cookieName = getSessionCookieName()
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get(cookieName)?.value

    if (!sessionToken) {
      return NextResponse.json({
        ok: true,
        authenticated: false,
        user: null,
      })
    }

    const sessionState = await getSessionStateByToken(sessionToken)
    if (!sessionState) {
      return NextResponse.json({
        ok: true,
        authenticated: false,
        user: null,
      })
    }

    const response = NextResponse.json({
      ok: true,
      authenticated: true,
      user: sessionState.user,
    })

    if (sessionState.rotatedToken) {
      response.cookies.set(cookieName, sessionState.rotatedToken, buildSessionCookieOptions(sessionState.expiresAt))
    }

    return response
  } catch (error) {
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
}
