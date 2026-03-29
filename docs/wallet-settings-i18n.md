# Wallet Settings and Localization

## Current scope
- Supported currencies live in `lib/wallet/preferences.ts` and currently include `USD` and `EUR`.
- Supported languages live in `lib/wallet/preferences.ts` and currently include `en` and `es`.
- Wallet translations live in `lib/wallet/i18n.ts`.

## Add a new currency
1. Add the currency entry to `SUPPORTED_CURRENCIES` in `lib/wallet/preferences.ts`.
2. Define its `value`, `symbol`, `locale`, and `labelKey`.
3. Add the label key to every language catalog in `lib/wallet/i18n.ts`.

## Add a new language
1. Add the language entry to `SUPPORTED_LANGUAGES` in `lib/wallet/preferences.ts`.
2. Add a new catalog in `lib/wallet/i18n.ts` using the same keys as the existing catalogs.
3. Reuse `t()` from `context/wallet-context.tsx` in wallet components instead of hardcoded strings.

## Rules
- Keep option lists centralized; do not redefine supported currencies or languages inside pages.
- Normalize persisted settings through `normalizeCurrency()` and `normalizeLanguage()`.
- Update catalogs and UI in the same change so no untranslated keys ship.