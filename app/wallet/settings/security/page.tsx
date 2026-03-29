"use client"

import { useState } from 'react'
import { useWallet } from '@/context/wallet-context'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Fingerprint, Lock, EyeOff, Clock, AlertTriangle } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'

export default function SecuritySettingsPage() {
  const { settings, notificationCapabilities, updateSecuritySettings, t } = useWallet()
  const [error, setError] = useState('')

  const sessionTimeouts = [
    { value: 5, label: t('security.sessionTimeout5m') },
    { value: 15, label: t('security.sessionTimeout15m') },
    { value: 30, label: t('security.sessionTimeout30m') },
    { value: 60, label: t('security.sessionTimeout1h') },
    { value: 120, label: t('security.sessionTimeout2h') },
  ]

  const biometricDisabled = true
  const twoFactorDisabled = !notificationCapabilities.smtpConfigured

  const handleSecurityUpdate = async (patch: Parameters<typeof updateSecuritySettings>[0]) => {
    setError('')
    const ok = await updateSecuritySettings(patch)
    if (!ok) {
      setError(t('security.updateError'))
    }
  }

  return (
    <div className="space-y-4">
      <SectionHeader title={t('settings.security')} />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow
          icon={Fingerprint}
          label={t('security.biometric')}
          description={t('security.biometricUnavailable')}
          disabled={biometricDisabled}
        >
          <Switch
            checked={settings.security.biometric}
            disabled={biometricDisabled}
            onCheckedChange={(checked) => {
              void handleSecurityUpdate({ biometric: checked })
            }}
          />
        </SettingRow>

        <SettingRow
          icon={Lock}
          label={t('security.twoFactor')}
          description={twoFactorDisabled ? t('security.twoFactorUnavailable') : t('security.twoFactorDescription')}
          disabled={twoFactorDisabled}
        >
          <Switch
            checked={settings.security.twoFactor}
            disabled={twoFactorDisabled}
            onCheckedChange={(checked) => {
              void handleSecurityUpdate({ twoFactor: checked })
            }}
          />
        </SettingRow>

        <SettingRow
          icon={EyeOff}
          label={t('security.hideBalance')}
          description={t('security.hideBalanceDescription')}
        >
          <Switch
            checked={settings.security.hideBalance}
            onCheckedChange={(checked) => {
              void handleSecurityUpdate({ hideBalance: checked })
            }}
          />
        </SettingRow>

        <SettingRow
          icon={Clock}
          label={t('security.sessionTimeout')}
          description={t('security.sessionTimeoutDescription')}
        >
          <Select
            value={settings.security.sessionTimeout.toString()}
            onValueChange={(value) => {
              void handleSecurityUpdate({ sessionTimeout: Number.parseInt(value, 10) })
            }}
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

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex items-start gap-3 p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl">
        <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-foreground">{t('security.recommendationTitle')}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {twoFactorDisabled ? t('security.recommendationUnavailable') : t('security.recommendationBody')}
          </p>
        </div>
      </div>
    </div>
  )
}
