"use client"

import { useWallet } from '@/context/wallet-context'
import { Switch } from '@/components/ui/switch'
import { Smartphone, Mail, ArrowDownLeft, TrendingUp, Megaphone } from 'lucide-react'
import { SettingRow, SectionHeader } from '@/components/wallet/settings-ui'

export default function NotificationsSettingsPage() {
  const { settings, updateNotificationSettings } = useWallet()

  return (
    <div className="space-y-4">
      <SectionHeader title="Notifications" />

      <div className="bg-card border border-border rounded-xl p-4">
        <SettingRow icon={Smartphone} label="Push Notifications" description="Receive push notifications">
          <Switch
            checked={settings.notifications.push}
            onCheckedChange={(checked) => updateNotificationSettings({ push: checked })}
          />
        </SettingRow>

        <SettingRow icon={Mail} label="Email Notifications" description="Receive email updates">
          <Switch
            checked={settings.notifications.email}
            onCheckedChange={(checked) => updateNotificationSettings({ email: checked })}
          />
        </SettingRow>

        <SettingRow icon={ArrowDownLeft} label="Transaction Alerts" description="Notify on transactions">
          <Switch
            checked={settings.notifications.transactions}
            onCheckedChange={(checked) => updateNotificationSettings({ transactions: checked })}
          />
        </SettingRow>

        <SettingRow icon={TrendingUp} label="Price Alerts" description="Notify on price changes">
          <Switch
            checked={settings.notifications.priceAlerts}
            onCheckedChange={(checked) => updateNotificationSettings({ priceAlerts: checked })}
          />
        </SettingRow>

        <SettingRow icon={Megaphone} label="Marketing" description="Receive promotional content">
          <Switch
            checked={settings.notifications.marketing}
            onCheckedChange={(checked) => updateNotificationSettings({ marketing: checked })}
          />
        </SettingRow>
      </div>
    </div>
  )
}
