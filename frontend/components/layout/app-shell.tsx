"use client"

import type React from "react"
import { NotificationPanel } from "@/components/layout/notification-panel"
import { UserNav } from "@/components/layout/user-nav"
import { cn } from "@/lib/utils"
import { Sidebar } from "@/components/layout/sidebar"
import { MobileSidebar } from "@/components/layout/sidebar"
import { useAuth } from "@/contexts/AuthContext"

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return null // ProtectedRoute will handle redirect
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
        <div className="container flex h-16 items-center px-4 sm:px-8">
          <MobileSidebar />
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">R</span>
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              RETAIL OPERATIONS
            </h1>
          </div>
          <div className="ml-auto flex items-center space-x-4">
            <NotificationPanel />
            <UserNav user={user} />
          </div>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden md:block w-64 border-r bg-background/50 backdrop-blur">
          <Sidebar />
        </aside>
        <main className={cn("flex-1 container px-4 py-6 sm:px-8 md:py-8 max-w-none")}>
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
