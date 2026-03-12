"use client"

import { useState } from 'react'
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
import { ArrowLeft, AlertCircle, Check, Loader2 } from 'lucide-react'

type SendViewProps = {
  onBack: () => void
}

export function SendView({ onBack }: SendViewProps) {
  const { btcBalance, btcPrice } = useWallet()
  const asset = 'BTC'
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  const balance = btcBalance

  const fees = {
    low: 0.00001,
    medium: 0.00002,
    high: 0.00005,
  }

  const fee = fees[priority]
  const feeUSD = fee * btcPrice

  const amountNum = parseFloat(amount) || 0
  const total = amountNum + fee
  const totalUSD = total * btcPrice

  const isValidAddress = () => {
    if (!recipient) return false
    return recipient.startsWith('bc1') || recipient.startsWith('3') || recipient.startsWith('1')
  }

  const canSend = isValidAddress() && amountNum > 0 && total <= balance

  const handleSend = async () => {
    setIsSending(true)
    // Simulate transaction
    await new Promise(resolve => setTimeout(resolve, 2000))
    setIsSending(false)
    setIsComplete(true)
  }

  const resetForm = () => {
    setRecipient('')
    setAmount('')
    setShowConfirm(false)
    setIsComplete(false)
    onBack()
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
            Available: {balance.toLocaleString('en-US', { maximumFractionDigits: 8 })} BTC
          </p>
        </div>

        {/* Recipient */}
        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Recipient Address</Label>
          <Input
            type="text"
            placeholder="bc1q..., 3..., or 1..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="h-12 bg-secondary border-border text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary/20"
          />
          {recipient && !isValidAddress() && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              Invalid Bitcoin address
            </p>
          )}
        </div>

        {/* Amount */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm text-muted-foreground">Amount</Label>
            <button
              onClick={() => setAmount((balance - fee).toString())}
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
              {asset}
            </span>
          </div>
          {amountNum > 0 && (
            <p className="text-xs text-muted-foreground">
              ≈ ${(amountNum * btcPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Transaction Priority</Label>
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
        </div>

        {/* Fee Summary */}
        <div className="bg-background rounded-lg p-3 md:p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Network Fee</span>
            <span className="text-foreground">{fee} BTC</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Fee in USD</span>
            <span className="text-foreground">~${feeUSD.toFixed(2)}</span>
          </div>
          <div className="pt-2 border-t border-border flex justify-between">
            <span className="text-sm font-medium text-foreground">Total</span>
            <div className="text-right">
              <p className="text-sm font-bold text-foreground">{total.toLocaleString('en-US', { maximumFractionDigits: 8 })} {asset}</p>
              <p className="text-xs text-muted-foreground">~${totalUSD.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Submit */}
        <Button
          onClick={() => setShowConfirm(true)}
          disabled={!canSend}
          className="w-full h-12 bg-primary text-primary-foreground font-semibold hover:bg-primary/90 disabled:bg-secondary disabled:text-muted-foreground"
        >
          Review & Sign
        </Button>
      </div>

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
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="text-foreground">{amount} {asset}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fee</span>
                    <span className="text-foreground">{fee} BTC</span>
                  </div>
                  <div className="pt-2 border-t border-border flex justify-between font-medium">
                    <span className="text-foreground">Total</span>
                    <span className="text-primary">{total.toFixed(8)} {asset}</span>
                  </div>
                </div>
              </div>
              <DialogFooter className="flex-col sm:flex-row gap-2">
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
                      Signing...
                    </>
                  ) : (
                    'Sign & Send'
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
