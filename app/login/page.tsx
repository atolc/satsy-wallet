"use client"

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { ThemeProvider } from '@/context/theme-context'
import { AuthProvider, useAuth } from '@/context/auth-context'

type TwoFactorState = {
  challengeId: string
  email: string
  expiresAt: string
}

function LoginForm() {
  const router = useRouter()
  const { login, verifyTwoFactor } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [twoFactorState, setTwoFactorState] = useState<TwoFactorState | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await login(email, password)

    if (result.success && result.requiresTwoFactor) {
      setTwoFactorState({
        challengeId: result.challengeId,
        email: result.email,
        expiresAt: result.expiresAt,
      })
      setVerificationCode('')
    } else if (result.success) {
      router.push('/wallet')
    } else {
      setError(result.error ?? 'Something went wrong.')
    }

    setLoading(false)
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!twoFactorState) {
      return
    }

    setError('')
    setLoading(true)

    const result = await verifyTwoFactor(twoFactorState.challengeId, verificationCode)

    if (result.success) {
      router.push('/wallet')
    } else {
      setError(result.error ?? 'Something went wrong.')
    }

    setLoading(false)
  }

  const handleResetTwoFactor = () => {
    setTwoFactorState(null)
    setVerificationCode('')
    setError('')
  }

  const expiresAtLabel = twoFactorState
    ? new Intl.DateTimeFormat(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(twoFactorState.expiresAt))
    : null

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      {/* Card */}
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <Image src="/icon.svg" alt="Satsy" width={40} height={40} className="h-10 w-10 mb-3" />
          <h1 className="text-xl font-semibold text-foreground">
            {twoFactorState ? 'Verify your sign-in' : 'Welcome back'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {twoFactorState
              ? `Enter the 6-digit code sent to ${twoFactorState.email}${expiresAtLabel ? ` before ${expiresAtLabel}` : ''}`
              : 'Log in to your Satsy Wallet'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={twoFactorState ? handleVerify : handleSubmit} className="bg-card border border-border rounded-2xl p-6 space-y-4">
          {twoFactorState ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">Two-factor authentication enabled</p>
                  <p className="text-xs text-muted-foreground">Finish sign-in with the verification code from your email.</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="verification-code" className="text-sm text-foreground">Verification code</Label>
                <div className="flex justify-center">
                  <InputOTP
                    id="verification-code"
                    maxLength={6}
                    value={verificationCode}
                    onChange={setVerificationCode}
                    containerClassName="justify-center"
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm text-foreground">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className="h-10"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm text-foreground">Password</Label>
                  <button type="button" className="text-xs text-primary hover:underline">
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    className="h-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full h-10" disabled={loading || (twoFactorState ? verificationCode.length !== 6 : false)}>
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                {twoFactorState ? 'Verifying...' : 'Signing in...'}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                {twoFactorState ? 'Verify code' : 'Sign in'}
                <ArrowRight className="w-4 h-4" />
              </span>
            )}
          </Button>

          {twoFactorState && (
            <Button type="button" variant="outline" className="w-full h-10" onClick={handleResetTwoFactor}>
              <span className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Use another account
              </span>
            </Button>
          )}
        </form>

        {/* Register link */}
        <p className="text-center text-sm text-muted-foreground mt-6">
          {"Don't have an account? "}
          <Link href="/register" className="text-primary hover:underline font-medium">
            Create one
          </Link>
        </p>

        <p className="text-center mt-6">
          <Link href="/" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            Back to home
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LoginForm />
      </AuthProvider>
    </ThemeProvider>
  )
}
