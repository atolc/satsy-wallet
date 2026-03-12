import { getServerEnv } from '@/lib/server/config/env'

export type LightningConnection = {
  socket: string
  cert: string
  macaroon: string
}

export async function getLightningClient() {
  const env = getServerEnv()
  const lightningSocket = env.LND_GRPC_HOST || (env.LIGHTNING_URL ? new URL(env.LIGHTNING_URL).host : '')

  const lnService = await import('ln-service')

  const auth = (lnService as { authenticatedLndGrpc: (args: LightningConnection) => { lnd: unknown } }).authenticatedLndGrpc({
    socket: lightningSocket,
    cert: env.LND_TLS_CERT_BASE64,
    macaroon: env.LND_MACAROON_BASE64,
  })

  return auth.lnd
}
