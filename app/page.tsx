"use client"

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Shield, Zap, Globe, Lock, ChevronRight, Bitcoin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeProvider } from '@/context/theme-context'

const features = [
  {
    icon: Bitcoin,
    title: 'Bitcoin Native',
    description: 'Native support for BTC with a clean send/receive flow and transparent network fees.',
  },
  {
    icon: Shield,
    title: 'Non-Custodial',
    description: 'Your keys, your coins. All signing happens locally — your private keys never leave your device.',
  },
  {
    icon: Zap,
    title: 'Fast Transfers',
    description: 'Move Bitcoin quickly with fee priority controls and a clear transaction preview before signing.',
  },
  {
    icon: Globe,
    title: 'Multi-Network',
    description: 'Switch between Mainnet and Testnet seamlessly. Perfect for developers and advanced users alike.',
  },
  {
    icon: Lock,
    title: 'Bank-Grade Security',
    description: 'End-to-end encryption, secure key storage, and biometric authentication keep your assets safe.',
  },
  {
    icon: ArrowRight,
    title: 'Simple Interface',
    description: 'Designed for both newcomers and experts. Clean, intuitive, and fast — the way crypto should be.',
  },
]

function LandingContent() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/icon.svg" alt="Satsy" width={28} height={28} className="h-7 w-7" />
            <span className="font-semibold text-foreground">Satsy Wallet</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-primary text-xs font-medium mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Now supporting native SegWit
            <ChevronRight className="w-3 h-3" />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-foreground leading-tight text-balance mb-6">
            Your secure gateway
            <br />
            to <span className="text-primary">Bitcoin</span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed text-balance max-w-xl mx-auto mb-10">
            Manage your Bitcoin with confidence. Send and receive BTC from one clean, non-custodial wallet.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" className="w-full sm:w-auto" asChild>
              <Link href="/register">
                Create Free Wallet
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto" asChild>
              <Link href="/login">Log in to Wallet</Link>
            </Button>
          </div>
        </div>

        {/* Mockup card */}
        <div className="mt-16 max-w-sm mx-auto">
          <div className="relative bg-card border border-border rounded-2xl p-5 shadow-xl text-left">
            {/* Glow */}
            <div className="absolute inset-0 rounded-2xl bg-primary/5 blur-xl -z-10" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs text-muted-foreground">Total Balance</p>
                <p className="text-2xl font-bold text-foreground mt-0.5">$24,891.32</p>
              </div>
              <div className="flex items-center gap-1 text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">
                +4.2%
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-full bg-secondary rounded-xl p-3">
                <p className="text-xs text-muted-foreground mb-1">Bitcoin</p>
                <p className="text-sm font-semibold text-foreground">0.3812 BTC</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 border-t border-border">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3 text-balance">
              Everything you need in one wallet
            </h2>
            <p className="text-muted-foreground text-sm md:text-base max-w-md mx-auto text-balance">
              Built for security, speed, and simplicity. No compromises.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="bg-card border border-border rounded-xl p-5 hover:border-primary/40 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1.5 text-sm">{feature.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 border-t border-border">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 text-balance">
            Ready to take control of your crypto?
          </h2>
          <p className="text-muted-foreground text-sm mb-8 text-balance">
            Join thousands of users who trust Satsy Wallet to manage their digital assets.
          </p>
          <Button size="lg" asChild>
            <Link href="/register">
              Get Started for Free
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Image src="/icon.svg" alt="Satsy" width={24} height={24} className="h-6 w-6" />
            <span className="text-sm text-muted-foreground">Satsy Wallet</span>
          </div>
          <p className="text-xs text-muted-foreground">
            &copy; 2026 Satsy Wallet. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Log in
            </Link>
            <Link href="/register" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function LandingPage() {
  return (
    <ThemeProvider>
      <LandingContent />
    </ThemeProvider>
  )
}
