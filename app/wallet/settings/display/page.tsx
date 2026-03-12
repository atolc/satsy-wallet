"use client"

import { useWallet } from '@/context/wallet-context'
import { Switch } from '@/components/ui/switch'
import { LayoutGrid, AlertTriangle } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'

export default function DisplaySettingsPage() {
  const { settings, updateDisplaySettings } = useWallet()

  return (
    <div className="space-y-4">
      <SectionHeader title="Display" />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow icon={LayoutGrid} label="Compact Mode" description="Condensed UI layout">
          <Switch
            checked={settings.display.compactMode}
            onCheckedChange={(checked) => updateDisplaySettings({ compactMode: checked })}
          />
        </SettingRow>

        <SettingRow icon={AlertTriangle} label="Testnet Warning" description="Show testnet indicator">
          <Switch
            checked={settings.display.showTestnetWarning}
            onCheckedChange={(checked) => updateDisplaySettings({ showTestnetWarning: checked })}
          />
        </SettingRow>
      </div>
    </div>
  )
}
