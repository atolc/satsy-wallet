import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/server/services/auth/service'
import { getNotificationCapabilities } from '@/lib/server/services/notifications/service'

export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user) {
    return NextResponse.json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401 })
  }

  try {
    const capabilities = getNotificationCapabilities()
    return NextResponse.json({ ok: true, capabilities })
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: error instanceof Error ? error.message : 'Something went wrong.',
      },
      { status: 500 },
    )
  }
}