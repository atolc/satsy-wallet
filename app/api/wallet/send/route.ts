import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/server/services/auth/service'
import * as walletService from '@/lib/server/services/wallet/service'

export async function POST(request: Request) {
  const user = await getAuthenticatedUser()
  if (!user) {
    return NextResponse.json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const result = await walletService.sendOnChain(user.id, body)
    return NextResponse.json({ ok: true, transaction: result })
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
