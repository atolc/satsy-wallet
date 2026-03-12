"use client"

import { useRouter } from 'next/navigation'
import { Globe, Bell, Shield, Eye, Monitor, ChevronRight, ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

const menuItems = [
  {
    path: '/wallet/settings/general',
    icon: Globe,
    label: 'General',
    description: 'Currency, language preferences',
    iconColor: 'text-primary',
  },
  {
    path: '/wallet/settings/notifications',
    icon: Bell,
    label: 'Notifications',
    description: 'Push, email, alerts',
    iconColor: 'text-blue-500',
  },
  {
    path: '/wallet/settings/security',
    icon: Shield,
    label: 'Security',
    description: 'Authentication, session timeout',
    iconColor: 'text-orange-500',
  },
  {
    path: '/wallet/settings/privacy',
    icon: Eye,
    label: 'Privacy',
    description: 'Data sharing, analytics',
    iconColor: 'text-blue-600',
  },
  {
    path: '/wallet/settings/display',
    icon: Monitor,
    label: 'Display',
    description: 'Appearance, layout',
    iconColor: 'text-destructive',
  },
]

export default function SettingsPage() {
  const router = useRouter()

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.push('/wallet')}
          className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-xl md:text-2xl font-semibold text-foreground">Settings</h2>
      </div>

      <div className="space-y-3">
        {menuItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className="w-full flex items-center justify-between p-4 bg-card hover:bg-secondary border border-border rounded-xl transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <Icon className={cn("w-5 h-5", item.iconColor)} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
            </button>
          )
        })}
      </div>

      <div className="pt-6 text-center">
        <p className="text-xs text-muted-foreground">Satsy Wallet v1.0.0</p>
      </div>
    </div>
  )
}
