import { z } from 'zod'
import { prisma } from '@/lib/server/db/prisma'
import * as bitcoin from '@/lib/server/services/bitcoin/service'
import * as lightning from '@/lib/server/services/lightning/service'

const MAX_ONCHAIN_SYNC_ITEMS = 500
let nodeWalletReadyPromise: Promise<void> | null = null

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

function userLabel(userId: string) {
  return `user_${userId}`
}

function toWalletResponse(
  balance: { balanceSats: bigint; pendingSats: bigint },
  address: string,
  capabilities: { lightningEnabled: boolean; lightningReason: string | null },
) {
  return {
    balanceSats: balance.balanceSats.toString(),
    pendingSats: balance.pendingSats.toString(),
    address,
    capabilities,
  }
}

async function getLightningCapabilities() {
  const capability = await lightning.getLightningCapability()

  return {
    lightningEnabled: capability.enabled,
    lightningReason: capability.reason,
  }
}

async function ensureLightningEnabled() {
  const capability = await lightning.getLightningCapability()
  if (!capability.enabled) {
    throw new WalletServiceError(
      capability.reason ?? 'Lightning is currently unavailable.',
      503,
      'LIGHTNING_UNAVAILABLE',
    )
  }
}

async function ensureNodeWalletReadyInternal(): Promise<void> {
  await bitcoin.ensureRpcWalletLoaded()
}

export async function ensureNodeWalletReady() {
  if (!nodeWalletReadyPromise) {
    nodeWalletReadyPromise = ensureNodeWalletReadyInternal().catch((error) => {
      nodeWalletReadyPromise = null
      throw error
    })
  }

  return nodeWalletReadyPromise
}

async function getUserAddresses(userId: string) {
  await ensureNodeWalletReady()
  const addresses = await prisma.walletAddress.findMany({
    where: {
      userId,
    },
    orderBy: { createdAt: 'desc' },
  })

  return addresses
}

