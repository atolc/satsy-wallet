import { getLightningClient } from './client'
import {
  createInvoice as lnCreateInvoice,
  pay as lnPay,
  decodePaymentRequest as lnDecode,
  getInvoice as lnGetInvoice,
  getWalletInfo as lnGetWalletInfo,
  getChannelBalance as lnGetChannelBalance,
} from 'ln-service'

// ── Create BOLT-11 invoice ──

export async function createLnInvoice(
  amountSats: number,
  memo?: string,
  expirySeconds: number = 3600,
) {
  const lnd = await getLightningClient()
  const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString()

  const invoice = await lnCreateInvoice({
    lnd,
    tokens: amountSats,
    description: memo || 'Satsy payment',
    expires_at: expiresAt,
  })

  return {
    paymentHash: invoice.id,
    paymentRequest: invoice.request,
    amountSats: invoice.tokens,
    expiresAt: new Date(expiresAt),
  }
}

// ── Pay a BOLT-11 invoice ──

export async function payLnInvoice(paymentRequest: string) {
  const lnd = await getLightningClient()

  const payment = await lnPay({ lnd, request: paymentRequest })

  return {
    paymentHash: payment.id,
    feeSats: payment.fee ?? 0,
    amountSats: payment.tokens,
    isConfirmed: payment.is_confirmed,
  }
}

// ── Decode a BOLT-11 payment request ──

export async function decodeLnPaymentRequest(paymentRequest: string) {
  const lnd = await getLightningClient()

  const decoded = await lnDecode({ lnd, request: paymentRequest })

  return {
    paymentHash: decoded.id,
    amountSats: decoded.tokens,
    description: decoded.description,
    expiresAt: decoded.expires_at,
    destination: decoded.destination,
  }
}

// ── Check invoice status by payment hash ──

export async function getLnInvoiceStatus(paymentHash: string) {
  const lnd = await getLightningClient()

  const invoice = await lnGetInvoice({ lnd, id: paymentHash })

  let status: 'open' | 'settled' | 'cancelled' | 'expired' = 'open'
  if (invoice.is_confirmed) status = 'settled'
  else if (invoice.is_canceled) status = 'cancelled'
  else if (new Date(invoice.expires_at) < new Date()) status = 'expired'

  return {
    paymentHash: invoice.id,
    status,
    amountSats: invoice.tokens,
    description: invoice.description,
    settledAt: invoice.confirmed_at ? new Date(invoice.confirmed_at) : null,
    paymentRequest: invoice.request,
  }
}

// ── Node info ──

export async function getLnNodeInfo() {
  const lnd = await getLightningClient()
  const info = await lnGetWalletInfo({ lnd })

  return {
    alias: info.alias,
    publicKey: info.public_key,
    activeChannels: info.active_channels_count,
    peers: info.peers_count,
  }
}

// ── Channel balance ──

export async function getLnChannelBalance() {
  const lnd = await getLightningClient()
  const balance = await lnGetChannelBalance({ lnd })

  return {
    balanceSats: balance.channel_balance,
    pendingSats: balance.pending_balance,
  }
}
