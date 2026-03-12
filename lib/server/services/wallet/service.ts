import { z } from 'zod'
import { prisma } from '@/lib/server/db/prisma'
import * as bitcoin from '@/lib/server/services/bitcoin/service'
import * as lightning from '@/lib/server/services/lightning/service'

// ── Error class ──

export class WalletServiceError extends Error {
  status: number
  code: string

  constructor(message: string, status: number, code: string) {
    super(message)
    this.name = 'WalletServiceError'
    this.status = status
    this.code = code
  }
}

// ── Helpers ──

function userLabel(userId: string) {
  return `user_${userId}`
}

function toWalletResponse(
  wallet: { id: string },
  balance: { balanceSats: bigint; pendingSats: bigint },
  address: string,
) {
  return {
    id: wallet.id,
    balanceSats: balance.balanceSats.toString(),
    pendingSats: balance.pendingSats.toString(),
    address,
  }
}

// ── Wallet CRUD ──

export async function createWallet(userId: string) {
  const existing = await prisma.wallet.findUnique({ where: { userId } })
  if (existing) {
    throw new WalletServiceError('Wallet already exists.', 409, 'WALLET_EXISTS')
  }

  const address = await bitcoin.getNewAddress(userLabel(userId))

  return prisma.wallet.create({
    data: {
      userId,
      addresses: { create: { address, label: 'Default' } },
    },
    include: { addresses: true },
  })
}

export async function getWallet(userId: string) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
    include: {
      addresses: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  })

  if (!wallet) {
    throw new WalletServiceError(
      'Wallet not found. Please create a wallet first.',
      404,
      'WALLET_NOT_FOUND',
    )
  }

  return wallet
}

export async function getOrCreateWallet(userId: string) {
  const existing = await prisma.wallet.findUnique({
    where: { userId },
    include: { addresses: { orderBy: { createdAt: 'desc' }, take: 1 } },
  })

  if (existing) return existing
  return createWallet(userId)
}

// ── Balance (ledger-based) ──

export async function getBalance(userId: string) {
  const wallet = await getOrCreateWallet(userId)

  const transactions = await prisma.transaction.findMany({
    where: { walletId: wallet.id },
    select: { direction: true, amountSats: true, feeSats: true, status: true },
  })

  let balanceSats = 0n
  let pendingSats = 0n

  for (const tx of transactions) {
    if (tx.direction === 'receive' && tx.status === 'confirmed') {
      balanceSats += tx.amountSats
    } else if (
      tx.direction === 'send' &&
      (tx.status === 'confirmed' || tx.status === 'pending')
    ) {
      balanceSats -= tx.amountSats + tx.feeSats
    }
    if (tx.direction === 'receive' && tx.status === 'pending') {
      pendingSats += tx.amountSats
    }
  }

  return {
    balanceSats: balanceSats < 0n ? 0n : balanceSats,
    pendingSats,
  }
}

// ── Wallet info (balance + address) ──

export async function getWalletInfo(userId: string) {
  const wallet = await getOrCreateWallet(userId)

  // Best-effort sync before returning balance
  await syncOnChainTransactions(userId).catch(() => {})
  await syncLightningInvoices(userId).catch(() => {})

  const balance = await getBalance(userId)
  const address = wallet.addresses[0]?.address ?? (await generateNewAddress(userId))

  return toWalletResponse(wallet, balance, address)
}

// ── Address management ──

export async function getReceiveAddress(userId: string): Promise<string> {
  const wallet = await getOrCreateWallet(userId)
  const latest = wallet.addresses[0]
  if (latest) return latest.address
  return generateNewAddress(userId)
}

export async function generateNewAddress(userId: string): Promise<string> {
  const wallet = await getOrCreateWallet(userId)
  const address = await bitcoin.getNewAddress(userLabel(userId))

  await prisma.walletAddress.create({
    data: { walletId: wallet.id, address },
  })

  return address
}

// ── Send on-chain ──

const sendSchema = z.object({
  address: z.string().min(1, 'Address is required.'),
  amountSats: z.number().int().positive('Amount must be positive.'),
  feePriority: z.enum(['low', 'medium', 'high']).default('medium'),
  memo: z.string().max(200).optional(),
})

