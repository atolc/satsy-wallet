"use client"

import { useWallet } from '@/context/wallet-context'
import { Switch } from '@/components/ui/switch'
import { BarChart3, Bug } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'

export default function PrivacySettingsPage() {
  const { settings, updatePrivacySettings } = useWallet()

  return (
    <div className="space-y-4">
      <SectionHeader title="Privacy" />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow icon={BarChart3} label="Analytics" description="Help improve the app">
          <Switch
            checked={settings.privacy.analytics}
            onCheckedChange={(checked) => updatePrivacySettings({ analytics: checked })}
          />
        </SettingRow>

        <SettingRow icon={Bug} label="Crash Reports" description="Send crash data">
          <Switch
            checked={settings.privacy.crashReports}
            onCheckedChange={(checked) => updatePrivacySettings({ crashReports: checked })}
          />
        </SettingRow>
      </div>

      <p className="text-xs text-muted-foreground px-1">
        We respect your privacy. Analytics data is anonymized and never sold to third parties.
      </p>
    </div>
  )
}
