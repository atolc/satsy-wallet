"use client"

import { createContext, useContext, useState, ReactNode } from 'react'

type User = {
  email: string
  name: string
}

type AuthContextType = {
  user: User | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
}

const STATIC_CREDENTIALS = {
  email: 'demo@satsywallet.com',
  password: 'satsy2026',
  name: 'Alex Mercer',
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logout: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  const login = async (email: string, password: string) => {
    // Simulate async call
    await new Promise((resolve) => setTimeout(resolve, 800))

    if (
      email.toLowerCase() === STATIC_CREDENTIALS.email &&
      password === STATIC_CREDENTIALS.password
    ) {
      setUser({ email: STATIC_CREDENTIALS.email, name: STATIC_CREDENTIALS.name })
      return { success: true }
    }

    return { success: false, error: 'Invalid email or password.' }
  }

  const register = async (name: string, email: string, _password: string) => {
    await new Promise((resolve) => setTimeout(resolve, 800))
    // Scaffolding: auto-accept any registration
    setUser({ email, name })
    return { success: true }
  }

  const logout = () => {
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
