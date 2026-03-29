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
  const emailDisabled = !smtpConfigured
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
          disabled={pushBlocked}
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
          disabled={emailDisabled}
        >
          <Switch
            checked={settings.notifications.email}
            disabled={!smtpConfigured}
            onCheckedChange={(checked) => {
              void updateNotificationSettings({ email: checked })
            }}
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
          disabled={transactionAlertsDisabled}
        >
          <Switch
            checked={settings.notifications.transactions}
            disabled={transactionAlertsDisabled}
            onCheckedChange={(checked) => {
              void updateNotificationSettings({ transactions: checked })
            }}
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
          disabled={transactionAlertsDisabled}
        >
          <Switch
            checked={settings.notifications.priceAlerts}
            disabled={transactionAlertsDisabled}
            onCheckedChange={(checked) => {
              void updateNotificationSettings({ priceAlerts: checked })
            }}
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
          disabled={marketingDisabled}
        >
          <Switch
            checked={settings.notifications.marketing}
            disabled={marketingDisabled}
            onCheckedChange={(checked) => {
              void updateNotificationSettings({ marketing: checked })
            }}
          />
        </SettingRow>
      </div>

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
