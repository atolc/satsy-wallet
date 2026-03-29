import { getServerEnv } from '@/lib/server/config/env'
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

type WalletDirResult = {
  wallets: Array<{ name: string }>
}

type LoadWalletResult = {
  name: string
  warning?: string
}

type CreateWalletResult = {
  name: string
  warning?: string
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

export async function listWallets(): Promise<string[]> {
  return callBitcoinRpc<string[]>('listwallets', [], { wallet: null })
}

export async function listWalletDir(): Promise<WalletDirResult> {
  return callBitcoinRpc<WalletDirResult>('listwalletdir', [], { wallet: null })
}

export async function loadWallet(walletName: string): Promise<LoadWalletResult> {
  return callBitcoinRpc<LoadWalletResult>('loadwallet', [walletName], { wallet: null })
}

export async function createWallet(walletName: string): Promise<CreateWalletResult> {
  return callBitcoinRpc<CreateWalletResult>('createwallet', [walletName], { wallet: null })
}

export async function ensureRpcWalletLoaded(walletName: string = getServerEnv().BITCOIN_RPC_WALLET) {
  const loadedWallets = await listWallets()
  if (loadedWallets.includes(walletName)) {
    return { name: walletName, state: 'loaded' as const }
  }

  const walletDir = await listWalletDir()
  const walletExists = walletDir.wallets.some((wallet) => wallet.name === walletName)

  if (walletExists) {
    try {
      await loadWallet(walletName)
      return { name: walletName, state: 'loaded' as const }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (message.toLowerCase().includes('already loaded')) {
        return { name: walletName, state: 'loaded' as const }
      }
      throw error
    }
  }

  await createWallet(walletName)
  return { name: walletName, state: 'created' as const }
}

export async function estimateFee(confTarget: number = 6): Promise<FeeEstimate> {
  return callBitcoinRpc<FeeEstimate>('estimatesmartfee', [confTarget])
}

export async function sendToAddress(
  address: string,
  amountBtc: number,
  comment?: string,
  confTarget?: number,
): Promise<string> {
  const params: (string | number | boolean)[] = [
    address,
    amountBtc,
    comment || '',
    '',
    false,
  ]
  if (confTarget && confTarget > 0) {
    params.push(confTarget)
  }
  return callBitcoinRpc<string>('sendtoaddress', params)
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

// ── UTXO management ──

export type UTXO = {
  txid: string
  vout: number
  address: string
  label?: string
  scriptPubKey: string
  amount: number // BTC
  confirmations: number
  spendable: boolean
  solvable: boolean
  safe: boolean
}

type FundRawOptions = {
  add_inputs?: boolean
  changeAddress?: string
  conf_target?: number
  estimate_mode?: string
  fee_rate?: number
}

export type FundRawResult = {
  hex: string
  fee: number // BTC
  changepos: number
}

export type SignRawResult = {
  hex: string
  complete: boolean
  errors?: Array<{ txid: string; vout: number; error: string }>
}

export async function listUnspent(
  minConf: number = 0,
  maxConf: number = 9999999,
  addresses: string[] = [],
): Promise<UTXO[]> {
  return callBitcoinRpc<UTXO[]>('listunspent', [minConf, maxConf, addresses])
}

export async function createRawTransaction(
  inputs: Array<{ txid: string; vout: number }>,
  outputs: Record<string, number>,
): Promise<string> {
  return callBitcoinRpc<string>('createrawtransaction', [inputs, outputs])
}

export async function fundRawTransaction(
  hex: string,
  options: FundRawOptions = {},
): Promise<FundRawResult> {
  return callBitcoinRpc<FundRawResult>('fundrawtransaction', [hex, options])
}

export async function signRawTransaction(hex: string): Promise<SignRawResult> {
  return callBitcoinRpc<SignRawResult>('signrawtransactionwithwallet', [hex])
}

export async function sendRawTransaction(hex: string): Promise<string> {
  return callBitcoinRpc<string>('sendrawtransaction', [hex])
}
