"use client"

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight, AlertTriangle } from 'lucide-react'
import { WalletProvider, useWallet } from '@/context/wallet-context'
import { AuthProvider, useAuth } from '@/context/auth-context'
import { ThemeProvider } from '@/context/theme-context'
import { Header } from '@/components/wallet/header'
import { BalanceCard } from '@/components/wallet/balance-card'
import { QuickActions } from '@/components/wallet/quick-actions'
import { TransactionList } from '@/components/wallet/transaction-list'
import { SendView } from '@/components/wallet/send-view'
import { ReceiveView } from '@/components/wallet/receive-view'
import { HistoryView } from '@/components/wallet/history-view'
import { SettingsView } from '@/components/wallet/settings-view'
import { BitcoinChart } from '@/components/wallet/bitcoin-chart'
import { Footer } from '@/components/wallet/footer'
import { ViewShell } from '@/components/wallet/view-shell'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type View = 'dashboard' | 'send' | 'receive' | 'history' | 'settings'

function WalletApp() {
  const [currentView, setCurrentView] = useState<View>('dashboard')
  const { logout } = useAuth()
  const { settings, network } = useWallet()
  const router = useRouter()

  // Session timeout: auto-logout after inactivity
  const sessionTimeoutMs = settings.security.sessionTimeout * 60 * 1000

  const doLogout = useCallback(() => {
    void logout().finally(() => {
      router.push('/login')
    })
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

  const handleNavigate = (view: string) => {
    if (view === 'logout') {
      void logout().finally(() => {
        router.push('/login')
      })
      return
    }
    setCurrentView(view as View)
  }

  const handleBack = () => {
    setCurrentView('dashboard')
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header onNavigate={handleNavigate} />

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
          {currentView === 'dashboard' && (
            <div className={cn(
              "animate-in fade-in duration-300",
              compact ? "space-y-2 md:space-y-3" : "space-y-4 md:space-y-6"
            )}>
              <BalanceCard />
              <QuickActions onNavigate={handleNavigate} />
              <BitcoinChart />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base md:text-lg font-semibold text-foreground">Recent Activity</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleNavigate('history')}
                    className="text-primary hover:text-primary/80 hover:bg-primary/10 -mr-2"
                  >
                    View All
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
                <TransactionList limit={4} showHeader={false} />
              </div>
            </div>
          )}

          {currentView === 'send' && (
            <ViewShell>
              <SendView onBack={handleBack} />
            </ViewShell>
          )}

          {currentView === 'receive' && (
            <ViewShell>
              <ReceiveView onBack={handleBack} />
            </ViewShell>
          )}

          {currentView === 'history' && (
            <ViewShell>
              <HistoryView onBack={handleBack} />
            </ViewShell>
          )}

          {currentView === 'settings' && (
            <ViewShell>
              <SettingsView onBack={handleBack} />
            </ViewShell>
          )}
        </div>
      </main>

      <Footer currentView={currentView} onNavigate={handleNavigate} />
    </div>
  )
}

export function WalletPageClient() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WalletProvider>
          <WalletApp />
        </WalletProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
