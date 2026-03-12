"use client"

import { useWallet, Currency, Language } from '@/context/wallet-context'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DollarSign, Languages } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'

const currencies: { value: Currency; label: string; symbol: string }[] = [
  { value: 'USD', label: 'US Dollar', symbol: '$' },
  { value: 'EUR', label: 'Euro', symbol: '€' },
  { value: 'GBP', label: 'British Pound', symbol: '£' },
  { value: 'JPY', label: 'Japanese Yen', symbol: '¥' },
  { value: 'MXN', label: 'Mexican Peso', symbol: '$' },
]

const languages: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'ja', label: '日本語' },
]

export default function GeneralSettingsPage() {
  const { settings, updateSettings } = useWallet()

  return (
    <div className="space-y-4">
      <SectionHeader title="General" />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow icon={DollarSign} label="Currency" description="Display currency for balances">
          <Select
            value={settings.currency}
            onValueChange={(v) => updateSettings({ currency: v as Currency })}
          >
            <SelectTrigger className="w-[120px] h-9 bg-secondary border-border text-foreground text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              {currencies.map((c) => (
                <SelectItem
                  key={c.value}
                  value={c.value}
                  className="text-foreground focus:bg-secondary focus:text-foreground"
                >
                  {c.symbol} {c.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>

        <SettingRow icon={Languages} label="Language" description="App display language">
          <Select
            value={settings.language}
            onValueChange={(v) => updateSettings({ language: v as Language })}
          >
            <SelectTrigger className="w-[120px] h-9 bg-secondary border-border text-foreground text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              {languages.map((l) => (
                <SelectItem
                  key={l.value}
                  value={l.value}
                  className="text-foreground focus:bg-secondary focus:text-foreground"
                >
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
      </div>
    </div>
  )
}
