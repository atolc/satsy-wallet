"use client"

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'

// ── Types ──

export type Transaction = {
  id: string
  paymentType: 'onchain' | 'lightning'
  direction: 'send' | 'receive'
  amountSats: string
  feeSats: string
  status: 'pending' | 'confirmed' | 'failed'
  txHash: string | null
  paymentHash: string | null
  address: string | null
  memo: string | null
  confirmations: number
  createdAt: string
}

export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'MXN'
export type Language = 'en' | 'es' | 'fr' | 'de' | 'ja'

export type Settings = {
  currency: Currency
  language: Language
  notifications: {
    push: boolean
    email: boolean
    transactions: boolean
    priceAlerts: boolean
    marketing: boolean
  }
  security: {
    biometric: boolean
    twoFactor: boolean
    sessionTimeout: number
    hideBalance: boolean
  }
  privacy: {
    analytics: boolean
    crashReports: boolean
  }
  display: {
    compactMode: boolean
    showTestnetWarning: boolean
  }
}

type WalletState = {
  isLoading: boolean
  error: string | null
  network: 'mainnet' | 'testnet'
  balanceSats: number
  pendingSats: number
  btcPrice: number
  btcAddress: string
  transactions: Transaction[]
  settings: Settings
}

type SendResult = { ok: true; txHash?: string; paymentHash?: string } | { ok: false; error: string }
type InvoiceResult = { ok: true; paymentRequest: string; paymentHash: string } | { ok: false; error: string }

type WalletContextType = WalletState & {
  setNetwork: (network: 'mainnet' | 'testnet') => void
  refreshWallet: () => Promise<void>
  sendBitcoin: (address: string, amountSats: number, feePriority: string, memo?: string) => Promise<SendResult>
  payLnInvoice: (paymentRequest: string) => Promise<SendResult>
  createInvoice: (amountSats: number, memo?: string) => Promise<InvoiceResult>
  generateNewAddress: () => Promise<string | null>
  updateSettings: (settings: Partial<Settings>) => void
  updateNotificationSettings: (notifications: Partial<Settings['notifications']>) => void
  updateSecuritySettings: (security: Partial<Settings['security']>) => void
  updatePrivacySettings: (privacy: Partial<Settings['privacy']>) => void
  updateDisplaySettings: (display: Partial<Settings['display']>) => void
}

// ── Helpers ──

function satsToNumber(sats: string): number {
  return Number(sats) || 0
}

// ── Defaults ──

const defaultSettings: Settings = {
  currency: 'USD',
  language: 'en',
  notifications: {
    push: true,
    email: true,
    transactions: true,
    priceAlerts: false,
    marketing: false,
  },
  security: {
    biometric: false,
    twoFactor: false,
    sessionTimeout: 30,
    hideBalance: false,
  },
  privacy: {
    analytics: true,
    crashReports: true,
  },
  display: {
    compactMode: false,
    showTestnetWarning: true,
  },
}

const WalletContext = createContext<WalletContextType | undefined>(undefined)

