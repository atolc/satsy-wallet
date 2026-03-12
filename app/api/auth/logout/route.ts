import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  buildClearedSessionCookieOptions,
  getSessionCookieName,
  logoutByToken,
} from '@/lib/server/services/auth/service'

export async function POST() {
  const cookieName = getSessionCookieName()
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(cookieName)?.value

  if (sessionToken) {
    await logoutByToken(sessionToken)
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(cookieName, '', buildClearedSessionCookieOptions())
  return response
}
