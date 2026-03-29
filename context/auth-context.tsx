"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

type User = {
  id: string
  email: string
  name: string | null
}

type AuthContextType = {
  user: User | null
  isAuthenticated: boolean
  isLoadingSession: boolean
  login: (email: string, password: string) => Promise<
    | { success: true; requiresTwoFactor: false }
    | { success: true; requiresTwoFactor: true; challengeId: string; email: string; expiresAt: string }
    | { success: false; error?: string }
  >
  verifyTwoFactor: (challengeId: string, code: string) => Promise<{ success: boolean; error?: string }>
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
}

type AuthApiSuccess = {
  ok: true
  user: User
}

type AuthTwoFactorResponse = {
  ok: true
  requiresTwoFactor: true
  challengeId: string
  email: string
  expiresAt: string
}

type AuthLoginResponse =
  | (AuthApiSuccess & { requiresTwoFactor?: false })
  | AuthTwoFactorResponse

type AuthApiError = {
  ok: false
  message: string
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoadingSession: false,
  login: async () => ({ success: false }),
  verifyTwoFactor: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logout: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoadingSession, setIsLoadingSession] = useState(true)

  useEffect(() => {
    let mounted = true

    async function loadSession() {
      try {
        const response = await fetch('/api/auth/session', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        })

        const data = (await response.json()) as
          | { authenticated: boolean; user: User | null }
          | AuthApiError

        if (!mounted) {
          return
        }

        if ('authenticated' in data && data.authenticated && data.user) {
          setUser(data.user)
          return
        }

        setUser(null)
      } catch {
        if (mounted) {
          setUser(null)
        }
      } finally {
        if (mounted) {
          setIsLoadingSession(false)
        }
      }
    }

    void loadSession()

    return () => {
      mounted = false
    }
  }, [])

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })

      const data = (await response.json()) as AuthLoginResponse | AuthApiError

      if (!response.ok || !data.ok) {
        return {
          success: false,
          error: 'message' in data ? data.message : 'Invalid email or password.',
        }
      }

      if ('requiresTwoFactor' in data && data.requiresTwoFactor) {
        return {
          success: true,
          requiresTwoFactor: true,
          challengeId: data.challengeId,
          email: data.email,
          expiresAt: data.expiresAt,
        }
      }

      setUser(data.user)
      return { success: true, requiresTwoFactor: false }
    } catch {
      return { success: false, error: 'Unable to sign in right now. Please try again.' }
    }
  }

  const verifyTwoFactor = async (challengeId: string, code: string) => {
    try {
      const response = await fetch('/api/auth/login/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ challengeId, code }),
      })

      const data = (await response.json()) as AuthApiSuccess | AuthApiError

      if (!response.ok || !data.ok) {
        return {
          success: false,
          error: 'message' in data ? data.message : 'Invalid verification code.',
        }
      }

      setUser(data.user)
      return { success: true }
    } catch {
      return { success: false, error: 'Unable to verify the code right now. Please try again.' }
    }
  }

  const register = async (name: string, email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ name, email, password }),
      })

      const data = (await response.json()) as AuthApiSuccess | AuthApiError

      if (!response.ok || !data.ok) {
        return {
          success: false,
          error: 'message' in data ? data.message : 'Unable to create your account.',
        }
      }

      setUser(data.user)
      return { success: true }
    } catch {
      return { success: false, error: 'Unable to register right now. Please try again.' }
    }
  }

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } finally {
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, isLoadingSession, login, verifyTwoFactor, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
