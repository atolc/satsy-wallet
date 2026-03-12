"use client"

import { useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle } from 'lucide-react'
import { WalletProvider, useWallet } from '@/context/wallet-context'
import { AuthProvider, useAuth } from '@/context/auth-context'
import { ThemeProvider } from '@/context/theme-context'
import { Header } from '@/components/wallet/header'
import { Footer } from '@/components/wallet/footer'
import { cn } from '@/lib/utils'

function WalletChrome({ children }: { children: React.ReactNode }) {
  const { settings, network } = useWallet()
  const { logout } = useAuth()
  const router = useRouter()

  const sessionTimeoutMs = settings.security.sessionTimeout * 60 * 1000

  const doLogout = useCallback(() => {
    void logout().finally(() => router.push('/login'))
  }, [logout, router])

  useEffect(() => {
    if (!sessionTimeoutMs) return
    let timer: ReturnType<typeof setTimeout>

    const resetTimer = () => {
      clearTimeout(timer)
      timer = setTimeout(doLogout, sessionTimeoutMs)
    }

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'] as const
    events.forEach(e => window.addEventListener(e, resetTimer))
    resetTimer()

    return () => {
      clearTimeout(timer)
      events.forEach(e => window.removeEventListener(e, resetTimer))
    }
  }, [sessionTimeoutMs, doLogout])

  const showTestnet = network === 'testnet' && settings.display.showTestnetWarning
  const compact = settings.display.compactMode

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {showTestnet && (
        <div className="bg-orange-500/10 border-b border-orange-500/30 px-4 py-2">
          <div className="max-w-2xl mx-auto flex items-center gap-2 text-orange-500">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <p className="text-xs font-medium">You are on Testnet — coins have no real value</p>
          </div>
        </div>
      )}

      <main className={cn(
        "flex-1 px-4 md:px-4",
        compact
          ? "pt-[8px] pb-20 md:pb-24 md:pt-[10px]"
          : "pt-[12px] pb-24 md:pb-28 md:pt-[16px]"
      )}>
        <div className={cn(
          "max-w-2xl mx-auto",
          compact ? "py-2 md:py-3" : "py-4 md:py-6"
        )}>
          {children}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export function WalletLayoutClient({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WalletProvider>
          <WalletChrome>{children}</WalletChrome>
        </WalletProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
