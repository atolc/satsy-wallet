export const SUPPORTED_CURRENCIES = [
  {
    value: 'USD',
    symbol: '$',
    locale: 'en-US',
    labelKey: 'settings.currency.usd',
  },
  {
    value: 'EUR',
    symbol: 'EUR',
    locale: 'de-DE',
    labelKey: 'settings.currency.eur',
  },
] as const

export const SUPPORTED_LANGUAGES = [
  {
    value: 'en',
    locale: 'en-US',
    labelKey: 'settings.language.en',
  },
  {
    value: 'es',
    locale: 'es-ES',
    labelKey: 'settings.language.es',
  },
] as const

export type Currency = (typeof SUPPORTED_CURRENCIES)[number]['value']
export type Language = (typeof SUPPORTED_LANGUAGES)[number]['value']

export function isSupportedCurrency(value: unknown): value is Currency {
  return SUPPORTED_CURRENCIES.some((currency) => currency.value === value)
}

export function isSupportedLanguage(value: unknown): value is Language {
  return SUPPORTED_LANGUAGES.some((language) => language.value === value)
}

export function normalizeCurrency(value: unknown): Currency {
  return isSupportedCurrency(value) ? value : 'USD'
}

export function normalizeLanguage(value: unknown): Language {
  return isSupportedLanguage(value) ? value : 'en'
}

export function getCurrencyLocale(currency: Currency) {
  return SUPPORTED_CURRENCIES.find((item) => item.value === currency)?.locale ?? 'en-US'
}

export function getLanguageLocale(language: Language) {
  return SUPPORTED_LANGUAGES.find((item) => item.value === language)?.locale ?? 'en-US'
}