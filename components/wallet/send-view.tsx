"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useWallet } from '@/context/wallet-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ArrowLeft, AlertCircle, Check, Loader2, Zap } from 'lucide-react'

function satsToBtc(sats: number) {
  return sats / 1e8
}

function isLightningInvoice(input: string) {
  const lower = input.trim().toLowerCase()
  return lower.startsWith('lnbc') || lower.startsWith('lntb') || lower.startsWith('lnbcrt')
}

function isValidBtcAddress(addr: string) {
  if (!addr) return false
  return addr.startsWith('bc1') || addr.startsWith('3') || addr.startsWith('1') || addr.startsWith('tb1')
}

export function SendView() {
  const router = useRouter()
  const {
    balanceSats,
    btcPrice,
    sendBitcoin,
    payLnInvoice,
    formatFiat,
    settings,
    lightningEnabled,
    lightningReason,
  } = useWallet()
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const isLn = isLightningInvoice(recipient)
  const balanceBtc = satsToBtc(balanceSats)

  const [feeRates, setFeeRates] = useState({ low: 500, medium: 1500, high: 5000 })
  useEffect(() => {
    fetch('/api/wallet/fees', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && data.fees) {
          const TYPICAL_TX_VBYTES = 220
          setFeeRates({
            high: data.fees.high.satPerVb * TYPICAL_TX_VBYTES,
            medium: data.fees.medium.satPerVb * TYPICAL_TX_VBYTES,
            low: data.fees.low.satPerVb * TYPICAL_TX_VBYTES,
          })
        }
      })
      .catch(() => {})
  }, [])
  const feeSats = isLn ? 0 : feeRates[priority]
  const feeBtc = satsToBtc(feeSats)
  const feeUSD = feeBtc * btcPrice

  const amountNum = parseFloat(amount) || 0
  const amountSats = Math.round(amountNum * 1e8)
  const total = amountNum + feeBtc
  const totalFiat = total * btcPrice

  const canSend = (() => {
    if (isLn) return lightningEnabled && recipient.trim().length > 10
    return isValidBtcAddress(recipient) && amountNum > 0 && Math.round(total * 1e8) <= balanceSats
  })()

  const handleSend = async () => {
    setIsSending(true)
    setSendError(null)

    let result: { ok: boolean; error?: string }

    if (isLn) {
      result = await payLnInvoice(recipient.trim())
    } else {
      result = await sendBitcoin(recipient.trim(), amountSats, priority)
    }

    setIsSending(false)

    if (result.ok) {
      setIsComplete(true)
    } else {
      setSendError(result.error || 'Transaction failed.')
    }
  }

  const resetForm = () => {
    setRecipient('')
    setAmount('')
    setShowConfirm(false)
    setIsComplete(false)
    setSendError(null)
    router.push('/wallet')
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
          <h1 className="text-xl md:text-2xl font-bold text-foreground">Send</h1>
          <p className="text-sm text-muted-foreground">Transfer crypto to another wallet</p>
        </div>
      </div>

      {/* Form */}
      <div className="bg-card border border-border rounded-xl p-4 md:p-6 space-y-4 md:space-y-5">
        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Asset</Label>
          <div className="h-12 bg-secondary border border-border text-foreground rounded-md flex items-center px-3 text-sm">
            Bitcoin (BTC)
          </div>
          <p className="text-xs text-muted-foreground">
            Available: {balanceBtc.toFixed(8)} BTC ({balanceSats.toLocaleString()} sats)
          </p>
        </div>

        {/* Recipient */}
        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Recipient Address or Lightning Invoice</Label>
          <Input
            type="text"
            placeholder="bc1q..., 3..., 1..., or lnbc..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="h-12 bg-secondary border-border text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20"
          />
          {isLn && (
            lightningEnabled ? (
              <p className="text-xs text-primary flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Lightning invoice detected — instant payment
              </p>
            ) : (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Lightning is unavailable. {lightningReason || 'Payments are disabled.'}
              </p>
            )
          )}
          {recipient && !isLn && !isValidBtcAddress(recipient) && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              Invalid Bitcoin address
            </p>
          )}
        </div>

        {/* Amount — hidden for Lightning invoices (amount is embedded in the BOLT11) */}
        {!isLn && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm text-muted-foreground">Amount</Label>
              <button
                onClick={() => setAmount(satsToBtc(balanceSats - feeSats).toFixed(8))}
                className="text-xs text-primary hover:underline"
              >
                Send Max
              </button>
            </div>
            <div className="relative">
              <Input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-12 bg-secondary border-border text-foreground placeholder:text-muted-foreground/50 pr-16 focus:border-primary focus:ring-primary/20"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                BTC
              </span>
            </div>
            {amountNum > 0 && (
              <p className="text-xs text-muted-foreground">
                ≈ {formatFiat(amountNum * btcPrice)} {settings.currency}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Transaction Priority</Label>
          {isLn ? (
            <div className="bg-secondary rounded-lg p-3 text-xs text-muted-foreground flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Lightning payments are instant — no on-chain fee required.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPriority(p)}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium transition-colors ${
                    priority === p
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
                  }`}
                >
                  <span className="block capitalize">{p}</span>
                  <span className="block mt-0.5 opacity-70">~{p === 'low' ? '60' : p === 'medium' ? '30' : '10'} min</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Fee Summary */}
        <div className="bg-background rounded-lg p-3 md:p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Network Fee</span>
            <span className="text-foreground">{feeBtc.toFixed(8)} BTC</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Fee in {settings.currency}</span>
            <span className="text-foreground">~{formatFiat(feeUSD)}</span>
          </div>
          <div className="pt-2 border-t border-border flex justify-between">
            <span className="text-sm font-medium text-foreground">Total</span>
            <div className="text-right">
              <p className="text-sm font-bold text-foreground">{total.toFixed(8)} BTC</p>
              <p className="text-xs text-muted-foreground">~{formatFiat(totalFiat)}</p>
            </div>
          </div>
        </div>

        {/* Submit */}
        <Button
          onClick={() => { setSendError(null); setShowConfirm(true) }}
          disabled={!canSend}
          className="w-full h-12 bg-primary text-primary-foreground font-semibold hover:bg-primary/90 disabled:bg-secondary disabled:text-muted-foreground"
        >
          {isLn ? 'Pay Invoice' : 'Review & Sign'}
        </Button>
      </div>

      {!lightningEnabled && (
        <div className="bg-secondary border border-border rounded-lg p-3 md:p-4">
          <p className="text-xs text-muted-foreground">
            <strong>Lightning unavailable:</strong> {lightningReason || 'The Lightning node is not ready.'}
          </p>
        </div>
      )}

      {/* Security Notice */}
      <div className="flex items-start gap-2 px-1">
        <div className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
          <Check className="w-2.5 h-2.5 text-primary" />
        </div>
        <p className="text-xs text-muted-foreground">
          Local Signing — Your private keys never leave this device
        </p>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent className="bg-card border-border text-foreground max-w-sm mx-4 sm:mx-auto">
          {isComplete ? (
            <div className="py-6 text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-primary" />
              </div>
              <DialogTitle className="text-xl mb-2">Transaction Sent!</DialogTitle>
              <DialogDescription className="text-muted-foreground text-sm">
                Your transaction has been broadcast to the network
              </DialogDescription>
              <Button
                onClick={resetForm}
                className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Done
              </Button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg text-foreground">Confirm Transaction</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Review the details before signing
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-4">
                <div className="bg-background rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">To</span>
                    <span className="text-foreground font-mono text-xs truncate max-w-[180px]">{recipient}</span>
                  </div>
                  {isLn ? (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Amount</span>
                      <span className="text-foreground text-xs italic">From invoice</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Amount</span>
                        <span className="text-foreground">{amount} BTC</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Fee</span>
                        <span className="text-foreground">{feeBtc.toFixed(8)} BTC</span>
                      </div>
                    </>
                  )}
                  {!isLn && (
                    <div className="pt-2 border-t border-border flex justify-between font-medium">
                      <span className="text-foreground">Total</span>
                      <span className="text-primary">{total.toFixed(8)} BTC</span>
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter className="flex-col sm:flex-row gap-2">
                {sendError && (
                  <p className="text-xs text-destructive text-center w-full flex items-center justify-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {sendError}
                  </p>
                )}
                <Button
                  variant="outline"
                  onClick={() => setShowConfirm(false)}
                  className="w-full sm:w-auto border-border text-foreground hover:bg-secondary"
                  disabled={isSending}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSend}
                  disabled={isSending}
                  className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isLn ? 'Paying...' : 'Signing...'}
                    </>
                  ) : (
                    isLn ? 'Pay Now' : 'Sign & Send'
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
