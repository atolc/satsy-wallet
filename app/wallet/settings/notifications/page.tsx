"use client"

import { useWallet } from '@/context/wallet-context'
import { Switch } from '@/components/ui/switch'
import { Smartphone, Mail, ArrowDownLeft, TrendingUp, Megaphone } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'

export default function NotificationsSettingsPage() {
  const {
    settings,
    notificationCapabilities,
    setPushNotificationsEnabled,
    updateNotificationSettings,
    t,
  } = useWallet()

  const pushSupported = notificationCapabilities.browserNotificationsSupported
  const pushPermission = notificationCapabilities.browserNotificationPermission
  const smtpConfigured = notificationCapabilities.smtpConfigured
  const pushBlocked = !pushSupported || pushPermission === 'denied'
  const transactionAlertsDisabled = !settings.notifications.push
  const marketingDisabled = !smtpConfigured || !settings.notifications.email

  return (
    <div className="space-y-4">
      <SectionHeader title={t('settings.notifications')} />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow
          icon={Smartphone}
          label={t('notifications.push')}
          description={
            !pushSupported
              ? t('notifications.pushUnsupported')
              : pushPermission === 'denied'
                ? t('notifications.pushDenied')
                : t('notifications.pushDescription')
          }
        >
          <Switch
            checked={settings.notifications.push}
            disabled={pushBlocked}
            onCheckedChange={(checked) => {
              void setPushNotificationsEnabled(checked)
            }}
          />
        </SettingRow>

        <SettingRow
          icon={Mail}
          label={t('notifications.email')}
          description={smtpConfigured ? t('notifications.emailDescription') : t('notifications.emailUnavailable')}
        >
          <Switch
            checked={settings.notifications.email}
            disabled={!smtpConfigured}
            onCheckedChange={(checked) => updateNotificationSettings({ email: checked })}
          />
        </SettingRow>

        <SettingRow
          icon={ArrowDownLeft}
          label={t('notifications.transactions')}
          description={
            transactionAlertsDisabled
              ? t('notifications.transactionsRequiresPush')
              : t('notifications.transactionsDescription')
          }
        >
          <Switch
            checked={settings.notifications.transactions}
            disabled={transactionAlertsDisabled}
            onCheckedChange={(checked) => updateNotificationSettings({ transactions: checked })}
          />
        </SettingRow>

        <SettingRow
          icon={TrendingUp}
          label={t('notifications.priceAlerts')}
          description={
            transactionAlertsDisabled
              ? t('notifications.priceAlertsRequiresPush')
              : t('notifications.priceAlertsDescription')
          }
        >
          <Switch
            checked={settings.notifications.priceAlerts}
            disabled={transactionAlertsDisabled}
            onCheckedChange={(checked) => updateNotificationSettings({ priceAlerts: checked })}
          />
        </SettingRow>

        <SettingRow
          icon={Megaphone}
          label={t('notifications.marketing')}
          description={
            !smtpConfigured
              ? t('notifications.marketingRequiresSmtp')
              : !settings.notifications.email
                ? t('notifications.marketingRequiresEmail')
                : t('notifications.marketingDescription')
          }
        >
          <Switch
            checked={settings.notifications.marketing}
            disabled={marketingDisabled}
            onCheckedChange={(checked) => updateNotificationSettings({ marketing: checked })}
          />
        </SettingRow>
      </div>

      {!smtpConfigured && (
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
          <p className="text-sm font-medium text-foreground">{t('notifications.smtpUnavailableTitle')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('notifications.smtpUnavailableBody')}</p>
        </div>
      )}

      {!pushSupported && (
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-medium text-foreground">{t('notifications.pushUnavailableTitle')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('notifications.pushUnavailableBody')}</p>
        </div>
      )}

      {pushPermission === 'denied' && (
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-medium text-foreground">{t('notifications.pushBlockedTitle')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('notifications.pushBlockedBody')}</p>
        </div>
      )}
    </div>
  )
}
