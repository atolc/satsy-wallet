"use client"

import { useWallet, Transaction } from '@/context/wallet-context'
import { ArrowUpRight, ArrowDownLeft, Clock, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState, useEffect } from 'react'

type TransactionListProps = {
  limit?: number
  showHeader?: boolean
}

export function TransactionList({ limit, showHeader = true }: TransactionListProps) {
  const { transactions } = useWallet()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const displayTransactions = limit ? transactions.slice(0, limit) : transactions

  const formatDate = (date: Date) => {
    if (!mounted) return '...'
    
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))

    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const truncateAddress = (address: string) => {
    if (address.length <= 16) return address
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  const getTypeIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'send':
        return ArrowUpRight
      case 'receive':
        return ArrowDownLeft
    }
  }

  const getTypeColor = (type: Transaction['type']) => {
    switch (type) {
      case 'send':
        return 'text-destructive bg-destructive/10'
      case 'receive':
        return 'text-primary bg-primary/10'
    }
  }

  const getAssetColor = (asset: Transaction['asset']) => {
    return 'text-orange-500'
  }

  if (displayTransactions.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 md:p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mx-auto mb-3">
          <Clock className="w-6 h-6 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground text-sm">No transactions yet</p>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {showHeader && (
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-sm font-medium text-foreground">Recent Activity</h3>
        </div>
      )}
      <div className="divide-y divide-border">
        {displayTransactions.map((tx) => {
          const TypeIcon = getTypeIcon(tx.type)
          return (
            <div
              key={tx.id}
              className="px-4 py-3 hover:bg-secondary transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                {/* Icon */}
                <div className={cn(
                  "w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0",
                  getTypeColor(tx.type)
                )}>
                  <TypeIcon className="w-4 h-4 md:w-5 md:h-5" />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground capitalize truncate">
                      {tx.type === 'send' ? 'Sent' : 'Received'}
                    </p>
                    <p className={cn(
                      "text-sm font-semibold shrink-0",
                      tx.type === 'send' ? 'text-destructive' : 'text-primary'
                    )}>
                      {tx.type === 'send' ? '-' : '+'}
                      {tx.amount} <span className={getAssetColor(tx.asset)}>{tx.asset}</span>
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-muted-foreground truncate">
                      {truncateAddress(tx.address)}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {tx.status === 'confirmed' ? (
                        <CheckCircle2 className="w-3 h-3 text-primary" />
                      ) : (
                        <Clock className="w-3 h-3 text-orange-500" />
                      )}
                      <span className="text-xs text-muted-foreground">{formatDate(tx.date)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
