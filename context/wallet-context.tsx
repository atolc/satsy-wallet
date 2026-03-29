"use client"

import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react'
import {
  type Currency,
  type Language,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  getCurrencyLocale,
  getLanguageLocale,
  normalizeCurrency,
  normalizeLanguage,
} from '@/lib/wallet/preferences'
import { translateWallet, type WalletTranslationKey } from '@/lib/wallet/i18n'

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

export type NotificationPermissionState = NotificationPermission | 'unsupported'

export type NotificationCapabilities = {
  smtpConfigured: boolean
  browserNotificationsSupported: boolean
  browserNotificationPermission: NotificationPermissionState
}

type WalletState = {
  isLoading: boolean
  error: string | null
  network: 'mainnet' | 'testnet'
  balanceSats: number
  pendingSats: number
  lightningEnabled: boolean
  lightningReason: string | null
  btcPrice: number
  btcAddress: string
  transactions: Transaction[]
  settings: Settings
  notificationCapabilities: NotificationCapabilities
}

type SendResult = { ok: true; txHash?: string; paymentHash?: string } | { ok: false; error: string }
type InvoiceResult = { ok: true; paymentRequest: string; paymentHash: string } | { ok: false; error: string }

type WalletContextType = WalletState & {
  currencyOptions: typeof SUPPORTED_CURRENCIES
  languageOptions: typeof SUPPORTED_LANGUAGES
  setNetwork: (network: 'mainnet' | 'testnet') => void
  refreshWallet: () => Promise<void>
  sendBitcoin: (address: string, amountSats: number, feePriority: string, memo?: string) => Promise<SendResult>
  payLnInvoice: (paymentRequest: string) => Promise<SendResult>
  createInvoice: (amountSats: number, memo?: string) => Promise<InvoiceResult>
  generateNewAddress: () => Promise<string | null>
  formatFiat: (value: number) => string
  t: (key: WalletTranslationKey, params?: Record<string, string | number>) => string
  dateLocale: string
  notificationCapabilities: NotificationCapabilities
  refreshNotificationCapabilities: () => Promise<void>
  setPushNotificationsEnabled: (enabled: boolean) => Promise<boolean>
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

const SETTINGS_STORAGE_KEY = 'satsy-settings'

const defaultNotificationCapabilities: NotificationCapabilities = {
  smtpConfigured: false,
  browserNotificationsSupported: false,
  browserNotificationPermission: 'unsupported',
}

function getBrowserNotificationCapabilities(): Pick<NotificationCapabilities, 'browserNotificationsSupported' | 'browserNotificationPermission'> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return {
      browserNotificationsSupported: false,
      browserNotificationPermission: 'unsupported',
    }
  }

  return {
    browserNotificationsSupported: true,
    browserNotificationPermission: Notification.permission,
  }
}

function sanitizeNotificationSettings(
  notifications: Settings['notifications'],
  capabilities: NotificationCapabilities,
): Settings['notifications'] {
  const pushEnabled = capabilities.browserNotificationsSupported && capabilities.browserNotificationPermission === 'granted'
    ? notifications.push
    : false

  const emailEnabled = capabilities.smtpConfigured ? notifications.email : false

  return {
    push: pushEnabled,
    email: emailEnabled,
    transactions: pushEnabled ? notifications.transactions : false,
    priceAlerts: pushEnabled ? notifications.priceAlerts : false,
    marketing: capabilities.smtpConfigured && emailEnabled ? notifications.marketing : false,
  }
}

function loadSettingsFromStorage(): Settings {
  if (typeof window === 'undefined') return defaultSettings
  try {
    const stored = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      return {
        ...defaultSettings,
        ...parsed,
        currency: normalizeCurrency(parsed.currency),
        language: normalizeLanguage(parsed.language),
        notifications: { ...defaultSettings.notifications, ...parsed.notifications },
        security: { ...defaultSettings.security, ...parsed.security },
        privacy: { ...defaultSettings.privacy, ...parsed.privacy },
        display: { ...defaultSettings.display, ...parsed.display },
      }
    }
  } catch { /* ignore */ }
  return defaultSettings
}

function saveSettingsToStorage(settings: Settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch { /* ignore */ }
}

// ── Defaults ──