export async function sendOnChain(userId: string, input: unknown) {
  const parsed = sendSchema.safeParse(input)
  if (!parsed.success) {
    throw new WalletServiceError(
      parsed.error.issues[0]?.message ?? 'Invalid send data.',
      400,
      'VALIDATION_ERROR',
    )
  }

  const { address, amountSats, feePriority, memo } = parsed.data

  const addrInfo = await bitcoin.validateAddress(address)
  if (!addrInfo.isvalid) {
    throw new WalletServiceError('Invalid Bitcoin address.', 400, 'INVALID_ADDRESS')
  }

  // Get wallet and ALL user-owned addresses for UTXO isolation
  const wallet = await getOrCreateWallet(userId)
  const walletAddresses = await prisma.walletAddress.findMany({
    where: { walletId: wallet.id },
    select: { address: true },
    orderBy: { createdAt: 'desc' },
  })

  if (walletAddresses.length === 0) {
    throw new WalletServiceError('No receiving address configured.', 500, 'NO_ADDRESS')
  }

  const userAddresses = walletAddresses.map((a: { address: string }) => a.address)
  const changeAddress = userAddresses[0]

  // Map priority to conf_target
  const confTargetMap = { low: 12, medium: 6, high: 2 } as const
  const confTarget = confTargetMap[feePriority]

  // Get fee rate for coin-selection estimate (BTC/kvB → sat/vB: × 1e5)
  const feeEstimate = await bitcoin.estimateFee(confTarget)
  const feeRateSatPerVb = feeEstimate.feerate
    ? Math.max(1, Math.ceil(feeEstimate.feerate * 1e5))
    : 2 // fallback 2 sat/vB

  // Fetch only UTXOs for this user's addresses — UTXO isolation gate
  const utxos = await bitcoin.listUnspent(0, 9999999, userAddresses)
  const spendable = utxos.filter((u) => u.spendable && u.safe)

  if (spendable.length === 0) {
    throw new WalletServiceError('No spendable funds.', 400, 'INSUFFICIENT_BALANCE')
  }

  // Greedy coin selection, largest first, with P2WPKH vbyte budget + 10% buffer
  // overhead: 10 vB | input: 68 vB (P2WPKH) | output: 31 vB
  const OVERHEAD_VB = 10
  const INPUT_VB = 68
  const OUTPUT_VB = 31

  const sorted = [...spendable].sort((a, b) => b.amount - a.amount)
  const selected: typeof sorted = []
  let selectedSats = 0n

  for (const utxo of sorted) {
    selected.push(utxo)
    selectedSats += bitcoin.btcToSats(utxo.amount)
    const estimatedVb = OVERHEAD_VB + INPUT_VB * selected.length + OUTPUT_VB * 2
    const estimatedFee = BigInt(Math.ceil(estimatedVb * feeRateSatPerVb * 1.1))
    if (selectedSats >= BigInt(amountSats) + estimatedFee) break
  }

  const finalVb = OVERHEAD_VB + INPUT_VB * selected.length + OUTPUT_VB * 2
  const finalFeeEstimate = BigInt(Math.ceil(finalVb * feeRateSatPerVb * 1.1))

  if (selectedSats < BigInt(amountSats) + finalFeeEstimate) {
    throw new WalletServiceError('Insufficient balance.', 400, 'INSUFFICIENT_BALANCE')
  }

  // Build raw transaction with only the selected user UTXOs
  const amountBtc = bitcoin.satsToBtc(BigInt(amountSats))
  const rawHex = await bitcoin.createRawTransaction(
    selected.map((u) => ({ txid: u.txid, vout: u.vout })),
    { [address]: amountBtc },
  )

  // Fund: add change output + compute exact fee; no extra inputs (UTXO isolation enforced)
  let funded: { hex: string; fee: number; changepos: number }
  try {
    funded = await bitcoin.fundRawTransaction(rawHex, {
      add_inputs: false,
      changeAddress,
      conf_target: confTarget,
    })
  } catch {
    throw new WalletServiceError('Insufficient balance after fees.', 400, 'INSUFFICIENT_BALANCE')
  }

  // Sign with wallet's private keys
  const signed = await bitcoin.signRawTransaction(funded.hex)
  if (!signed.complete) {
    throw new WalletServiceError('Failed to sign transaction.', 500, 'SIGN_FAILED')
  }

  // Broadcast
  const txid = await bitcoin.sendRawTransaction(signed.hex)
  const feeSats = bitcoin.btcToSats(funded.fee)

  const transaction = await prisma.transaction.create({
    data: {
      walletId: wallet.id,
      paymentType: 'onchain',
      direction: 'send',
      amountSats: BigInt(amountSats),
      feeSats,
      status: 'pending',
      txHash: txid,
      address,
      memo,
      confirmations: 0,
    },
  })

  return {
    id: transaction.id,
    txHash: txid,
    amountSats: transaction.amountSats.toString(),
    feeSats: transaction.feeSats.toString(),
    status: transaction.status,
  }
}