// ── Provider ──

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({
    isLoading: true,
    error: null,
    network: 'mainnet',
    balanceSats: 0,
    pendingSats: 0,
    btcPrice: 0,
    btcAddress: '',
    transactions: [],
    settings: defaultSettings,
  })

  const fetchWallet = useCallback(async () => {
    try {
      const res = await fetch('/api/wallet', { credentials: 'include', cache: 'no-store' })
      const data = await res.json()

      if (data.ok && data.wallet) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: null,
          balanceSats: satsToNumber(data.wallet.balanceSats),
          pendingSats: satsToNumber(data.wallet.pendingSats),
          btcAddress: data.wallet.address || prev.btcAddress,
        }))
      } else {
        setState((prev) => ({ ...prev, isLoading: false, error: data.message || null }))
      }
    } catch {
      setState((prev) => ({ ...prev, isLoading: false, error: 'Unable to load wallet.' }))
    }
  }, [])

  const fetchTransactions = useCallback(async () => {
    try {
      const res = await fetch('/api/wallet/transactions?limit=50', {
        credentials: 'include',
        cache: 'no-store',
      })
      const data = await res.json()

      if (data.ok && data.transactions) {
        setState((prev) => ({ ...prev, transactions: data.transactions }))
      }
    } catch {
      // Silently fail – transactions list stays as-is
    }
  }, [])

  const fetchBtcPrice = useCallback(async () => {
    try {
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
        { cache: 'no-store' },
      )
      const data = await res.json()
      if (data?.bitcoin?.usd) {
        setState((prev) => ({ ...prev, btcPrice: data.bitcoin.usd }))
      }
    } catch {
      // Price is optional; keep previous value
    }
  }, [])

  const refreshWallet = useCallback(async () => {
    await Promise.all([fetchWallet(), fetchTransactions(), fetchBtcPrice()])
  }, [fetchWallet, fetchTransactions, fetchBtcPrice])

  useEffect(() => {
    void refreshWallet()
  }, [refreshWallet])

  // ── Actions ──

  const sendBitcoin = async (
    address: string,
    amountSats: number,
    feePriority: string,
    memo?: string,
  ): Promise<SendResult> => {
    try {
      const res = await fetch('/api/wallet/send', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, amountSats, feePriority, memo }),
      })
      const data = await res.json()

      if (data.ok) {
        void refreshWallet()
        return { ok: true, txHash: data.transaction?.txHash }
      }
      return { ok: false, error: data.message || 'Send failed.' }
    } catch {
      return { ok: false, error: 'Network error. Please try again.' }
    }
  }

  const payLnInvoice = async (paymentRequest: string): Promise<SendResult> => {
    try {
      const res = await fetch('/api/wallet/lightning/pay', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentRequest }),
      })
      const data = await res.json()

      if (data.ok) {
        void refreshWallet()
        return { ok: true, paymentHash: data.payment?.paymentHash }
      }
      return { ok: false, error: data.message || 'Payment failed.' }
    } catch {
      return { ok: false, error: 'Network error. Please try again.' }
    }
  }

  const createInvoice = async (
    amountSats: number,
    memo?: string,
  ): Promise<InvoiceResult> => {
    try {
      const res = await fetch('/api/wallet/lightning/invoice', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountSats, memo }),
      })
      const data = await res.json()

      if (data.ok && data.invoice) {
        return {
          ok: true,
          paymentRequest: data.invoice.paymentRequest,
          paymentHash: data.invoice.paymentHash,
        }
      }
      return { ok: false, error: data.message || 'Invoice creation failed.' }
    } catch {
      return { ok: false, error: 'Network error. Please try again.' }
    }
  }

  const generateNewAddress = async (): Promise<string | null> => {
    try {
      const res = await fetch('/api/wallet/address', {
        method: 'POST',
        credentials: 'include',
      })
      const data = await res.json()

      if (data.ok && data.address) {
        setState((prev) => ({ ...prev, btcAddress: data.address }))
        return data.address
      }
      return null
    } catch {
      return null
    }
  }

  // ── Settings ──

  const setNetwork = (network: 'mainnet' | 'testnet') => {
    setState((prev) => ({ ...prev, network }))
  }

  const updateSettings = (newSettings: Partial<Settings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...newSettings } }))
  }

  const updateNotificationSettings = (notifications: Partial<Settings['notifications']>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        notifications: { ...prev.settings.notifications, ...notifications },
      },
    }))
  }

  const updateSecuritySettings = (security: Partial<Settings['security']>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        security: { ...prev.settings.security, ...security },
      },
    }))
  }

  const updatePrivacySettings = (privacy: Partial<Settings['privacy']>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        privacy: { ...prev.settings.privacy, ...privacy },
      },
    }))
  }

  const updateDisplaySettings = (display: Partial<Settings['display']>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        display: { ...prev.settings.display, ...display },
      },
    }))
  }

  return (
    <WalletContext.Provider
      value={{
        ...state,
        setNetwork,
        refreshWallet,
        sendBitcoin,
        payLnInvoice,
        createInvoice,
        generateNewAddress,
        updateSettings,
        updateNotificationSettings,
        updateSecuritySettings,
        updatePrivacySettings,
        updateDisplaySettings,
      }}
    >
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet() {
  const context = useContext(WalletContext)
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider')
  }
  return context
}
