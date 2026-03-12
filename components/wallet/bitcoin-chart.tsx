"use client"

import { useState, useMemo, useEffect } from 'react'
import { useWallet } from '@/context/wallet-context'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, TrendingDown } from 'lucide-react'

type TimeRange = '1H' | '24H' | '7D' | '30D' | '1Y'

// Seeded random number generator for consistent results
function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

// Generate mock price data with deterministic values
function generatePriceData(basePrice: number, range: TimeRange) {
  const points: { time: string; price: number; timestamp: number }[] = []
  const volatility = 0.02 // 2% volatility
  let currentPrice = basePrice * (1 - volatility * 2)
  
  const config = {
    '1H': { count: 60, seed: 1, format: (i: number) => `${60 - i}m` },
    '24H': { count: 24, seed: 2, format: (i: number) => `${24 - i}h` },
    '7D': { count: 7, seed: 3, format: (i: number) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i % 7] },
    '30D': { count: 30, seed: 4, format: (i: number) => `${30 - i}d` },
    '1Y': { count: 12, seed: 5, format: (i: number) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i % 12] },
  }

  const { count, seed, format } = config[range]

  for (let i = 0; i < count; i++) {
    const randomValue = seededRandom(seed * 1000 + i)
    const change = (randomValue - 0.45) * volatility * basePrice
    currentPrice = Math.max(currentPrice + change, basePrice * 0.9)
    currentPrice = Math.min(currentPrice, basePrice * 1.1)
    
    points.push({
      time: format(i),
      price: currentPrice,
      timestamp: i,
    })
  }

  // Ensure last point is close to current price
  points[points.length - 1].price = basePrice
  
  return points
}

export function BitcoinChart() {
  const { btcPrice } = useWallet()
  const [timeRange, setTimeRange] = useState<TimeRange>('24H')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const data = useMemo(() => generatePriceData(btcPrice, timeRange), [btcPrice, timeRange])

  const priceChange = useMemo(() => {
    if (!mounted || data.length < 2) return 0
    const firstPrice = data[0].price
    const lastPrice = data[data.length - 1].price
    return ((lastPrice - firstPrice) / firstPrice) * 100
  }, [data, mounted])

  const isPositive = priceChange >= 0
  const minPrice = Math.min(...data.map(d => d.price))
  const maxPrice = Math.max(...data.map(d => d.price))

  const timeRanges: TimeRange[] = ['1H', '24H', '7D', '30D', '1Y']

  // Show skeleton until mounted to prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="bg-card border border-border rounded-xl p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-16 bg-muted rounded animate-pulse" />
              <div className="h-6 w-24 bg-muted rounded animate-pulse" />
            </div>
          </div>
          <div className="h-8 w-20 bg-muted rounded-lg animate-pulse" />
        </div>
        <div className="h-[180px] md:h-[220px] bg-muted/50 rounded-lg animate-pulse" />
        <div className="flex items-center justify-center gap-1 mt-4">
          {timeRanges.map((range) => (
            <div key={range} className="h-8 w-12 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-xl p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-orange-500" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.638 14.904c-1.602 6.43-8.113 10.34-14.542 8.736C2.67 22.05-1.244 15.525.362 9.105 1.962 2.67 8.475-1.243 14.9.358c6.43 1.605 10.342 8.115 8.738 14.546z"/>
              <path fill="#FFF" d="M14.6 10.9c.2-.9-.5-1.4-1.4-1.7l.3-1.2-.7-.2-.3 1.1c-.2 0-.4-.1-.6-.1l.3-1.1-.7-.2-.3 1.2c-.1 0-.3-.1-.4-.1l-1-.2-.2.8s.5.1.5.1c.3.1.3.3.3.4l-.3 1.3v.1c0 .2-.2.4-.5.4h-.5l-.4.9.9.2c.2 0 .3.1.5.1l-.3 1.2.7.2.3-1.2c.2.1.4.1.6.1l-.3 1.2.7.2.3-1.2c1.3.2 2.2.1 2.6-1 .3-.9 0-1.4-.7-1.7.5-.2.9-.5 1-1.1zm-1.8 2.5c-.2 1-.8.5-1.3.4l.4-1.6c.4.1.5.2.5.3.1.2.6.4.4.9zm.3-2.5c-.2.9-1.2.4-1.5.3l.3-1.4c.3.1.4.2.5.2.1.2.8.4.7.9z"/>
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">Bitcoin</h3>
            <p className="text-xl md:text-2xl font-bold text-foreground">
              ${btcPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
        
        <div className={`flex items-center gap-1 px-2 py-1 rounded-lg ${
          isPositive 
            ? 'bg-primary/10 text-primary' 
            : 'bg-destructive/10 text-destructive'
        }`}>
          {isPositive ? (
            <TrendingUp className="w-4 h-4" />
          ) : (
            <TrendingDown className="w-4 h-4" />
          )}
          <span className="text-sm font-medium">
            {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[180px] md:h-[220px] -mx-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <defs>
              <linearGradient id="btcGradient" x1="0" y1="0" x2="0" y2="1">
                <stop 
                  offset="0%" 
                  stopColor={isPositive ? 'hsl(var(--primary))' : 'hsl(var(--destructive))'} 
                  stopOpacity={0.3}
                />
                <stop 
                  offset="100%" 
                  stopColor={isPositive ? 'hsl(var(--primary))' : 'hsl(var(--destructive))'} 
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="time" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
              interval="preserveStartEnd"
            />
            <YAxis 
              domain={[minPrice * 0.998, maxPrice * 1.002]}
              axisLine={false}
              tickLine={false}
              tick={false}
              width={0}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-lg">
                      <p className="text-xs text-muted-foreground">{payload[0].payload.time}</p>
                      <p className="text-sm font-semibold text-foreground">
                        ${(payload[0].value as number).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  )
                }
                return null
              }}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke={isPositive ? 'hsl(var(--primary))' : 'hsl(var(--destructive))'}
              strokeWidth={2}
              fill="url(#btcGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Time Range Selector */}
      <div className="flex items-center justify-center gap-1 mt-4">
        {timeRanges.map((range) => (
          <button
            key={range}
            onClick={() => setTimeRange(range)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              timeRange === range
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            {range}
          </button>
        ))}
      </div>
    </div>
  )
}
