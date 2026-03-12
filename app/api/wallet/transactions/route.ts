import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/server/services/auth/service'
import * as walletService from '@/lib/server/services/wallet/service'

export async function GET(request: Request) {
  const user = await getAuthenticatedUser()
  if (!user) {
    return NextResponse.json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 20))

    const result = await walletService.getTransactions(user.id, page, limit)
    return NextResponse.json({ ok: true, ...result })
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
