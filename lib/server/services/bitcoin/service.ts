import { callBitcoinRpc } from './client'

// ── Types for Bitcoin Core RPC responses ──

type AddressInfo = {
  isvalid: boolean
  address: string
  scriptPubKey: string
  isscript: boolean
  iswitness: boolean
}

export type WalletTransaction = {
  address: string
  category: 'send' | 'receive' | 'generate' | 'immature' | 'orphan'
  amount: number
  label?: string
  vout: number
  fee?: number
  confirmations: number
  blockhash?: string
  blockheight?: number
  blockindex?: number
  blocktime?: number
  txid: string
  time: number
  timereceived: number
}

type FeeEstimate = {
  feerate?: number
  errors?: string[]
  blocks: number
}

type TransactionDetail = {
  amount: number
  fee?: number
  confirmations: number
  txid: string
  time: number
  details: WalletTransaction[]
}

type BlockchainInfo = {
  chain: string
  blocks: number
  headers: number
  bestblockhash: string
  difficulty: number
  time: number
  mediantime: number
  verificationprogress: number
  initialblockdownload: boolean
}

// ── Unit conversion ──

export function btcToSats(btc: number): bigint {
  return BigInt(Math.round(btc * 1e8))
}

export function satsToBtc(sats: bigint): number {
  return Number(sats) / 1e8
}

// ── Bitcoin Core RPC wrappers ──

export async function getNewAddress(label: string = ''): Promise<string> {
  return callBitcoinRpc<string>('getnewaddress', [label, 'bech32'])
}

export async function validateAddress(address: string): Promise<AddressInfo> {
  return callBitcoinRpc<AddressInfo>('validateaddress', [address])
}

export async function getBlockchainInfo(): Promise<BlockchainInfo> {
  return callBitcoinRpc<BlockchainInfo>('getblockchaininfo')
}

export async function estimateFee(confTarget: number = 6): Promise<FeeEstimate> {
  return callBitcoinRpc<FeeEstimate>('estimatesmartfee', [confTarget])
}

export async function sendToAddress(
  address: string,
  amountBtc: number,
  comment?: string,
): Promise<string> {
  return callBitcoinRpc<string>('sendtoaddress', [
    address,
    amountBtc,
    comment || '',
    '',
    false,
  ])
}

export async function getTransaction(txid: string): Promise<TransactionDetail> {
  return callBitcoinRpc<TransactionDetail>('gettransaction', [txid])
}

export async function listTransactions(
  label: string = '*',
  count: number = 100,
  skip: number = 0,
): Promise<WalletTransaction[]> {
  return callBitcoinRpc<WalletTransaction[]>('listtransactions', [label, count, skip, true])
}
