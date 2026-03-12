import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/server/services/auth/service'
import * as walletService from '@/lib/server/services/wallet/service'

export async function POST() {
  const user = await getAuthenticatedUser()
  if (!user) {
    return NextResponse.json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401 })
  }

  try {
    const address = await walletService.generateNewAddress(user.id)
    return NextResponse.json({ ok: true, address })
  } catch (error) {
    if (error instanceof walletService.WalletServiceError) {
      return NextResponse.json(
        { ok: false, code: error.code, message: error.message },
        { status: error.status },
      )
    }
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: 'Something went wrong.' },
      { status: 500 },
    )
  }
}
