"use client"

import { useWallet } from '@/context/wallet-context'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Fingerprint, Lock, EyeOff, Clock, AlertTriangle } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'

const sessionTimeouts = [
  { value: 5, label: '5 minutes' },
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 60, label: '1 hour' },
  { value: 120, label: '2 hours' },
]

export default function SecuritySettingsPage() {
  const { settings, updateSecuritySettings } = useWallet()

  return (
    <div className="space-y-4">
      <SectionHeader title="Security" />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow icon={Fingerprint} label="Biometric Auth" description="Face ID / Fingerprint">
          <Switch
            checked={settings.security.biometric}
            onCheckedChange={(checked) => updateSecuritySettings({ biometric: checked })}
          />
        </SettingRow>

        <SettingRow icon={Lock} label="Two-Factor Auth" description="Extra security layer">
          <Switch
            checked={settings.security.twoFactor}
            onCheckedChange={(checked) => updateSecuritySettings({ twoFactor: checked })}
          />
        </SettingRow>

        <SettingRow icon={EyeOff} label="Hide Balance" description="Mask balance amounts">
          <Switch
            checked={settings.security.hideBalance}
            onCheckedChange={(checked) => updateSecuritySettings({ hideBalance: checked })}
          />
        </SettingRow>

        <SettingRow icon={Clock} label="Session Timeout" description="Auto-lock after inactivity">
          <Select
            value={settings.security.sessionTimeout.toString()}
            onValueChange={(v) => updateSecuritySettings({ sessionTimeout: parseInt(v) })}
          >
            <SelectTrigger className="w-[120px] h-9 bg-secondary border-border text-foreground text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              {sessionTimeouts.map((t) => (
                <SelectItem
                  key={t.value}
                  value={t.value.toString()}
                  className="text-foreground focus:bg-secondary focus:text-foreground"
                >
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
      </div>

      <div className="flex items-start gap-3 p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl">
        <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-foreground">Security Recommendation</p>
          <p className="text-xs text-muted-foreground mt-1">
            Enable two-factor authentication for maximum account security.
          </p>
        </div>
      </div>
    </div>
  )
}