export async function getBalance(userId: string) {
  await ensureNodeWalletReady()

  const transactions = await prisma.transaction.findMany({
    where: { userId },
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

export async function getWalletInfo(userId: string) {
  const addresses = await getUserAddresses(userId)
  const capabilities = await getLightningCapabilities()

  await syncOnChainTransactions(userId).catch(() => {})
  if (capabilities.lightningEnabled) {
    await syncLightningInvoices(userId).catch(() => {})
  }

  const balance = await getBalance(userId)
  const address = addresses[0]?.address ?? (await generateNewAddress(userId))

  return toWalletResponse(balance, address, capabilities)
}

export async function getReceiveAddress(userId: string): Promise<string> {
  const addresses = await getUserAddresses(userId)
  const latest = addresses[0]
  if (latest) {
    return latest.address
  }

  return generateNewAddress(userId)
}

export async function generateNewAddress(userId: string): Promise<string> {
  await ensureNodeWalletReady()
  const label = userLabel(userId)
  const address = await bitcoin.getNewAddress(label)

  await prisma.walletAddress.create({
    data: {
      userId,
      address,
      label,
    },
  })

  return address
}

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

  const walletAddresses = await prisma.walletAddress.findMany({
    where: { userId },
    select: { address: true },
    orderBy: { createdAt: 'desc' },
  })

  if (walletAddresses.length === 0) {
    throw new WalletServiceError('No receiving address configured.', 500, 'NO_ADDRESS')
  }

  const userAddresses = walletAddresses.map((item) => item.address)
  const changeAddress = userAddresses[0]
  const confTargetMap = { low: 12, medium: 6, high: 2 } as const
  const confTarget = confTargetMap[feePriority]

  const feeEstimate = await bitcoin.estimateFee(confTarget)
  const feeRateSatPerVb = feeEstimate.feerate
    ? Math.max(1, Math.ceil(feeEstimate.feerate * 1e5))
    : 2

  const utxos = await bitcoin.listUnspent(0, 9999999, userAddresses)
  const spendable = utxos.filter((utxo) => utxo.spendable && utxo.safe)

  if (spendable.length === 0) {
    throw new WalletServiceError('No spendable funds.', 400, 'INSUFFICIENT_BALANCE')
  }

  const overheadVb = 10
  const inputVb = 68
  const outputVb = 31

  const sorted = [...spendable].sort((left, right) => right.amount - left.amount)
  const selected: typeof sorted = []
  let selectedSats = 0n

  for (const utxo of sorted) {
    selected.push(utxo)
    selectedSats += bitcoin.btcToSats(utxo.amount)
    const estimatedVb = overheadVb + inputVb * selected.length + outputVb * 2
    const estimatedFee = BigInt(Math.ceil(estimatedVb * feeRateSatPerVb * 1.1))
    if (selectedSats >= BigInt(amountSats) + estimatedFee) {
      break
    }
  }

  const finalVb = overheadVb + inputVb * selected.length + outputVb * 2
  const finalFeeEstimate = BigInt(Math.ceil(finalVb * feeRateSatPerVb * 1.1))

  if (selectedSats < BigInt(amountSats) + finalFeeEstimate) {
    throw new WalletServiceError('Insufficient balance.', 400, 'INSUFFICIENT_BALANCE')
  }

  const amountBtc = bitcoin.satsToBtc(BigInt(amountSats))
  const rawHex = await bitcoin.createRawTransaction(
    selected.map((utxo) => ({ txid: utxo.txid, vout: utxo.vout })),
    { [address]: amountBtc },
  )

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

  const signed = await bitcoin.signRawTransaction(funded.hex)
  if (!signed.complete) {
    throw new WalletServiceError('Failed to sign transaction.', 500, 'SIGN_FAILED')
  }

  const txid = await bitcoin.sendRawTransaction(signed.hex)
  const feeSats = bitcoin.btcToSats(funded.fee)

  const transaction = await prisma.transaction.create({
    data: {
      userId,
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
  await ensureLightningEnabled()

  const parsed = createInvoiceSchema.safeParse(input)
  if (!parsed.success) {
    throw new WalletServiceError(
      parsed.error.issues[0]?.message ?? 'Invalid invoice data.',
      400,
      'VALIDATION_ERROR',
    )
  }

  const { amountSats, memo, expirySeconds } = parsed.data
  await ensureNodeWalletReady()
  const invoice = await lightning.createLnInvoice(amountSats, memo, expirySeconds)

  await prisma.lnInvoice.create({
    data: {
      userId,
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

const payInvoiceSchema = z.object({
  paymentRequest: z.string().min(1, 'Payment request is required.'),
})

export async function payLnInvoice(userId: string, input: unknown) {
  await ensureLightningEnabled()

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
  const routingFeeBuffer = BigInt(decoded.amountSats) / 100n + 100n
  if (BigInt(decoded.amountSats) + routingFeeBuffer > balanceSats) {
    throw new WalletServiceError('Insufficient balance.', 400, 'INSUFFICIENT_BALANCE')
  }

  const payment = await lightning.payLnInvoice(paymentRequest)

  const transaction = await prisma.transaction.create({
    data: {
      userId,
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

export async function decodePaymentRequest(paymentRequest: string) {
  if (!paymentRequest || typeof paymentRequest !== 'string') {
    throw new WalletServiceError('Payment request is required.', 400, 'VALIDATION_ERROR')
  }

  await ensureLightningEnabled()

  return lightning.decodeLnPaymentRequest(paymentRequest)
}

export async function getFeeEstimates() {
  const [high, medium, low] = await Promise.all([
    bitcoin.estimateFee(2),
    bitcoin.estimateFee(6),
    bitcoin.estimateFee(12),
  ])

  const toSatPerVb = (feerate?: number) => {
    if (!feerate || feerate <= 0) {
      return 1
    }

    return Math.ceil((feerate * 1e8) / 1000)
  }

  return {
    high: { satPerVb: toSatPerVb(high.feerate), blocks: 2 },
    medium: { satPerVb: toSatPerVb(medium.feerate), blocks: 6 },
    low: { satPerVb: toSatPerVb(low.feerate), blocks: 12 },
  }
}

export async function getTransactions(userId: string, page: number = 1, limit: number = 20) {
  await ensureNodeWalletReady()
  const skip = (page - 1) * limit

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.transaction.count({ where: { userId } }),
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

export async function syncOnChainTransactions(userId: string) {
  const addresses = await getUserAddresses(userId)
  if (addresses.length === 0) {
    return
  }

  const addressSet = new Set(addresses.map((entry) => entry.address))
  const rpcTxs = await bitcoin.listTransactions(userLabel(userId), MAX_ONCHAIN_SYNC_ITEMS)

  for (const rpcTx of rpcTxs) {
    if (rpcTx.category !== 'receive' || !addressSet.has(rpcTx.address)) {
      continue
    }

    const newStatus = rpcTx.confirmations >= 1 ? 'confirmed' : 'pending'
    const existing = await prisma.transaction.findFirst({
      where: {
        userId,
        txHash: rpcTx.txid,
        vout: rpcTx.vout,
        direction: 'receive',
      },
    })

    if (existing) {
      if (existing.confirmations !== rpcTx.confirmations || existing.status !== newStatus) {
        await prisma.transaction.update({
          where: { id: existing.id },
          data: { confirmations: rpcTx.confirmations, status: newStatus },
        })
      }

      continue
    }

    await prisma.transaction.create({
      data: {
        userId,
        paymentType: 'onchain',
        direction: 'receive',
        amountSats: bitcoin.btcToSats(rpcTx.amount),
        feeSats: 0n,
        status: newStatus,
        txHash: rpcTx.txid,
        vout: rpcTx.vout,
        address: rpcTx.address,
        confirmations: rpcTx.confirmations,
      },
    })
  }

  const pendingSends = await prisma.transaction.findMany({
    where: {
      userId,
      direction: 'send',
      paymentType: 'onchain',
      status: 'pending',
    },
  })

  for (const tx of pendingSends) {
    if (!tx.txHash) {
      continue
    }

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
      // Transaction may have been dropped from mempool.
    }
  }
}

export async function syncLightningInvoices(userId: string) {
  const capability = await lightning.getLightningCapability()
  if (!capability.enabled) {
    return
  }

  await ensureNodeWalletReady()
  const openInvoices = await prisma.lnInvoice.findMany({
    where: {
      userId,
      status: 'open',
    },
  })

  for (const invoice of openInvoices) {
    try {
      const status = await lightning.getLnInvoiceStatus(invoice.paymentHash)
      if (status.status === 'open') {
        continue
      }

      await prisma.lnInvoice.update({
        where: { id: invoice.id },
        data: { status: status.status, settledAt: status.settledAt },
      })

      if (status.status !== 'settled') {
        continue
      }

      const existingTx = await prisma.transaction.findFirst({
        where: {
          userId,
          paymentHash: invoice.paymentHash,
          direction: 'receive',
        },
      })

      if (!existingTx) {
        await prisma.transaction.create({
          data: {
            userId,
            paymentType: 'lightning',
            direction: 'receive',
            amountSats: invoice.amountSats,
            feeSats: 0n,
            status: 'confirmed',
            paymentHash: invoice.paymentHash,
            memo: invoice.memo,
          },
        })
      }
    } catch {
      // Skip invoices that can't be queried.
    }
  }
}
