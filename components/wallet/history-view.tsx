"use client"

import { useState, useMemo } from 'react'
import { useWallet, Transaction } from '@/context/wallet-context'
import { Input } from '@/components/ui/input'
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle2, Search, Filter, ExternalLink, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type HistoryViewProps = {
  onBack: () => void
}

export function HistoryView({ onBack }: HistoryViewProps) {
  const { transactions } = useWallet()
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'send' | 'receive'>('all')
  const [filterAsset, setFilterAsset] = useState<'all' | 'BTC'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 5

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesSearch = search === '' || 
        tx.address.toLowerCase().includes(search.toLowerCase()) ||
        tx.hash.toLowerCase().includes(search.toLowerCase())
      const matchesType = filterType === 'all' || tx.type === filterType
      const matchesAsset = filterAsset === 'all' || tx.asset === filterAsset
      return matchesSearch && matchesType && matchesAsset
    })
  }, [transactions, search, filterType, filterAsset])

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  const handleFilterChange = (type: 'type' | 'asset' | 'search', value: string) => {
    setCurrentPage(1)
    if (type === 'type') setFilterType(value as typeof filterType)
    if (type === 'asset') setFilterAsset(value as typeof filterAsset)
    if (type === 'search') setSearch(value)
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const truncateAddress = (address: string, length: number = 8) => {
    if (address.length <= length * 2) return address
    return `${address.slice(0, length)}...${address.slice(-length)}`
  }

  const getTypeIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'send': return ArrowUpRight
      case 'receive': return ArrowDownLeft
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

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">Transaction History</h1>
          <p className="text-sm text-muted-foreground">{transactions.length} transactions</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-card border border-border rounded-xl p-3 md:p-4 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by address or hash..."
            value={search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="pl-10 h-10 bg-background border-border text-foreground placeholder:text-muted-foreground/50 text-sm"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <Select value={filterType} onValueChange={(v) => handleFilterChange('type', v)}>
            <SelectTrigger className="flex-1 h-9 bg-background border-border text-foreground text-sm">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                <SelectValue placeholder="All Types" />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all" className="text-foreground focus:bg-secondary focus:text-foreground">All Types</SelectItem>
              <SelectItem value="send" className="text-foreground focus:bg-secondary focus:text-foreground">Sent</SelectItem>
              <SelectItem value="receive" className="text-foreground focus:bg-secondary focus:text-foreground">Received</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterAsset} onValueChange={(v) => handleFilterChange('asset', v)}>
            <SelectTrigger className="flex-1 h-9 bg-background border-border text-foreground text-sm">
              <SelectValue placeholder="All Assets" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="all" className="text-foreground focus:bg-secondary focus:text-foreground">All Assets</SelectItem>
              <SelectItem value="BTC" className="text-foreground focus:bg-secondary focus:text-foreground">Bitcoin (BTC)</SelectItem>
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
            <p className="text-muted-foreground text-sm">No transactions found</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {paginatedTransactions.map((tx) => {
              const TypeIcon = getTypeIcon(tx.type)
              return (
                <div
                  key={tx.id}
                  className="p-4 hover:bg-secondary transition-colors"
                >
                  {/* Mobile Layout */}
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                      getTypeColor(tx.type)
                    )}>
                      <TypeIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <p className="text-sm font-medium text-foreground capitalize">
                            {tx.type === 'send' ? 'Sent' : 'Received'}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatDate(tx.date)}</p>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            "text-sm font-semibold",
                            tx.type === 'send' ? 'text-destructive' : 'text-primary'
                          )}>
                            {tx.type === 'send' ? '-' : '+'}
                            {tx.amount} {tx.asset}
                          </p>
                          <div className="flex items-center justify-end gap-1 mt-0.5">
                            {tx.status === 'confirmed' ? (
                              <CheckCircle2 className="w-3 h-3 text-primary" />
                            ) : (
                              <Clock className="w-3 h-3 text-orange-500" />
                            )}
                            <span className="text-xs text-muted-foreground">
                              {tx.status === 'confirmed' ? `${tx.confirmations} conf.` : 'Pending'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Transaction Details */}
                      <div className="mt-3 bg-background rounded-lg p-3 space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Address</span>
                          <span className="text-foreground font-mono">{truncateAddress(tx.address)}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">TX Hash</span>
                          <div className="flex items-center gap-1">
                            <span className="text-foreground font-mono">{truncateAddress(tx.hash, 6)}</span>
                            <ExternalLink className="w-3 h-3 text-blue-500 cursor-pointer hover:text-blue-500/80" />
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
              {/* Results info */}
              <p className="text-xs text-muted-foreground order-2 sm:order-1">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredTransactions.length)} of {filteredTransactions.length} transactions
              </p>

              {/* Pagination controls */}
              <div className="flex items-center gap-1 order-1 sm:order-2">
                {/* First page */}
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-muted-foreground"
                  aria-label="First page"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>

                {/* Previous page */}
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-muted-foreground"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Page numbers */}
                <div className="flex items-center gap-1 px-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => {
                      // Show first, last, current, and adjacent pages
                      return page === 1 || 
                             page === totalPages || 
                             Math.abs(page - currentPage) <= 1
                    })
                    .reduce((acc: (number | 'ellipsis')[], page, idx, arr) => {
                      // Add ellipsis where there are gaps
                      if (idx > 0 && page - (arr[idx - 1] as number) > 1) {
                        acc.push('ellipsis')
                      }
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

                {/* Next page */}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-muted-foreground"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Last page */}
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-muted-foreground"
                  aria-label="Last page"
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
