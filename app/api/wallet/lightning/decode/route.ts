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
    const decoded = await walletService.decodePaymentRequest(body?.paymentRequest)
    return NextResponse.json({ ok: true, decoded })
  } catch (error) {
    if (error instanceof walletService.WalletServiceError) {
      return NextResponse.json(
        { ok: false, code: error.code, message: error.message },
        { status: error.status },
      )
    }
    return NextResponse.json(
      { ok: false, code: 'DECODE_FAILED', message: 'Unable to decode payment request.' },
      { status: 400 },
    )
  }
}
