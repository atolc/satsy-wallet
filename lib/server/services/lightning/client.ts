import { getServerEnv } from '@/lib/server/config/env'

export type LightningConnection = {
  socket: string
  cert: string
  macaroon: string
}

export class LightningClientConfigError extends Error {
  code: string

  constructor(message: string, code: string) {
    super(message)
    this.name = 'LightningClientConfigError'
    this.code = code
  }
}

export function getLightningConnectionConfig(): LightningConnection {
  const env = getServerEnv()
  const socket = env.LND_GRPC_HOST || (env.LIGHTNING_URL ? new URL(env.LIGHTNING_URL).host : '')
  const cert = env.LND_TLS_CERT_BASE64.trim()
  const macaroon = env.LND_MACAROON_BASE64.trim()

  if (!socket) {
    throw new LightningClientConfigError(
      'Lightning endpoint is not configured.',
      'LIGHTNING_ENDPOINT_MISSING',
    )
  }

  if (!cert) {
    throw new LightningClientConfigError(
      'Lightning TLS certificate is not configured.',
      'LIGHTNING_CERT_MISSING',
    )
  }

  if (!macaroon) {
    throw new LightningClientConfigError(
      'Lightning macaroon is not configured.',
      'LIGHTNING_MACAROON_MISSING',
    )
  }

  return { socket, cert, macaroon }
}

export function isLightningConfigured() {
  try {
    getLightningConnectionConfig()
    return true
  } catch {
    return false
  }
}

export async function getLightningClient() {
  const connection = getLightningConnectionConfig()

  const lnService = await import('ln-service')

  const auth = (lnService as { authenticatedLndGrpc: (args: LightningConnection) => { lnd: unknown } }).authenticatedLndGrpc({
    socket: connection.socket,
    cert: connection.cert,
    macaroon: connection.macaroon,
  })

  return auth.lnd
}
