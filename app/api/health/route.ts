import { NextResponse } from 'next/server'
import { getServerEnv } from '@/lib/server/config/env'

export async function GET() {
  try {
    const env = getServerEnv()

    return NextResponse.json({
      status: 'ok',
      services: {
        database: !!env.DATABASE_URL,
        bitcoinRpc: !!(env.BITCOIN_RPC_URL || env.BITCOIN_RPC_HOST),
        lightning: !!(env.LND_GRPC_HOST || env.LIGHTNING_URL),
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
