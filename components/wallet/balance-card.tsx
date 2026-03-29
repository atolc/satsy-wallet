"use client"

import { useWallet } from '@/context/wallet-context'
import { TrendingUp, Loader2 } from 'lucide-react'

function satsToBtc(sats: number) {
  return sats / 1e8
}

export function BalanceCard() {
  const { balanceSats, pendingSats, btcPrice, isLoading, settings, formatFiat, t } = useWallet()
  const hideBalance = settings.security.hideBalance

  const btcBalance = satsToBtc(balanceSats)
  const btcPending = satsToBtc(pendingSats)
  const totalUSD = btcBalance * btcPrice
  const btcUSD = btcBalance * btcPrice

  const formatBtc = (value: number) => {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: 8,
      maximumFractionDigits: 8,
    })
  }

  return (
    <div className="space-y-3 md:space-y-4">
      {/* Total Balance Card */}
      <div className="bg-card border border-border rounded-xl p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-xs md:text-sm text-muted-foreground mb-1">{t('wallet.totalBalance')}</p>
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            ) : (
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight">
                {hideBalance ? '••••••' : (btcPrice ? formatFiat(totalUSD) : '—')}
              </h2>
            )}
          </div>
          {pendingSats > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-orange-500/10 rounded-full self-start sm:self-auto">
              <span className="text-xs font-medium text-orange-500">
                {hideBalance ? t('wallet.pendingBtc', { amount: '••••••••' }) : t('wallet.pendingBtc', { amount: formatBtc(btcPending) })}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Asset Cards Grid */}
      <div className="grid grid-cols-1 gap-3 md:gap-4">
        {/* BTC Card */}
        <div className="bg-card border border-border rounded-xl p-4 md:p-5 group hover:border-orange-500/50 transition-colors">
          <div className="flex items-start justify-between mb-3 md:mb-4">
            <div className="flex items-center gap-2.5 md:gap-3">
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-orange-500/10 flex items-center justify-center">
                <svg className="w-5 h-5 md:w-6 md:h-6 text-orange-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.638 14.904c-1.602 6.43-8.113 10.34-14.542 8.736C2.67 22.05-1.244 15.525.362 9.105 1.962 2.67 8.475-1.243 14.9.358c6.43 1.605 10.342 8.115 8.738 14.546z"/>
                  <path fill="currentColor" className="text-card" d="M14.36 10.65c.193-1.29-.79-1.984-2.135-2.446l.436-1.75-1.064-.265-.425 1.703c-.28-.07-.567-.136-.854-.2l.428-1.716-1.063-.265-.437 1.749c-.232-.053-.46-.105-.68-.16l.001-.005-1.467-.366-.283 1.136s.79.18.773.192c.43.108.51.39.496.616l-.497 1.994c.03.007.068.018.11.035l-.112-.028-.697 2.795c-.053.13-.187.327-.489.253.01.016-.774-.193-.774-.193l-.528 1.218 1.384.345c.258.064.51.132.758.195l-.44 1.768 1.063.265.437-1.75c.29.078.572.15.848.22l-.435 1.744 1.064.265.44-1.764c1.815.343 3.18.205 3.756-1.436.464-1.32-.023-2.083-.977-2.58.695-.16 1.217-.617 1.357-1.56zm-2.428 3.405c-.33 1.32-2.557.607-3.28.428l.585-2.346c.723.18 3.04.538 2.695 1.918zm.33-3.424c-.3 1.2-2.155.59-2.757.44l.53-2.126c.602.15 2.537.43 2.227 1.686z"/>
                </svg>
              </div>
              <div>
                <p className="text-sm md:text-base font-semibold text-foreground">{t('wallet.bitcoin')}</p>
                <p className="text-xs text-muted-foreground">BTC</p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-primary">
              <TrendingUp className="w-3 h-3" />
              <span className="text-xs">+3.2%</span>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-lg md:text-xl font-bold text-foreground">{hideBalance ? '••••••••' : `${formatBtc(btcBalance)} BTC`}</p>
            <p className="text-xs md:text-sm text-muted-foreground">{hideBalance ? '••••••' : (btcPrice ? formatFiat(btcUSD) : '—')}</p>
          </div>
          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {btcPrice ? t('wallet.oneBtcEquals', { price: formatFiat(btcPrice) }) : t('wallet.priceUnavailable')}
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              {hideBalance ? '••••••' : `${balanceSats.toLocaleString()} sats`}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
