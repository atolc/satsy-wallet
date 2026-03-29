"use client"

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useWallet } from '@/context/wallet-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Copy, Check, Zap, Bitcoin, Loader2 } from 'lucide-react'

type Tab = 'onchain' | 'lightning'

export function ReceiveView() {
  const router = useRouter()
  const { btcAddress, createInvoice, lightningEnabled, lightningReason } = useWallet()
  const [tab, setTab] = useState<Tab>('onchain')
  const [copiedValue, setCopiedValue] = useState(false)

  // Lightning state
  const [lnAmount, setLnAmount] = useState('')
  const [lnMemo, setLnMemo] = useState('')
  const [lnInvoice, setLnInvoice] = useState<string | null>(null)
  const [lnLoading, setLnLoading] = useState(false)
  const [lnError, setLnError] = useState<string | null>(null)

  // QR code state
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)

  const fetchQr = useCallback(async (value: string) => {
    try {
      const res = await fetch('/api/wallet/qrcode', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value }),
      })
      const data = await res.json()
      if (data.ok) setQrDataUrl(data.dataUrl)
    } catch {
      setQrDataUrl(null)
    }
  }, [])

  // Fetch QR for on-chain address
  useEffect(() => {
    if (!lightningEnabled && tab === 'lightning') {
      setTab('onchain')
    }
  }, [lightningEnabled, tab])

  useEffect(() => {
    if (tab === 'onchain' && btcAddress) {
      void fetchQr(`bitcoin:${btcAddress}`)
    }
  }, [tab, btcAddress, fetchQr])

  // Fetch QR for lightning invoice
  useEffect(() => {
    if (tab === 'lightning' && lnInvoice) {
      void fetchQr(lnInvoice)
    }
  }, [tab, lnInvoice, fetchQr])

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedValue(true)
    setTimeout(() => setCopiedValue(false), 2000)
  }

  const handleCreateInvoice = async () => {
    const sats = Math.round(parseFloat(lnAmount) * 1e8)
    if (!sats || sats <= 0) return

    setLnLoading(true)
    setLnError(null)
    const result = await createInvoice(sats, lnMemo || undefined)
    setLnLoading(false)

    if (result.ok) {
      setLnInvoice(result.paymentRequest)
    } else {
      setLnError(result.error)
    }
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
          <h1 className="text-xl md:text-2xl font-bold text-foreground">Receive</h1>
          <p className="text-sm text-muted-foreground">Share your address to receive funds</p>
        </div>
      </div>

      {/* Tab selector */}
      <div className="grid grid-cols-2 gap-2 bg-card border border-border rounded-xl p-1">
        <button
          onClick={() => { setTab('onchain'); setCopiedValue(false) }}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            tab === 'onchain' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Bitcoin className="w-4 h-4" /> On-chain
        </button>
        <button
          onClick={() => {
            if (!lightningEnabled) {
              return
            }
            setTab('lightning')
            setCopiedValue(false)
          }}
          disabled={!lightningEnabled}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            tab === 'lightning'
              ? 'bg-primary text-primary-foreground'
              : lightningEnabled
                ? 'text-muted-foreground hover:text-foreground'
                : 'text-muted-foreground/50 cursor-not-allowed'
          }`}
        >
          <Zap className="w-4 h-4" /> Lightning
        </button>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 md:p-6 space-y-4 md:space-y-6">
        {/* On-chain tab */}
        {tab === 'onchain' && (
          <>
            {/* QR Code */}
            <div className="flex flex-col items-center gap-4">
              {qrDataUrl ? (
                <div className="p-1 rounded-2xl border-2 border-orange-500/40">
                  <div className="bg-white rounded-xl p-4">
                    <img src={qrDataUrl} alt="Bitcoin address QR" className="w-48 h-48" />
                  </div>
                </div>
              ) : (
                <div className="w-48 h-48 bg-secondary rounded-xl flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              )}
              <p className="text-xs text-muted-foreground text-center">Scan to receive Bitcoin</p>
            </div>

            {/* Address */}
            <div className="space-y-2">
              <div>
                <label className="text-xs text-muted-foreground">Your Bitcoin Address</label>
              </div>
              <div className="bg-background rounded-lg p-3 md:p-4 border border-border">
                <p className="text-xs md:text-sm font-mono text-foreground break-all leading-relaxed">
                  {btcAddress || 'Loading...'}
                </p>
              </div>
            </div>

            {/* Copy Button */}
            <Button
              onClick={() => btcAddress && copyToClipboard(btcAddress)}
              disabled={!btcAddress}
              className="w-full h-12 bg-orange-500 text-white font-semibold hover:bg-orange-500/90"
            >
              {copiedValue ? (
                <><Check className="w-4 h-4 mr-2" /> Copied!</>
              ) : (
                <><Copy className="w-4 h-4 mr-2" /> Copy Address</>
              )}
            </Button>
          </>
        )}

        {/* Lightning tab */}
        {tab === 'lightning' && lightningEnabled && (
          <>
            {!lnInvoice ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Amount (BTC)</Label>
                  <Input
                    type="number"
                    placeholder="0.001"
                    value={lnAmount}
                    onChange={(e) => setLnAmount(e.target.value)}
                    className="h-12 bg-secondary border-border text-foreground placeholder:text-muted-foreground/50"
                  />
                  {lnAmount && parseFloat(lnAmount) > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {Math.round(parseFloat(lnAmount) * 1e8).toLocaleString()} sats
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Memo (optional)</Label>
                  <Input
                    type="text"
                    placeholder="Payment for..."
                    value={lnMemo}
                    onChange={(e) => setLnMemo(e.target.value)}
                    className="h-12 bg-secondary border-border text-foreground placeholder:text-muted-foreground/50"
                  />
                </div>
                {lnError && (
                  <p className="text-xs text-destructive">{lnError}</p>
                )}
                <Button
                  onClick={handleCreateInvoice}
                  disabled={lnLoading || !lnAmount || parseFloat(lnAmount) <= 0}
                  className="w-full h-12 bg-primary text-primary-foreground font-semibold hover:bg-primary/90"
                >
                  {lnLoading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating Invoice...</>
                  ) : (
                    <><Zap className="w-4 h-4 mr-2" /> Create Invoice</>
                  )}
                </Button>
              </div>
            ) : (
              <>
                {/* QR Code for invoice */}
                <div className="flex flex-col items-center gap-4">
                  {qrDataUrl ? (
                    <div className="p-1 rounded-2xl border-2 border-primary/40">
                      <div className="bg-white rounded-xl p-4">
                        <img src={qrDataUrl} alt="Lightning invoice QR" className="w-48 h-48" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-48 h-48 bg-secondary rounded-xl flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground text-center">Scan to pay Lightning invoice</p>
                </div>

                {/* Invoice string */}
                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground">Lightning Invoice (BOLT-11)</label>
                  <div className="bg-background rounded-lg p-3 md:p-4 border border-border max-h-24 overflow-y-auto">
                    <p className="text-xs font-mono text-foreground break-all leading-relaxed">
                      {lnInvoice}
                    </p>
                  </div>
                </div>

                {/* Copy + New Invoice buttons */}
                <div className="flex gap-2">
                  <Button
                    onClick={() => copyToClipboard(lnInvoice)}
                    className="flex-1 h-12 bg-primary text-primary-foreground font-semibold hover:bg-primary/90"
                  >
                    {copiedValue ? (
                      <><Check className="w-4 h-4 mr-2" /> Copied!</>
                    ) : (
                      <><Copy className="w-4 h-4 mr-2" /> Copy Invoice</>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => { setLnInvoice(null); setLnAmount(''); setLnMemo(''); setQrDataUrl(null) }}
                    className="h-12 border-border text-foreground hover:bg-secondary"
                  >
                    New
                  </Button>
                </div>
              </>
            )}
          </>
        )}

        {/* Info */}
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 md:p-4">
          <p className="text-xs text-orange-600 dark:text-orange-400">
            {tab === 'onchain' ? (
              <><strong>Note:</strong> Only send Bitcoin (BTC) to this address. Sending other assets may result in permanent loss.</>
            ) : (
              <><strong>Note:</strong> Lightning invoices expire after 1 hour. The sender must pay before it expires.</>
            )}
          </p>
        </div>

        {!lightningEnabled && (
          <div className="bg-secondary border border-border rounded-lg p-3 md:p-4">
            <p className="text-xs text-muted-foreground">
              <strong>Lightning unavailable:</strong> {lightningReason || 'The Lightning node is not ready.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
