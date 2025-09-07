"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { apiClient } from "../lib/api-client"

interface User {
  id: number
  username: string
  name: string
  email?: string
  role: "ADMIN" | "STAFF"
  isActive: boolean
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  register: (userData: {
    username: string
    name: string
    password: string
    email?: string
  }) => Promise<boolean>
  isAuthenticated: boolean
  isAdmin: boolean
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Initialize auth state on mount
  useEffect(() => {
    initializeAuth()
  }, [])

  const initializeAuth = async () => {
    try {
      // Check if we have a stored user and token
      const storedUser = apiClient["getCurrentUser"]?.() || null
      const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null

      if (storedUser && token) {
        // Verify token is still valid by fetching profile
        try {
          const response = await apiClient.auth.getProfile()
          if (response.success && response.data?.user) {
            setUser(response.data.user)
          } else {
            // Token invalid, clear auth data
            apiClient.clearToken()
            setUser(null)
          }
        } catch (error) {
          // Token expired or invalid
          apiClient.clearToken()
          setUser(null)
        }
      }
    } catch (error) {
      console.error("Auth initialization error:", error)
      apiClient.clearToken()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      setLoading(true)
      const response = await apiClient.auth.login({ username, password })

      if (response.success && response.data?.user) {
        setUser(response.data.user)
        return true
      }
      return false
    } catch (error) {
      console.error("Login error:", error)
      return false
    } finally {
      setLoading(false)
    }
  }

  const register = async (userData: {
    username: string
    name: string
    password: string
    email?: string
  }): Promise<boolean> => {
    try {
      setLoading(true)
      const response = await apiClient.auth.register(userData)

      if (response.success) {
        // Auto-login after successful registration
        return await login(userData.username, userData.password)
      }
      return false
    } catch (error) {
      console.error("Registration error:", error)
      return false
    } finally {
      setLoading(false)
    }
  }

  const logout = async (): Promise<void> => {
    try {
      await apiClient.auth.logout()
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      setUser(null)
      apiClient.clearToken()
      router.push("/")
    }
  }

  const refreshUser = async (): Promise<void> => {
    try {
      const response = await apiClient.auth.getProfile()
      if (response.success && response.data?.user) {
        setUser(response.data.user)
      }
    } catch (error) {
      console.error("Refresh user error:", error)
      // If refresh fails, user might be logged out
      setUser(null)
      apiClient.clearToken()
    }
  }

  const value: AuthContextType = {
    user,
    loading,
    login,
    logout,
    register,
    isAuthenticated: !!user,
    isAdmin: user?.role === "ADMIN",
    refreshUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
