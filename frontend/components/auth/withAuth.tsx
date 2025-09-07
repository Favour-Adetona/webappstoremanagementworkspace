"use client"

import type React from "react"

import type { ComponentType } from "react"
import { ProtectedRoute } from "./ProtectedRoute"

interface WithAuthOptions {
  requireAdmin?: boolean
  fallback?: React.ReactNode
}

export function withAuth<P extends object>(Component: ComponentType<P>, options: WithAuthOptions = {}) {
  const { requireAdmin = false, fallback } = options

  const AuthenticatedComponent = (props: P) => {
    return (
      <ProtectedRoute requireAdmin={requireAdmin} fallback={fallback}>
        <Component {...props} />
      </ProtectedRoute>
    )
  }

  AuthenticatedComponent.displayName = `withAuth(${Component.displayName || Component.name})`

  return AuthenticatedComponent
}
