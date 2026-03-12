"use client"

import { usePathname, useRouter } from 'next/navigation'
import { Home, Send, Download, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { path: '/wallet', icon: Home, label: 'Dashboard' },
  { path: '/wallet/send', icon: Send, label: 'Send' },
  { path: '/wallet/receive', icon: Download, label: 'Receive' },
  { path: '/wallet/history', icon: Clock, label: 'History' },
]

export function Footer() {
  const pathname = usePathname()
  const router = useRouter()

  return (
    <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-2xl bg-background/95 backdrop-blur-md border-t border-l border-r border-border rounded-t-xl">
      <nav className="flex items-center justify-around px-2 py-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.path

          return (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors group",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
              aria-label={item.label}
            >
              <Icon className={cn("w-6 h-6", isActive && "text-primary")} />
              <span className="text-xs font-medium hidden sm:block">{item.label}</span>

              {isActive && (
                <div className="w-1.5 h-1.5 rounded-full bg-primary sm:hidden" />
              )}
            </button>
          )
        })}
      </nav>
    </footer>
  )
}
