declare module 'ln-service' {
  export interface LndAuthentication {
    lnd: unknown
  }

  export function authenticatedLndGrpc(args: {
    socket: string
    cert: string
    macaroon: string
  }): LndAuthentication

  export function createInvoice(args: {
    lnd: unknown
    tokens?: number
    description?: string
    expires_at?: string
    is_including_private_channels?: boolean
  }): Promise<{
    id: string
    request: string
    tokens: number
    created_at: string
    description: string
  }>

  export function pay(args: {
    lnd: unknown
    request: string
    max_fee?: number
  }): Promise<{
    id: string
    fee: number
    fee_mtokens: string
    tokens: number
    is_confirmed: boolean
    confirmed_at: string
  }>

  export function decodePaymentRequest(args: {
    lnd: unknown
    request: string
  }): Promise<{
    id: string
    tokens: number
    description: string
    expires_at: string
    destination: string
    mtokens: string
  }>

  export function getInvoice(args: {
    lnd: unknown
    id: string
  }): Promise<{
    id: string
    is_confirmed: boolean
    is_canceled: boolean
    tokens: number
    description: string
    confirmed_at?: string
    expires_at: string
    request: string
  }>

  export function getWalletInfo(args: {
    lnd: unknown
  }): Promise<{
    alias: string
    public_key: string
    active_channels_count: number
    peers_count: number
    version: string
  }>

  export function getChannelBalance(args: {
    lnd: unknown
  }): Promise<{
    channel_balance: number
    pending_balance: number
  }>
}
