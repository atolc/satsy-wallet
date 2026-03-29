import { getServerEnv } from '@/lib/server/config/env'

type BitcoinCommandParams = string | number | boolean | object | null
type BitcoinRpcOptions = {
  wallet?: string | null
}

type BitcoinRpcResponse<T> = {
  result: T
  error: { code: number; message: string } | null
  id: string
}

function getBitcoinRpcEndpoint(wallet?: string | null) {
  const env = getServerEnv()
  const baseUrl = env.BITCOIN_RPC_URL
    ? env.BITCOIN_RPC_URL.replace(/\/$/, '')
    : `http://${env.BITCOIN_RPC_HOST}:${env.BITCOIN_RPC_PORT}`

  if (wallet === null) {
    return baseUrl
  }

  const walletName = wallet ?? env.BITCOIN_RPC_WALLET
  const walletSegment = walletName ? `/wallet/${walletName}` : ''
  return `${baseUrl}${walletSegment}`
}

export async function callBitcoinRpc<T = unknown>(
  method: string,
  params: BitcoinCommandParams[] = [],
  options: BitcoinRpcOptions = {},
): Promise<T> {
  const env = getServerEnv()
  const endpoint = getBitcoinRpcEndpoint(options.wallet)

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Basic ${Buffer.from(`${env.BITCOIN_RPC_USERNAME}:${env.BITCOIN_RPC_PASSWORD}`).toString('base64')}`,
    },
    body: JSON.stringify({
      jsonrpc: '1.0',
      id: 'satsy-rpc',
      method,
      params,
    }),
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(`Bitcoin RPC request failed with status ${response.status}`)
  }

  const body = (await response.json()) as BitcoinRpcResponse<T>

  if (body.error) {
    throw new Error(`Bitcoin RPC error (${body.error.code}): ${body.error.message}`)
  }

  return body.result
}
