const requiredEnv = [
  'DATABASE_URL',
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'POSTGRES_DB',
  'POSTGRES_PORT',
  'BITCOIN_RPC_USERNAME',
  'BITCOIN_RPC_PASSWORD',
] as const

type RequiredEnvKey = (typeof requiredEnv)[number]

type ServerEnv = {
  NODE_ENV: string
  APP_URL: string
  AUTH_SESSION_SECRET: string
  AUTH_SESSION_TTL_DAYS: string
  DATABASE_URL: string
  POSTGRES_HOST: string
  POSTGRES_PORT: string
  POSTGRES_USER: string
  POSTGRES_PASSWORD: string
  POSTGRES_DB: string
  BITCOIN_RPC_HOST: string
  BITCOIN_RPC_PORT: string
  BITCOIN_RPC_URL: string
  BITCOIN_RPC_USERNAME: string
  BITCOIN_RPC_PASSWORD: string
  BITCOIN_RPC_WALLET: string
  LND_GRPC_HOST: string
  LIGHTNING_URL: string
  LND_TLS_CERT_BASE64: string
  LND_MACAROON_BASE64: string
  SMTP_HOST: string
  SMTP_PORT: string
  SMTP_USER: string
  SMTP_PASSWORD: string
  SMTP_FROM_EMAIL: string
  SMTP_FROM_NAME: string
  SMTP_SECURE: string
}

let cachedEnv: ServerEnv | null = null

function assertRequiredVars(env: NodeJS.ProcessEnv) {
  const missing: string[] = requiredEnv.filter((key) => !env[key])

  const hasBitcoinEndpoint = Boolean(env.BITCOIN_RPC_URL || (env.BITCOIN_RPC_HOST && env.BITCOIN_RPC_PORT))
  if (!hasBitcoinEndpoint) {
    missing.push('BITCOIN_RPC_URL or BITCOIN_RPC_HOST+BITCOIN_RPC_PORT')
  }

  const hasLightningEndpoint = Boolean(env.LND_GRPC_HOST || env.LIGHTNING_URL)
  if (!hasLightningEndpoint) {
    missing.push('LND_GRPC_HOST or LIGHTNING_URL')
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv
  }

  assertRequiredVars(process.env as NodeJS.ProcessEnv & Record<RequiredEnvKey, string>)

  cachedEnv = {
    NODE_ENV: process.env.NODE_ENV ?? 'development',
    APP_URL: process.env.APP_URL ?? 'http://localhost:3000',
    AUTH_SESSION_SECRET: process.env.AUTH_SESSION_SECRET ?? '',
    AUTH_SESSION_TTL_DAYS: process.env.AUTH_SESSION_TTL_DAYS ?? '30',
    DATABASE_URL: process.env.DATABASE_URL as string,
    POSTGRES_HOST: process.env.POSTGRES_HOST ?? 'localhost',
    POSTGRES_PORT: process.env.POSTGRES_PORT as string,
    POSTGRES_USER: process.env.POSTGRES_USER as string,
    POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD as string,
    POSTGRES_DB: process.env.POSTGRES_DB as string,
    BITCOIN_RPC_HOST: process.env.BITCOIN_RPC_HOST as string,
    BITCOIN_RPC_PORT: process.env.BITCOIN_RPC_PORT as string,
    BITCOIN_RPC_URL: process.env.BITCOIN_RPC_URL ?? '',
    BITCOIN_RPC_USERNAME: process.env.BITCOIN_RPC_USERNAME as string,
    BITCOIN_RPC_PASSWORD: process.env.BITCOIN_RPC_PASSWORD as string,
    BITCOIN_RPC_WALLET: process.env.BITCOIN_RPC_WALLET ?? 'default',
    LND_GRPC_HOST: process.env.LND_GRPC_HOST ?? '',
    LIGHTNING_URL: process.env.LIGHTNING_URL ?? '',
    LND_TLS_CERT_BASE64: process.env.LND_TLS_CERT_BASE64 ?? '',
    LND_MACAROON_BASE64: process.env.LND_MACAROON_BASE64 ?? '',
    SMTP_HOST: process.env.SMTP_HOST ?? '',
    SMTP_PORT: process.env.SMTP_PORT ?? '',
    SMTP_USER: process.env.SMTP_USER ?? '',
    SMTP_PASSWORD: process.env.SMTP_PASSWORD ?? '',
    SMTP_FROM_EMAIL: process.env.SMTP_FROM_EMAIL ?? '',
    SMTP_FROM_NAME: process.env.SMTP_FROM_NAME ?? '',
    SMTP_SECURE: process.env.SMTP_SECURE ?? 'true',
  }

  return cachedEnv
}
