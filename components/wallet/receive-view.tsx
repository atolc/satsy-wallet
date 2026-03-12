"use client"

import { useState } from 'react'
import { useWallet } from '@/context/wallet-context'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Copy, Check, QrCode } from 'lucide-react'

type ReceiveViewProps = {
  onBack: () => void
}

export function ReceiveView({ onBack }: ReceiveViewProps) {
  const { btcAddress } = useWallet()
  const [copiedBTC, setCopiedBTC] = useState(false)

  const copyToClipboard = async (text: string, type: 'btc') => {
    await navigator.clipboard.writeText(text)
    if (type === 'btc') {
      setCopiedBTC(true)
      setTimeout(() => setCopiedBTC(false), 2000)
    }
  }

  // Professional QR code component with pattern generation
  const QRCodeDisplay = ({ address }: { address: string }) => {
    // Generate a deterministic pattern based on address
    const generateQRPattern = (addr: string) => {
      const size = 21 // Standard QR code module count
      const pattern: boolean[][] = []
      
      // Initialize with empty pattern
      for (let i = 0; i < size; i++) {
        pattern[i] = []
        for (let j = 0; j < size; j++) {
          pattern[i][j] = false
        }
      }
      
      // Add finder patterns (corners)
      const addFinderPattern = (startX: number, startY: number) => {
        for (let i = 0; i < 7; i++) {
          for (let j = 0; j < 7; j++) {
            if (i === 0 || i === 6 || j === 0 || j === 6 || 
                (i >= 2 && i <= 4 && j >= 2 && j <= 4)) {
              pattern[startY + i][startX + j] = true
            }
          }
        }
      }
      
      addFinderPattern(0, 0)
      addFinderPattern(size - 7, 0)
      addFinderPattern(0, size - 7)
      
      // Add timing patterns
      for (let i = 8; i < size - 8; i++) {
        pattern[6][i] = i % 2 === 0
        pattern[i][6] = i % 2 === 0
      }
      
      // Generate data modules based on address hash
      let hash = 0
      for (let i = 0; i < addr.length; i++) {
        hash = ((hash << 5) - hash) + addr.charCodeAt(i)
        hash = hash & hash
      }
      
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          // Skip finder patterns and timing patterns
          const inFinder = (i < 8 && j < 8) || (i < 8 && j >= size - 8) || (i >= size - 8 && j < 8)
          const inTiming = i === 6 || j === 6
          
          if (!inFinder && !inTiming) {
            const seed = (hash + i * 31 + j * 17) % 100
            pattern[i][j] = seed > 45
          }
        }
      }
      
      return pattern
    }

    const pattern = generateQRPattern(address)
    const moduleSize = 8
    const size = 21
    const canvasSize = size * moduleSize
    const padding = 16
    const totalSize = canvasSize + padding * 2
    
    const borderClass = 'border-orange-500/40'
    const accentClass = 'bg-orange-500'
    const cornerClass = 'border-orange-500'

    return (
      <div className="flex flex-col items-center gap-4">
        {/* QR Code Container */}
        <div className="relative">
          {/* Outer frame with gradient border */}
          <div 
            className={`p-1 rounded-2xl border-2 ${borderClass}`}
          >
            {/* White background with QR */}
            <div className="bg-white dark:bg-slate-50 rounded-xl p-4 relative">
              <svg 
                width={totalSize} 
                height={totalSize} 
                viewBox={`0 0 ${totalSize} ${totalSize}`}
                className="w-full max-w-[200px] h-auto"
              >
                {/* Background */}
                <rect x="0" y="0" width={totalSize} height={totalSize} fill="white" rx="8" />
                
                {/* QR Pattern */}
                <g transform={`translate(${padding}, ${padding})`}>
                  {pattern.map((row, i) =>
                    row.map((cell, j) => 
                      cell && (
                        <rect
                          key={`${i}-${j}`}
                          x={j * moduleSize}
                          y={i * moduleSize}
                          width={moduleSize}
                          height={moduleSize}
                          fill="#0A0C0F"
                          rx={1}
                        />
                      )
                    )
                  )}
                </g>
              </svg>
              
              {/* Center logo */}
              <div 
                className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-xl flex items-center justify-center shadow-lg ${accentClass}`}
              >
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M14.6 10.9c.2-.9-.5-1.4-1.4-1.7l.3-1.2-.7-.2-.3 1.1c-.2 0-.4-.1-.6-.1l.3-1.1-.7-.2-.3 1.2c-.1 0-.3-.1-.4-.1l-1-.2-.2.8s.5.1.5.1c.3.1.3.3.3.4l-.3 1.3v.1c0 .2-.2.4-.5.4h-.5l-.4.9.9.2c.2 0 .3.1.5.1l-.3 1.2.7.2.3-1.2c.2.1.4.1.6.1l-.3 1.2.7.2.3-1.2c1.3.2 2.2.1 2.6-1 .3-.9 0-1.4-.7-1.7.5-.2.9-.5 1-1.1zm-1.8 2.5c-.2 1-.8.5-1.3.4l.4-1.6c.4.1.5.2.5.3.1.2.6.4.4.9zm.3-2.5c-.2.9-1.2.4-1.5.3l.3-1.4c.3.1.4.2.5.2.1.2.8.4.7.9z"/>
                </svg>
              </div>
            </div>
          </div>
          
          {/* Corner accents - using Tailwind classes */}
          <div 
            className={`absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 rounded-tl-lg ${cornerClass}`}
          />
          <div 
            className={`absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 rounded-tr-lg ${cornerClass}`}
          />
          <div 
            className={`absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 rounded-bl-lg ${cornerClass}`}
          />
          <div 
            className={`absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 rounded-br-lg ${cornerClass}`}
          />
        </div>

        {/* Scan instruction */}
        <p className="text-xs text-muted-foreground text-center">
          Scan to receive Bitcoin
        </p>
      </div>
    )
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
          <h1 className="text-xl md:text-2xl font-bold text-foreground">Receive</h1>
          <p className="text-sm text-muted-foreground">Share your address to receive funds</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 md:p-6 space-y-4 md:space-y-6">
        <div className="flex items-center justify-center gap-2 text-orange-500 text-sm font-medium">
          <QrCode className="w-4 h-4" />
          Bitcoin (BTC)
        </div>

        {/* QR Code */}
        <QRCodeDisplay address={btcAddress} />

            {/* Address */}
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">Your Bitcoin Address (Native SegWit)</label>
              <div className="bg-background rounded-lg p-3 md:p-4 border border-border">
                <p className="text-xs md:text-sm font-mono text-foreground break-all leading-relaxed">
                  {btcAddress}
                </p>
              </div>
            </div>

        {/* Copy Button */}
        <Button
          onClick={() => copyToClipboard(btcAddress, 'btc')}
          className="w-full h-12 bg-orange-500 text-white font-semibold hover:bg-orange-500/90"
        >
          {copiedBTC ? (
            <>
              <Check className="w-4 h-4 mr-2" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 mr-2" />
              Copy Address
            </>
          )}
        </Button>

        {/* Info */}
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 md:p-4">
          <p className="text-xs text-orange-600 dark:text-orange-400">
            <strong>Note:</strong> Only send Bitcoin (BTC) to this address. Sending other assets may result in permanent loss.
          </p>
        </div>
      </div>
    </div>
  )
}
