import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/server/services/auth/service'
import {
  getUserWalletSettings,
  SettingsServiceError,
  updateUserWalletSettings,
} from '@/lib/server/services/settings/service'

function toErrorResponse(error: unknown) {
  if (error instanceof SettingsServiceError) {
    return NextResponse.json(
      {
        ok: false,
        code: error.code,
        message: error.message,
      },
      { status: error.status },
    )
  }

  return NextResponse.json(
    {
      ok: false,
      code: 'UNKNOWN_ERROR',
      message: 'Something went wrong.',
    },
    { status: 500 },
  )
}

export async function GET() {
  const user = await getAuthenticatedUser()

  if (!user) {
    return NextResponse.json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401 })
  }

  try {
    const settings = await getUserWalletSettings(user.id)
    return NextResponse.json({ ok: true, settings })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser()

  if (!user) {
    return NextResponse.json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const settings = await updateUserWalletSettings(user.id, body)
    return NextResponse.json({ ok: true, settings })
  } catch (error) {
    return toErrorResponse(error)
  }
}