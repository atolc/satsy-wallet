"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { WalletProvider } from '@/context/wallet-context'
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

type View = 'dashboard' | 'send' | 'receive' | 'history' | 'settings'

function WalletApp() {
  const [currentView, setCurrentView] = useState<View>('dashboard')
  const { logout } = useAuth()
  const router = useRouter()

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

      <main className="flex-1 pt-[12px] px-4 pb-24 md:pb-28 md:px-4 md:pt-[16px]">
        <div className="max-w-2xl mx-auto py-4 md:py-6">
          {currentView === 'dashboard' && (
            <div className="space-y-4 md:space-y-6 animate-in fade-in duration-300">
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
