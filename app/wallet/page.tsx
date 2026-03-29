"use client"

import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { useWallet } from '@/context/wallet-context'
import { BalanceCard } from '@/components/wallet/balance-card'
import { QuickActions } from '@/components/wallet/quick-actions'
import { BitcoinChart } from '@/components/wallet/bitcoin-chart'
import { TransactionList } from '@/components/wallet/transaction-list'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function WalletPage() {
  const { settings, t } = useWallet()
  const router = useRouter()
  const compact = settings.display.compactMode

  return (
    <div className={cn(
      "animate-in fade-in duration-300",
      compact ? "space-y-2 md:space-y-3" : "space-y-4 md:space-y-6"
    )}>
      <BalanceCard />
      <QuickActions />
      <BitcoinChart />
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base md:text-lg font-semibold text-foreground">{t('wallet.recentActivity')}</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/wallet/history')}
            className="text-primary hover:text-primary/80 hover:bg-primary/10 -mr-2"
          >
            {t('wallet.viewAll')}
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
        <TransactionList limit={4} showHeader={false} />
      </div>
    </div>
  )
}
