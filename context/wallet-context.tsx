"use client"

import { createContext, useContext, useState, ReactNode } from 'react'

export type Transaction = {
  id: string
  type: 'send' | 'receive'
  asset: 'BTC'
  amount: number
  address: string
  date: Date
  status: 'confirmed' | 'pending'
  confirmations?: number
  hash: string
}

export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'MXN'
export type Language = 'en' | 'es' | 'fr' | 'de' | 'ja'

export type Settings = {
  currency: Currency
  language: Language
  notifications: {
    push: boolean
    email: boolean
    transactions: boolean
    priceAlerts: boolean
    marketing: boolean
  }
  security: {
    biometric: boolean
    twoFactor: boolean
    sessionTimeout: number // minutes
    hideBalance: boolean
  }
  privacy: {
    analytics: boolean
    crashReports: boolean
  }
  display: {
    compactMode: boolean
    showTestnetWarning: boolean
  }
}

type WalletState = {
  isConnected: boolean
  network: 'mainnet' | 'testnet'
  btcBalance: number
  btcPrice: number
  btcAddress: string
  transactions: Transaction[]
  settings: Settings
}

type WalletContextType = WalletState & {
  setNetwork: (network: 'mainnet' | 'testnet') => void
  connectWallet: () => void
  disconnectWallet: () => void
  updateSettings: (settings: Partial<Settings>) => void
  updateNotificationSettings: (notifications: Partial<Settings['notifications']>) => void
  updateSecuritySettings: (security: Partial<Settings['security']>) => void
  updatePrivacySettings: (privacy: Partial<Settings['privacy']>) => void
  updateDisplaySettings: (display: Partial<Settings['display']>) => void
}

const mockTransactions: Transaction[] = [
  {
    id: '1',
    type: 'receive',
    asset: 'BTC',
    amount: 0.0234,
    address: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
    date: new Date(Date.now() - 1000 * 60 * 30),
    status: 'confirmed',
    confirmations: 6,
    hash: '7a91f5d8c3b2e1a09f8d7c6b5a4e3d2c1b0a9f8e7d6c5b4a3e2d1c0b9a8f7e6d5'
  },
  {
    id: '2',
    type: 'send',
    asset: 'BTC',
    amount: 0.0051,
    address: 'bc1q9v8w2m0x6evv7k5g9f2h3w4d8j6qf0r8m2l5dt',
    date: new Date(Date.now() - 1000 * 60 * 60 * 2),
    status: 'confirmed',
    confirmations: 18,
    hash: '5f3d9a2b8c1e4f7d0a6c9e2b3f1d4c8a7e5b2d6f9a1c3e8b0d4f7a2c6e1b9d3'
  },
  {
    id: '3',
    type: 'receive',
    asset: 'BTC',
    amount: 0.01,
    address: 'bc1q0xj4a7u9y2m8c5p3v6k1d4r7f9n2w5s8e0h3jt',
    date: new Date(Date.now() - 1000 * 60 * 60 * 24),
    status: 'confirmed',
    confirmations: 144,
    hash: '2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4'
  },
  {
    id: '4',
    type: 'send',
    asset: 'BTC',
    amount: 0.0012,
    address: '3FkJ8n7uV2b6qQ9rY4tM1pC5xW3zR8aH2L',
    date: new Date(Date.now() - 1000 * 60 * 60 * 48),
    status: 'pending',
    confirmations: 2,
    hash: '9c2f7a4d1b8e3f6a0d5c2b7e9a4f1d8b3c6e0a7d2f5b9c1e4a8d3f6b0c2e7a1'
  },
]

const defaultSettings: Settings = {
  currency: 'USD',
  language: 'en',
  notifications: {
    push: true,
    email: true,
    transactions: true,
    priceAlerts: false,
    marketing: false,
  },
  security: {
    biometric: false,
    twoFactor: false,
    sessionTimeout: 30,
    hideBalance: false,
  },
  privacy: {
    analytics: true,
    crashReports: true,
  },
  display: {
    compactMode: false,
    showTestnetWarning: true,
  },
}

const WalletContext = createContext<WalletContextType | undefined>(undefined)

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({
    isConnected: true,
    network: 'mainnet',
    btcBalance: 0.0847,
    btcPrice: 67432.18,
    btcAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    transactions: mockTransactions,
    settings: defaultSettings,
  })

  const setNetwork = (network: 'mainnet' | 'testnet') => {
    setState(prev => ({ ...prev, network }))
  }

  const connectWallet = () => {
    setState(prev => ({ ...prev, isConnected: true }))
  }

  const disconnectWallet = () => {
    setState(prev => ({ ...prev, isConnected: false }))
  }

  const updateSettings = (newSettings: Partial<Settings>) => {
    setState(prev => ({ 
      ...prev, 
      settings: { ...prev.settings, ...newSettings } 
    }))
  }

  const updateNotificationSettings = (notifications: Partial<Settings['notifications']>) => {
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        notifications: { ...prev.settings.notifications, ...notifications }
      }
    }))
  }

  const updateSecuritySettings = (security: Partial<Settings['security']>) => {
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        security: { ...prev.settings.security, ...security }
      }
    }))
  }

  const updatePrivacySettings = (privacy: Partial<Settings['privacy']>) => {
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        privacy: { ...prev.settings.privacy, ...privacy }
      }
    }))
  }

  const updateDisplaySettings = (display: Partial<Settings['display']>) => {
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        display: { ...prev.settings.display, ...display }
      }
    }))
  }

  return (
    <WalletContext.Provider value={{ 
      ...state, 
      setNetwork, 
      connectWallet, 
      disconnectWallet,
      updateSettings,
      updateNotificationSettings,
      updateSecuritySettings,
      updatePrivacySettings,
      updateDisplaySettings,
    }}>
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet() {
  const context = useContext(WalletContext)
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider')
  }
  return context
}
