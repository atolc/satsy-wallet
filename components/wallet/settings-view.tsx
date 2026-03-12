"use client"

import { useState } from 'react'
import { useWallet, Currency, Language } from '@/context/wallet-context'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { 
  ArrowLeft, 
  Globe, 
  Bell, 
  Shield, 
  Eye, 
  Monitor,
  ChevronRight,
  DollarSign,
  Languages,
  Fingerprint,
  Lock,
  Clock,
  EyeOff,
  BarChart3,
  Bug,
  LayoutGrid,
  AlertTriangle,
  Mail,
  Smartphone,
  TrendingUp,
  Megaphone
} from 'lucide-react'

type SettingsViewProps = {
  onBack: () => void
}

type SettingsSection = 'main' | 'general' | 'notifications' | 'security' | 'privacy' | 'display'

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

const sessionTimeouts = [
  { value: 5, label: '5 minutes' },
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 60, label: '1 hour' },
  { value: 120, label: '2 hours' },
]

export function SettingsView({ onBack }: SettingsViewProps) {
  const { 
    settings, 
    updateSettings, 
    updateNotificationSettings, 
    updateSecuritySettings, 
    updatePrivacySettings,
    updateDisplaySettings 
  } = useWallet()
  const [section, setSection] = useState<SettingsSection>('main')

  const SectionHeader = ({ title, onBack: goBack }: { title: string; onBack: () => void }) => (
    <div className="flex items-center gap-3 mb-6">
      <button
        onClick={goBack}
        className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h2 className="text-xl md:text-2xl font-semibold text-foreground">{title}</h2>
    </div>
  )

  const SettingRow = ({ 
    icon: Icon, 
    label, 
    description, 
    children,
    className
  }: { 
    icon: React.ElementType
    label: string
    description?: string
    children: React.ReactNode
    className?: string
  }) => (
    <div className={cn("flex items-center justify-between py-4 border-b border-border last:border-0", className)}>
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
          <Icon className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{label}</p>
          {description && (
            <p className="text-xs text-muted-foreground truncate">{description}</p>
          )}
        </div>
      </div>
      <div className="flex-shrink-0 ml-3">
        {children}
      </div>
    </div>
  )

  const MenuButton = ({ 
    icon: Icon, 
    label, 
    description, 
    onClick,
    iconColor = 'text-muted-foreground'
  }: { 
    icon: React.ElementType
    label: string
    description: string
    onClick: () => void
    iconColor?: string
  }) => (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between p-4 bg-card hover:bg-secondary border border-border rounded-xl transition-colors group"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
          <Icon className={cn("w-5 h-5", iconColor)} />
        </div>
        <div className="text-left">
          <p className="text-sm font-medium text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
    </button>
  )

  // Main Settings Menu
  if (section === 'main') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl md:text-2xl font-semibold text-foreground">Settings</h2>
        </div>

        <div className="space-y-3">
          <MenuButton
            icon={Globe}
            label="General"
            description="Currency, language preferences"
            onClick={() => setSection('general')}
            iconColor="text-primary"
          />
          <MenuButton
            icon={Bell}
            label="Notifications"
            description="Push, email, alerts"
            onClick={() => setSection('notifications')}
            iconColor="text-blue-500"
          />
          <MenuButton
            icon={Shield}
            label="Security"
            description="Authentication, session timeout"
            onClick={() => setSection('security')}
            iconColor="text-orange-500"
          />
          <MenuButton
            icon={Eye}
            label="Privacy"
            description="Data sharing, analytics"
            onClick={() => setSection('privacy')}
            iconColor="text-blue-600"
          />
          <MenuButton
            icon={Monitor}
            label="Display"
            description="Appearance, layout"
            onClick={() => setSection('display')}
            iconColor="text-destructive"
          />
        </div>

        {/* App Version */}
        <div className="pt-6 text-center">
          <p className="text-xs text-muted-foreground">Satsy Wallet v1.0.0</p>
        </div>
      </div>
    )
  }

  // General Settings
  if (section === 'general') {
    return (
      <div className="space-y-4">
        <SectionHeader title="General" onBack={() => setSection('main')} />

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

  // Notifications Settings
  if (section === 'notifications') {
    return (
      <div className="space-y-4">
        <SectionHeader title="Notifications" onBack={() => setSection('main')} />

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

          <SettingRow icon={ArrowLeft} label="Transaction Alerts" description="Notify on transactions">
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

  // Security Settings
  if (section === 'security') {
    return (
      <div className="space-y-4">
        <SectionHeader title="Security" onBack={() => setSection('main')} />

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

        {/* Security Warning */}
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

  // Privacy Settings
  if (section === 'privacy') {
    return (
      <div className="space-y-4">
        <SectionHeader title="Privacy" onBack={() => setSection('main')} />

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

  // Display Settings
  if (section === 'display') {
    return (
      <div className="space-y-4">
        <SectionHeader title="Display" onBack={() => setSection('main')} />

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

  return null
}
