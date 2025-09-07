"use client"

import { useAuth } from "../frontend/contexts/AuthContext"
import { LoginForm } from "../frontend/components/login-form"
import { AppShell } from "../frontend/components/layout/app-shell"
import { DashboardPage } from "../frontend/components/dashboard/dashboard-page"

export default function Page() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return <LoginForm />
  }

  return (
    <AppShell>
      <DashboardPage />
    </AppShell>
  )
}
