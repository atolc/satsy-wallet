"use client"

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useWallet, Transaction } from '@/context/wallet-context'
import { Input } from '@/components/ui/input'
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle2, Search, Filter, ExternalLink, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

function satsToBtc(sats: string | number): string {
  const n = typeof sats === 'string' ? parseInt(sats, 10) : sats
  if (isNaN(n)) return '0.00000000'
  return (n / 1e8).toFixed(8)
}

function truncateHash(hash: string | null, length: number = 8): string {
  if (!hash) return '-'
  if (hash.length <= length * 2) return hash
  return `${hash.slice(0, length)}...${hash.slice(-length)}`
}

export function HistoryView() {
  const router = useRouter()
  const { transactions, settings, dateLocale, t } = useWallet()
  const hideBalance = settings.security.hideBalance
  const [search, setSearch] = useState('')
  const [filterDirection, setFilterDirection] = useState<'all' | 'send' | 'receive'>('all')
  const [filterPaymentType, setFilterPaymentType] = useState<'all' | 'onchain' | 'lightning'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 5

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const searchLower = search.toLowerCase()
      const matchesSearch = search === '' ||
        (tx.address && tx.address.toLowerCase().includes(searchLower)) ||
        (tx.txHash && tx.txHash.toLowerCase().includes(searchLower)) ||
        (tx.paymentHash && tx.paymentHash.toLowerCase().includes(searchLower)) ||
        (tx.memo && tx.memo.toLowerCase().includes(searchLower))
      const matchesDirection = filterDirection === 'all' || tx.direction === filterDirection
      const matchesPaymentType = filterPaymentType === 'all' || tx.paymentType === filterPaymentType
      return matchesSearch && matchesDirection && matchesPaymentType
    })
  }, [transactions, search, filterDirection, filterPaymentType])

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage))
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex)

  const handleFilterChange = (type: 'direction' | 'paymentType' | 'search', value: string) => {
    setCurrentPage(1)
    if (type === 'direction') setFilterDirection(value as typeof filterDirection)
    if (type === 'paymentType') setFilterPaymentType(value as typeof filterPaymentType)
    if (type === 'search') setSearch(value)
  }

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString(dateLocale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getTypeIcon = (direction: Transaction['direction']) => {
    return direction === 'send' ? ArrowUpRight : ArrowDownLeft
  }

  const getTypeColor = (direction: Transaction['direction']) => {
    return direction === 'send'
      ? 'text-destructive bg-destructive/10'
      : 'text-primary bg-primary/10'
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/wallet')}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">{t('wallet.transactionHistory')}</h1>
          <p className="text-sm text-muted-foreground">{t('wallet.transactionCount', { count: transactions.length })}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-card border border-border rounded-xl p-3 md:p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t('wallet.searchPlaceholder')}
            value={search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="pl-10 h-10 bg-background border-border text-foreground placeholder:text-muted-foreground/50 text-sm"
          />
        </div>

        <div className="flex gap-2">
          <Select value={filterDirection} onValueChange={(v) => handleFilterChange('direction', v)}>
            <SelectTrigger className="flex-1 h-9 bg-background border-border text-foreground text-sm">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                <SelectValue placeholder={t('wallet.allTypes')} />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all" className="text-foreground focus:bg-secondary focus:text-foreground">{t('wallet.allTypes')}</SelectItem>
              <SelectItem value="send" className="text-foreground focus:bg-secondary focus:text-foreground">{t('wallet.sent')}</SelectItem>
              <SelectItem value="receive" className="text-foreground focus:bg-secondary focus:text-foreground">{t('wallet.received')}</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterPaymentType} onValueChange={(v) => handleFilterChange('paymentType', v)}>
            <SelectTrigger className="flex-1 h-9 bg-background border-border text-foreground text-sm">
              <SelectValue placeholder={t('wallet.allChannels')} />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all" className="text-foreground focus:bg-secondary focus:text-foreground">{t('wallet.allChannels')}</SelectItem>
              <SelectItem value="onchain" className="text-foreground focus:bg-secondary focus:text-foreground">{t('wallet.onchain')}</SelectItem>
              <SelectItem value="lightning" className="text-foreground focus:bg-secondary focus:text-foreground">{t('wallet.lightning')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm">{t('wallet.noTransactionsFound')}</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {paginatedTransactions.map((tx) => {
              const TypeIcon = getTypeIcon(tx.direction)
              const displayHash = tx.txHash || tx.paymentHash
              return (
                <div
                  key={tx.id}
                  className="p-4 hover:bg-secondary transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                      getTypeColor(tx.direction)
                    )}>
                      <TypeIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                            {tx.direction === 'send' ? t('wallet.sent') : t('wallet.received')}
                            {tx.paymentType === 'lightning' && (
                              <span className="inline-flex items-center gap-0.5 text-xs text-yellow-500">
                                <Zap className="w-3 h-3" /> LN
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatDate(tx.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            "text-sm font-semibold",
                            tx.direction === 'send' ? 'text-destructive' : 'text-primary'
                          )}>
                            {hideBalance
                              ? '••••••'
                              : `${tx.direction === 'send' ? '-' : '+'}${satsToBtc(tx.amountSats)}`
                            } BTC
                          </p>
                          <div className="flex items-center justify-end gap-1 mt-0.5">
                            {tx.status === 'confirmed' ? (
                              <CheckCircle2 className="w-3 h-3 text-primary" />
                            ) : (
                              <Clock className="w-3 h-3 text-orange-500" />
                            )}
                            <span className="text-xs text-muted-foreground">
                              {tx.status === 'confirmed'
                                ? tx.paymentType === 'onchain' ? `${tx.confirmations} conf.` : t('wallet.settled')
                                : tx.status === 'failed' ? t('wallet.failed') : t('wallet.pending')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Transaction Details */}
                      <div className="mt-3 bg-background rounded-lg p-3 space-y-2">
                        {tx.address && (
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">{t('wallet.address')}</span>
                            <span className="text-foreground font-mono">{truncateHash(tx.address)}</span>
                          </div>
                        )}
                        {tx.memo && (
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">{t('wallet.memo')}</span>
                            <span className="text-foreground truncate max-w-[180px]">{tx.memo}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{tx.paymentType === 'onchain' ? t('wallet.txHash') : t('wallet.paymentHash')}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-foreground font-mono">{truncateHash(displayHash, 6)}</span>
                            {tx.paymentType === 'onchain' && displayHash && (
                              <ExternalLink className="w-3 h-3 text-blue-500 cursor-pointer hover:text-blue-500/80" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination */}
        {filteredTransactions.length > 0 && (
          <div className="p-3 md:p-4 border-t border-border bg-background/50">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground order-2 sm:order-1">
                {t('wallet.showingTransactions', {
                  start: startIndex + 1,
                  end: Math.min(endIndex, filteredTransactions.length),
                  total: filteredTransactions.length,
                })}
              </p>

              <div className="flex items-center gap-1 order-1 sm:order-2">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label={t('wallet.firstPage')}
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label={t('wallet.previousPage')}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1 px-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                    .reduce((acc: (number | 'ellipsis')[], page, idx, arr) => {
                      if (idx > 0 && page - (arr[idx - 1] as number) > 1) acc.push('ellipsis')
                      acc.push(page)
                      return acc
                    }, [])
                    .map((item, idx) =>
                      item === 'ellipsis' ? (
                        <span key={`ellipsis-${idx}`} className="w-8 text-center text-muted-foreground text-sm">...</span>
                      ) : (
                        <button
                          key={item}
                          onClick={() => setCurrentPage(item)}
                          className={cn(
                            "w-8 h-8 rounded-lg text-sm font-medium transition-colors",
                            currentPage === item
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary border border-border text-muted-foreground hover:text-foreground hover:border-primary/50"
                          )}
                        >
                          {item}
                        </button>
                      )
                    )}
                </div>

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label={t('wallet.nextPage')}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label={t('wallet.lastPage')}
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
