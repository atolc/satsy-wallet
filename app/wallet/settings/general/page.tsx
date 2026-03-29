"use client"

import { useWallet } from '@/context/wallet-context'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DollarSign, Languages } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'
import type { Currency, Language } from '@/lib/wallet/preferences'

export default function GeneralSettingsPage() {
  const { settings, updateSettings, currencyOptions, languageOptions, t } = useWallet()
  const selectedCurrency = currencyOptions.find((currency) => currency.value === settings.currency)
  const selectedLanguage = languageOptions.find((language) => language.value === settings.language)

  return (
    <div className="space-y-4">
      <SectionHeader title={t('settings.general')} />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow
          icon={DollarSign}
          label={t('settings.currency')}
          description={t('settings.currencyDescription')}
        >
          <Select
            value={settings.currency}
            onValueChange={(v) => updateSettings({ currency: v as Currency })}
          >
            <SelectTrigger className="w-[120px] h-9 bg-secondary border-border text-foreground text-sm">
              <SelectValue aria-label={settings.currency}>
                {selectedCurrency ? `${selectedCurrency.symbol} ${t(selectedCurrency.labelKey)}` : settings.currency}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              {currencyOptions.map((currency) => (
                <SelectItem
                  key={currency.value}
                  value={currency.value}
                  className="text-foreground focus:bg-secondary focus:text-foreground"
                >
                  {currency.symbol} {t(currency.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>

        <SettingRow
          icon={Languages}
          label={t('settings.language')}
          description={t('settings.languageDescription')}
        >
          <Select
            value={settings.language}
            onValueChange={(v) => updateSettings({ language: v as Language })}
          >
            <SelectTrigger className="w-[120px] h-9 bg-secondary border-border text-foreground text-sm">
              <SelectValue aria-label={settings.language}>
                {selectedLanguage ? t(selectedLanguage.labelKey) : settings.language}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              {languageOptions.map((language) => (
                <SelectItem
                  key={language.value}
                  value={language.value}
                  className="text-foreground focus:bg-secondary focus:text-foreground"
                >
                  {t(language.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
      </div>
    </div>
  )
}
