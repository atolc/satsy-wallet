"use client"

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useWallet } from '@/context/wallet-context'
import { useTheme } from '@/context/theme-context'
import { useAuth } from '@/context/auth-context'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { ChevronDown, Sun, Moon, Settings, Network, LogOut } from 'lucide-react'

export function Header() {
  const { network, setNetwork, t } = useWallet()
  const { theme, toggleTheme } = useTheme()
  const { logout } = useAuth()
  const router = useRouter()

  const handleLogout = () => {
    void logout().finally(() => router.push('/login'))
  }

  return (
    <header className="relative top-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-md">
      <div className="max-w-2xl mx-auto flex items-center justify-between px-4 md:px-0 lg:px-0 py-3">
        {/* Left: Logo & App Name */}
        <div className="flex items-center gap-2">
          <Image src="/icon.svg" alt="Satsy" width={32} height={32} className="h-8 w-8" />
          <span className="text-lg font-semibold text-foreground hidden sm:block">
            Satsy Wallet
          </span>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
            aria-label={theme === 'dark' ? t('wallet.switchToLight') : t('wallet.switchToDark')}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* Network Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-9 px-2.5 md:px-3 rounded-lg bg-card border border-border flex items-center gap-2 text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors text-xs md:text-sm font-medium">
                <Network className="w-4 h-4" />
                <span className={`w-2 h-2 rounded-full ${network === 'mainnet' ? 'bg-primary' : 'bg-orange-500'
                  }`} />
                <span className="hidden xs:inline">{network === 'mainnet' ? t('wallet.mainnet') : t('wallet.testnet')}</span>
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setNetwork('mainnet')}
                className="cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-primary mr-2" />
                {t('wallet.mainnet')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setNetwork('testnet')}
                className="cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-orange-500 mr-2" />
                {t('wallet.testnet')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Settings */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                aria-label={t('wallet.settings')}
              >
                <Settings className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push('/wallet/settings')} className="cursor-pointer">
                <Settings className="w-4 h-4 mr-2" />
                {t('wallet.settings')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive">
                <LogOut className="w-4 h-4 mr-2" />
                {t('wallet.logout')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