// ── Lightning — Create invoice ──

const createInvoiceSchema = z.object({
  amountSats: z
    .number()
    .int()
    .positive('Amount must be positive.')
    .max(4_294_967, 'Amount too large for Lightning.'),
  memo: z.string().max(200).optional(),
  expirySeconds: z.number().int().min(60).max(86400).default(3600),
})

export async function createInvoice(userId: string, input: unknown) {
  const parsed = createInvoiceSchema.safeParse(input)
  if (!parsed.success) {
    throw new WalletServiceError(
      parsed.error.issues[0]?.message ?? 'Invalid invoice data.',
      400,
      'VALIDATION_ERROR',
    )
  }

  const { amountSats, memo, expirySeconds } = parsed.data
  const wallet = await getOrCreateWallet(userId)

  const invoice = await lightning.createLnInvoice(amountSats, memo, expirySeconds)

  await prisma.lnInvoice.create({
    data: {
      walletId: wallet.id,
      paymentHash: invoice.paymentHash,
      paymentRequest: invoice.paymentRequest,
      amountSats: BigInt(invoice.amountSats),
      memo,
      expiresAt: invoice.expiresAt,
    },
  })

  return {
    paymentHash: invoice.paymentHash,
    paymentRequest: invoice.paymentRequest,
    amountSats,
    expiresAt: invoice.expiresAt.toISOString(),
  }
}

// ── Lightning — Pay invoice ──

const payInvoiceSchema = z.object({
  paymentRequest: z.string().min(1, 'Payment request is required.'),
})

export async function payLnInvoice(userId: string, input: unknown) {
  const parsed = payInvoiceSchema.safeParse(input)
  if (!parsed.success) {
    throw new WalletServiceError(
      parsed.error.issues[0]?.message ?? 'Invalid payment data.',
      400,
      'VALIDATION_ERROR',
    )
  }

  const { paymentRequest } = parsed.data

  const decoded = await lightning.decodeLnPaymentRequest(paymentRequest)
  if (decoded.amountSats <= 0) {
    throw new WalletServiceError('Invoice has no amount specified.', 400, 'ZERO_AMOUNT_INVOICE')
  }

  const { balanceSats } = await getBalance(userId)
  // Add a routing fee buffer (1% of amount + 100 sats minimum) to avoid confusing
  // LND errors when routing fees push the total past the available balance.
  const routingFeeBuffer = BigInt(decoded.amountSats) / 100n + 100n
  if (BigInt(decoded.amountSats) + routingFeeBuffer > balanceSats) {
    throw new WalletServiceError('Insufficient balance.', 400, 'INSUFFICIENT_BALANCE')
  }

  const wallet = await getOrCreateWallet(userId)
  const payment = await lightning.payLnInvoice(paymentRequest)

  const transaction = await prisma.transaction.create({
    data: {
      walletId: wallet.id,
      paymentType: 'lightning',
      direction: 'send',
      amountSats: BigInt(payment.amountSats),
      feeSats: BigInt(payment.feeSats),
      status: payment.isConfirmed ? 'confirmed' : 'pending',
      paymentHash: payment.paymentHash,
      memo: decoded.description || null,
    },
  })

  return {
    id: transaction.id,
    paymentHash: payment.paymentHash,
    amountSats: payment.amountSats.toString(),
    feeSats: payment.feeSats.toString(),
    status: transaction.status,
  }
}

// ── Lightning — Decode payment request ──

export async function decodePaymentRequest(paymentRequest: string) {
  if (!paymentRequest || typeof paymentRequest !== 'string') {
    throw new WalletServiceError('Payment request is required.', 400, 'VALIDATION_ERROR')
  }
  return lightning.decodeLnPaymentRequest(paymentRequest)
}

// ── Fee estimates ──

export async function getFeeEstimates() {
  const [high, medium, low] = await Promise.all([
    bitcoin.estimateFee(2),
    bitcoin.estimateFee(6),
    bitcoin.estimateFee(12),
  ])

  const toSatPerVb = (feerate?: number) => {
    if (!feerate || feerate <= 0) return 1
    return Math.ceil((feerate * 1e8) / 1000)
  }

  return {
    high: { satPerVb: toSatPerVb(high.feerate), blocks: 2 },
    medium: { satPerVb: toSatPerVb(medium.feerate), blocks: 6 },
    low: { satPerVb: toSatPerVb(low.feerate), blocks: 12 },
  }
}

