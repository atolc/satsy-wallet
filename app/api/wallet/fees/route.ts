import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/server/services/auth/service'
import * as walletService from '@/lib/server/services/wallet/service'

export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user) {
    return NextResponse.json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401 })
  }

  try {
    const fees = await walletService.getFeeEstimates()
    return NextResponse.json({ ok: true, fees })
  } catch {
    return NextResponse.json(
      { ok: false, code: 'FEE_ESTIMATE_FAILED', message: 'Unable to estimate fees.' },
      { status: 502 },
    )
  }
}
