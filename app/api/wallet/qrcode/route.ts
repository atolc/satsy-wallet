import { NextResponse } from 'next/server'
import { toDataUrl } from '@/lib/server/services/qrcode/service'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const value = body?.value

    if (!value || typeof value !== 'string' || value.length > 2000) {
      return NextResponse.json(
        { ok: false, code: 'VALIDATION_ERROR', message: 'Invalid QR value.' },
        { status: 400 },
      )
    }

    const dataUrl = await toDataUrl(value)
    return NextResponse.json({ ok: true, dataUrl })
  } catch {
    return NextResponse.json(
      { ok: false, code: 'QR_FAILED', message: 'Unable to generate QR code.' },
      { status: 500 },
    )
  }
}