// ── Transaction history ──

export async function getTransactions(userId: string, page: number = 1, limit: number = 20) {
  const wallet = await getOrCreateWallet(userId)
  const skip = (page - 1) * limit

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.transaction.count({ where: { walletId: wallet.id } }),
  ])

  return {
    transactions: transactions.map((tx) => ({
      id: tx.id,
      paymentType: tx.paymentType,
      direction: tx.direction,
      amountSats: tx.amountSats.toString(),
      feeSats: tx.feeSats.toString(),
      status: tx.status,
      txHash: tx.txHash,
      paymentHash: tx.paymentHash,
      address: tx.address,
      memo: tx.memo,
      confirmations: tx.confirmations,
      createdAt: tx.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}

// ── Sync on-chain transactions from Bitcoin Core ──

export async function syncOnChainTransactions(userId: string) {
  const wallet = await getOrCreateWallet(userId)

  // Sync incoming transactions by user label
  const rpcTxs = await bitcoin.listTransactions(userLabel(userId))

  for (const rpcTx of rpcTxs) {
    if (rpcTx.category !== 'receive') continue

    const existing = await prisma.transaction.findFirst({
      where: {
        walletId: wallet.id,
        txHash: rpcTx.txid,
        direction: 'receive',
      },
    })

    if (existing) {
      const newStatus = rpcTx.confirmations >= 1 ? 'confirmed' : 'pending'
      if (existing.confirmations !== rpcTx.confirmations || existing.status !== newStatus) {
        await prisma.transaction.update({
          where: { id: existing.id },
          data: { confirmations: rpcTx.confirmations, status: newStatus },
        })
      }
    } else {
      await prisma.transaction.create({
        data: {
          walletId: wallet.id,
          paymentType: 'onchain',
          direction: 'receive',
          amountSats: bitcoin.btcToSats(rpcTx.amount),
          feeSats: 0n,
          status: rpcTx.confirmations >= 1 ? 'confirmed' : 'pending',
          txHash: rpcTx.txid,
          address: rpcTx.address,
          confirmations: rpcTx.confirmations,
        },
      })
    }
  }

  // Update pending outgoing transactions
  const pendingSends = await prisma.transaction.findMany({
    where: {
      walletId: wallet.id,
      direction: 'send',
      paymentType: 'onchain',
      status: 'pending',
    },
  })

  for (const tx of pendingSends) {
    if (!tx.txHash) continue
    try {
      const rpcTx = await bitcoin.getTransaction(tx.txHash)
      const newStatus = rpcTx.confirmations >= 1 ? 'confirmed' : 'pending'
      if (tx.confirmations !== rpcTx.confirmations || tx.status !== newStatus) {
        await prisma.transaction.update({
          where: { id: tx.id },
          data: { confirmations: rpcTx.confirmations, status: newStatus },
        })
      }
    } catch {
      // Transaction may have been dropped from mempool
    }
  }
}

// ── Sync Lightning invoice statuses ──

export async function syncLightningInvoices(userId: string) {
  const wallet = await getOrCreateWallet(userId)

  const openInvoices = await prisma.lnInvoice.findMany({
    where: { walletId: wallet.id, status: 'open' },
  })

  for (const inv of openInvoices) {
    try {
      const status = await lightning.getLnInvoiceStatus(inv.paymentHash)

      if (status.status !== 'open') {
        await prisma.lnInvoice.update({
          where: { id: inv.id },
          data: { status: status.status, settledAt: status.settledAt },
        })

        // Credit the user when an invoice settles
        if (status.status === 'settled') {
          const existingTx = await prisma.transaction.findFirst({
            where: {
              walletId: wallet.id,
              paymentHash: inv.paymentHash,
              direction: 'receive',
            },
          })

          if (!existingTx) {
            await prisma.transaction.create({
              data: {
                walletId: wallet.id,
                paymentType: 'lightning',
                direction: 'receive',
                amountSats: inv.amountSats,
                feeSats: 0n,
                status: 'confirmed',
                paymentHash: inv.paymentHash,
                memo: inv.memo,
              },
            })
          }
        }
      }
    } catch {
      // Skip invoices that can't be queried
    }
  }
}