const defaultSettings: Settings = {
  currency: 'USD',
  language: 'en',
  notifications: {
    push: false,
    email: false,
    transactions: false,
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
    lightningEnabled: false,
    lightningReason: null,
    btcPrice: 0,
    btcAddress: '',
    transactions: [],
    settings: defaultSettings,
    notificationCapabilities: defaultNotificationCapabilities,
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
          lightningEnabled: Boolean(data.wallet.capabilities?.lightningEnabled),
          lightningReason: data.wallet.capabilities?.lightningReason ?? null,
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

  const fetchBtcPrice = useCallback(async (currency?: Currency) => {
    const cur = (currency || 'USD').toLowerCase()
    try {
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=${encodeURIComponent(cur)}`,
        { cache: 'no-store' },
      )
      const data = await res.json()
      if (data?.bitcoin?.[cur]) {
        setState((prev) => ({ ...prev, btcPrice: data.bitcoin[cur] }))
      }
    } catch {
      // Price is optional; keep previous value
    }
  }, [])

  const stateRef = useRef(state)
  useEffect(() => { stateRef.current = state }, [state])

  const refreshNotificationCapabilities = useCallback(async () => {
    let smtpConfigured = false

    try {
      const res = await fetch('/api/wallet/notifications/capabilities', {
        credentials: 'include',
        cache: 'no-store',
      })
      const data = await res.json()
      if (data.ok) {
        smtpConfigured = Boolean(data.capabilities?.smtpConfigured)
      }
    } catch {
      smtpConfigured = false
    }

    const browserCapabilities = getBrowserNotificationCapabilities()

    setState((prev) => {
      const notificationCapabilities = {
        smtpConfigured,
        ...browserCapabilities,
      }

      return {
        ...prev,
        notificationCapabilities,
        settings: {
          ...prev.settings,
          notifications: sanitizeNotificationSettings(prev.settings.notifications, notificationCapabilities),
        },
      }
    })
  }, [])

  const refreshWallet = useCallback(async () => {
    const currency = stateRef.current.settings.currency
    await Promise.all([fetchWallet(), fetchTransactions(), fetchBtcPrice(currency)])
  }, [fetchWallet, fetchTransactions, fetchBtcPrice])

  useEffect(() => {
    void refreshWallet()
  }, [refreshWallet])

  // Load settings from localStorage on mount
  useEffect(() => {
    const stored = loadSettingsFromStorage()
    setState((prev) => ({
      ...prev,
      settings: {
        ...stored,
        notifications: sanitizeNotificationSettings(stored.notifications, prev.notificationCapabilities),
      },
    }))
    // Fetch price in stored currency
    void fetchBtcPrice(stored.currency)
  }, [fetchBtcPrice])

  useEffect(() => {
    void refreshNotificationCapabilities()

    const syncCapabilities = () => {
      void refreshNotificationCapabilities()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshNotificationCapabilities()
      }
    }

    window.addEventListener('focus', syncCapabilities)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('focus', syncCapabilities)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [refreshNotificationCapabilities])

  // Persist settings to localStorage on change
  const settingsJson = JSON.stringify(state.settings)
  useEffect(() => {
    saveSettingsToStorage(state.settings)
  }, [settingsJson]) // eslint-disable-line react-hooks/exhaustive-deps

  // Refetch BTC price when currency changes
  const currentCurrency = state.settings.currency
  useEffect(() => {
    void fetchBtcPrice(currentCurrency)
  }, [currentCurrency, fetchBtcPrice])

  // Sync document lang attribute with language setting
  const currentLanguage = state.settings.language
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = currentLanguage
    }
  }, [currentLanguage])

  const dateLocale = getLanguageLocale(state.settings.language)
  const t = useCallback(
    (key: WalletTranslationKey, params?: Record<string, string | number>) => {
      return translateWallet(currentLanguage, key, params)
    },
    [currentLanguage],
  )

  const formatFiat = useCallback((value: number): string => {
    const currency = stateRef.current.settings.currency
    const locale = getCurrencyLocale(currency)
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)
  }, [currentCurrency]) // eslint-disable-line react-hooks/exhaustive-deps

  const currentTransactions = state.transactions
  const currentBtcPrice = state.btcPrice

  const notifiedTransactionIdsRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (currentTransactions.length === 0) {
      return
    }

    if (notifiedTransactionIdsRef.current.size === 0) {
      notifiedTransactionIdsRef.current = new Set(currentTransactions.map((transaction) => transaction.id))
      return
    }

    const canNotify = state.settings.notifications.push &&
      state.settings.notifications.transactions &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'

    const newTransactions = currentTransactions.filter((transaction) => !notifiedTransactionIdsRef.current.has(transaction.id))

    if (canNotify) {
      for (const transaction of newTransactions) {
        const directionLabel = transaction.direction === 'send' ? t('wallet.sent') : t('wallet.received')
        const amount = `${transaction.direction === 'send' ? '-' : '+'}${(Number(transaction.amountSats) / 1e8).toFixed(8)} BTC`

        new Notification(t('notifications.transactionAlertTitle'), {
          body: t('notifications.transactionAlertBody', { direction: directionLabel, amount }),
          icon: '/icon.svg',
        })
      }
    }

    for (const transaction of newTransactions) {
      notifiedTransactionIdsRef.current.add(transaction.id)
    }
  }, [currentTransactions, state.settings.notifications.push, state.settings.notifications.transactions, t])

  const priceAlertBaselineRef = useRef<number | null>(null)
  useEffect(() => {
    if (!currentBtcPrice) {
      return
    }

    const canNotify = state.settings.notifications.push &&
      state.settings.notifications.priceAlerts &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'

    if (!canNotify) {
      priceAlertBaselineRef.current = currentBtcPrice
      return
    }

    if (priceAlertBaselineRef.current == null || priceAlertBaselineRef.current <= 0) {
      priceAlertBaselineRef.current = currentBtcPrice
      return
    }

    const changePercent = ((currentBtcPrice - priceAlertBaselineRef.current) / priceAlertBaselineRef.current) * 100
    if (Math.abs(changePercent) >= 2) {
      new Notification(t('notifications.priceAlertTriggeredTitle'), {
        body: t('notifications.priceAlertTriggeredBody', {
          change: changePercent.toFixed(2),
          price: formatFiat(currentBtcPrice),
        }),
        icon: '/icon.svg',
      })
      priceAlertBaselineRef.current = currentBtcPrice
    }
  }, [currentBtcPrice, formatFiat, state.settings.notifications.priceAlerts, state.settings.notifications.push, t])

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

  const setPushNotificationsEnabled = useCallback(async (enabled: boolean) => {
    if (!enabled) {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          notifications: sanitizeNotificationSettings(
            {
              ...prev.settings.notifications,
              push: false,
              transactions: false,
              priceAlerts: false,
            },
            prev.notificationCapabilities,
          ),
        },
      }))
      return true
    }

    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setState((prev) => {
        const notificationCapabilities = {
          ...prev.notificationCapabilities,
          browserNotificationsSupported: false,
          browserNotificationPermission: 'unsupported' as NotificationPermissionState,
        }

        return {
          ...prev,
          notificationCapabilities,
          settings: {
            ...prev.settings,
            notifications: sanitizeNotificationSettings(prev.settings.notifications, notificationCapabilities),
          },
        }
      })
      return false
    }

    let permission = Notification.permission
    if (permission !== 'granted') {
      permission = await Notification.requestPermission()
    }

    setState((prev) => {
      const notificationCapabilities = {
        ...prev.notificationCapabilities,
        browserNotificationsSupported: true,
        browserNotificationPermission: permission,
      }

      return {
        ...prev,
        notificationCapabilities,
        settings: {
          ...prev.settings,
          notifications: sanitizeNotificationSettings(
            { ...prev.settings.notifications, push: permission === 'granted' },
            notificationCapabilities,
          ),
        },
      }
    })

    return permission === 'granted'
  }, [])

  const updateSettings = (newSettings: Partial<Settings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...newSettings,
        currency: normalizeCurrency(newSettings.currency ?? prev.settings.currency),
        language: normalizeLanguage(newSettings.language ?? prev.settings.language),
      },
    }))
  }

  const updateNotificationSettings = (notifications: Partial<Settings['notifications']>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        notifications: sanitizeNotificationSettings(
          { ...prev.settings.notifications, ...notifications },
          prev.notificationCapabilities,
        ),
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
        currencyOptions: SUPPORTED_CURRENCIES,
        languageOptions: SUPPORTED_LANGUAGES,
        setNetwork,
        refreshWallet,
        sendBitcoin,
        payLnInvoice,
        createInvoice,
        generateNewAddress,
        formatFiat,
        t,
        dateLocale,
        refreshNotificationCapabilities,
        setPushNotificationsEnabled,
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
