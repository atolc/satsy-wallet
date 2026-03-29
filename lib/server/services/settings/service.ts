import { z } from 'zod'
import { prisma } from '@/lib/server/db/prisma'
import {
  normalizeCurrency,
  normalizeLanguage,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  type Currency,
  type Language,
} from '@/lib/wallet/preferences'
import { getNotificationCapabilities } from '@/lib/server/services/notifications/service'

const allowedSessionTimeouts = [5, 15, 30, 60, 120] as const

const currencyValues = SUPPORTED_CURRENCIES.map((currency) => currency.value) as [Currency, ...Currency[]]
const languageValues = SUPPORTED_LANGUAGES.map((language) => language.value) as [Language, ...Language[]]

const settingsUpdateSchema = z.object({
  currency: z.enum(currencyValues).optional(),
  language: z.enum(languageValues).optional(),
  notifications: z.object({
    push: z.boolean().optional(),
    email: z.boolean().optional(),
    transactions: z.boolean().optional(),
    priceAlerts: z.boolean().optional(),
    marketing: z.boolean().optional(),
  }).partial().optional(),
  security: z.object({
    biometric: z.boolean().optional(),
    twoFactor: z.boolean().optional(),
    sessionTimeout: z.number().int().refine((value) => allowedSessionTimeouts.includes(value as (typeof allowedSessionTimeouts)[number]), {
      message: 'Invalid session timeout.',
    }).optional(),
    hideBalance: z.boolean().optional(),
  }).partial().optional(),
  privacy: z.object({
    analytics: z.boolean().optional(),
    crashReports: z.boolean().optional(),
  }).partial().optional(),
  display: z.object({
    compactMode: z.boolean().optional(),
    showTestnetWarning: z.boolean().optional(),
  }).partial().optional(),
}).partial()

export type WalletSettings = {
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

export class SettingsServiceError extends Error {
  status: number
  code: string

  constructor(message: string, status: number, code: string) {
    super(message)
    this.name = 'SettingsServiceError'
    this.status = status
    this.code = code
  }
}

const defaultWalletSettings: WalletSettings = {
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

function normalizeSettings(settings: WalletSettings): WalletSettings {
  const smtpConfigured = getNotificationCapabilities().smtpConfigured
  const notificationsEmail = smtpConfigured ? settings.notifications.email : false
  const notificationsPush = settings.notifications.push

  return {
    currency: normalizeCurrency(settings.currency),
    language: normalizeLanguage(settings.language),
    notifications: {
      push: notificationsPush,
      email: notificationsEmail,
      transactions: notificationsPush ? settings.notifications.transactions : false,
      priceAlerts: notificationsPush ? settings.notifications.priceAlerts : false,
      marketing: notificationsEmail ? settings.notifications.marketing : false,
    },
    security: {
      biometric: false,
      twoFactor: smtpConfigured ? settings.security.twoFactor : false,
      sessionTimeout: allowedSessionTimeouts.includes(settings.security.sessionTimeout as (typeof allowedSessionTimeouts)[number])
        ? settings.security.sessionTimeout
        : defaultWalletSettings.security.sessionTimeout,
      hideBalance: settings.security.hideBalance,
    },
    privacy: settings.privacy,
    display: settings.display,
  }
}

function mapRecordToSettings(record: {
  currency: string
  language: string
  notificationsPush: boolean
  notificationsEmail: boolean
  notificationsTransactions: boolean
  notificationsPriceAlerts: boolean
  notificationsMarketing: boolean
  securityTwoFactor: boolean
  securitySessionTimeoutMinutes: number
  securityHideBalance: boolean
  privacyAnalytics: boolean
  privacyCrashReports: boolean
  displayCompactMode: boolean
  displayShowTestnetWarning: boolean
} | null): WalletSettings {
  if (!record) {
    return defaultWalletSettings
  }

  return normalizeSettings({
    currency: normalizeCurrency(record.currency),
    language: normalizeLanguage(record.language),
    notifications: {
      push: record.notificationsPush,
      email: record.notificationsEmail,
      transactions: record.notificationsTransactions,
      priceAlerts: record.notificationsPriceAlerts,
      marketing: record.notificationsMarketing,
    },
    security: {
      biometric: false,
      twoFactor: record.securityTwoFactor,
      sessionTimeout: record.securitySessionTimeoutMinutes,
      hideBalance: record.securityHideBalance,
    },
    privacy: {
      analytics: record.privacyAnalytics,
      crashReports: record.privacyCrashReports,
    },
    display: {
      compactMode: record.displayCompactMode,
      showTestnetWarning: record.displayShowTestnetWarning,
    },
  })
}

function mapSettingsToRecord(settings: WalletSettings) {
  return {
    currency: settings.currency,
    language: settings.language,
    notificationsPush: settings.notifications.push,
    notificationsEmail: settings.notifications.email,
    notificationsTransactions: settings.notifications.transactions,
    notificationsPriceAlerts: settings.notifications.priceAlerts,
    notificationsMarketing: settings.notifications.marketing,
    securityTwoFactor: settings.security.twoFactor,
    securitySessionTimeoutMinutes: settings.security.sessionTimeout,
    securityHideBalance: settings.security.hideBalance,
    privacyAnalytics: settings.privacy.analytics,
    privacyCrashReports: settings.privacy.crashReports,
    displayCompactMode: settings.display.compactMode,
    displayShowTestnetWarning: settings.display.showTestnetWarning,
  }
}

export async function getUserWalletSettings(userId: string): Promise<WalletSettings> {
  const record = await prisma.userSettings.findUnique({
    where: { userId },
  })

  return mapRecordToSettings(record)
}

export async function updateUserWalletSettings(userId: string, input: unknown): Promise<WalletSettings> {
  const parsed = settingsUpdateSchema.safeParse(input)

  if (!parsed.success) {
    throw new SettingsServiceError(parsed.error.issues[0]?.message ?? 'Invalid settings payload.', 400, 'VALIDATION_ERROR')
  }

  const current = await getUserWalletSettings(userId)
  const next = normalizeSettings({
    currency: normalizeCurrency(parsed.data.currency ?? current.currency),
    language: normalizeLanguage(parsed.data.language ?? current.language),
    notifications: {
      ...current.notifications,
      ...parsed.data.notifications,
    },
    security: {
      ...current.security,
      twoFactor: parsed.data.security?.twoFactor ?? current.security.twoFactor,
      sessionTimeout: parsed.data.security?.sessionTimeout ?? current.security.sessionTimeout,
      hideBalance: parsed.data.security?.hideBalance ?? current.security.hideBalance,
      biometric: false,
    },
    privacy: {
      ...current.privacy,
      ...parsed.data.privacy,
    },
    display: {
      ...current.display,
      ...parsed.data.display,
    },
  })

  if (parsed.data.security?.twoFactor && !getNotificationCapabilities().smtpConfigured) {
    throw new SettingsServiceError('Two-factor authentication requires server email delivery.', 409, 'TWO_FACTOR_UNAVAILABLE')
  }

  const saved = await prisma.userSettings.upsert({
    where: { userId },
    create: {
      userId,
      ...mapSettingsToRecord(next),
    },
    update: mapSettingsToRecord(next),
  })

  return mapRecordToSettings(saved)
}