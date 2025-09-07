"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { DollarSign, TrendingUp, ShoppingCart, Sparkles, BarChart3, AlertTriangle, Calendar } from "lucide-react"
import { SalesChart } from "@/components/dashboard/sales-chart"
import { AnalyticsChart } from "@/components/dashboard/analytics-chart"
import { StatsCards } from "@/components/dashboard/stats-cards"
import { LowStockTable } from "@/components/dashboard/low-stock-table"
import { ExpiryAlertsTable } from "@/components/dashboard/expiry-alerts-table"
import { TopSellingProducts } from "@/components/dashboard/top-selling-products"
import { AuditTrail } from "@/components/dashboard/audit-trail"
import { getFromLocalStorage, isAdmin } from "@/lib/local-storage"

export function DashboardPage() {
  const [products, setProducts] = useState<any[]>([])
  const [sales, setSales] = useState<any[]>([])
  const [lowStockItems, setLowStockItems] = useState<any[]>([])
  const [expiringItems, setExpiringItems] = useState<any[]>([])
  const [todaySales, setTodaySales] = useState<any[]>([])
  const [todayRevenue, setTodayRevenue] = useState(0)
  const [todayTransactions, setTodayTransactions] = useState(0)
  const [activeTab, setActiveTab] = useState("overview")
  const admin = isAdmin()

  useEffect(() => {
    // Load data from localStorage
    const productsData = getFromLocalStorage("products") || []
    const salesData = getFromLocalStorage("sales") || []

    setProducts(productsData)
    setSales(salesData)

    // Filter low stock items
    const lowStock = productsData.filter((product: any) => product.stock <= product.lowStockThreshold)
    setLowStockItems(lowStock)

    // Filter items expiring in the next 30 days
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

    const expiring = productsData.filter((product: any) => {
      const expiryDate = new Date(product.expiryDate)
      return expiryDate <= thirtyDaysFromNow
    })
    setExpiringItems(expiring)

    // Calculate today's sales and revenue
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todaySalesData = salesData.filter((sale: any) => {
      const saleDate = new Date(sale.date)
      saleDate.setHours(0, 0, 0, 0)
      return saleDate.getTime() === today.getTime()
    })

    setTodaySales(todaySalesData)
    setTodayTransactions(todaySalesData.length)
    setTodayRevenue(todaySalesData.reduce((sum: number, sale: any) => sum + sale.total, 0))
  }, [])

  // Listen for external tab changes (from user nav)
  useEffect(() => {
    const handleTabChange = (event: CustomEvent) => {
      if (event.detail === "audit") {
        setActiveTab("audit")
      }
    }

    window.addEventListener("changeTab" as any, handleTabChange)
    return () => window.removeEventListener("changeTab" as any, handleTabChange)
  }, [])

  if (!admin) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Dashboard
            </h2>
            <p className="text-muted-foreground">Welcome back! Here's your daily overview.</p>
          </div>
        </div>

        {/* Today's Sales and Revenue - Only visible to staff */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="card-hover border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Today's Revenue</CardTitle>
              <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg">
                <DollarSign className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-700 dark:text-green-400">₦{todayRevenue.toFixed(2)}</div>
              <p className="text-sm text-muted-foreground mt-2">From {todayTransactions} transactions today</p>
            </CardContent>
          </Card>

          <Card className="card-hover border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Products Sold Today</CardTitle>
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 shadow-lg">
                <ShoppingCart className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-700 dark:text-blue-400">
                {todaySales.reduce((total, sale) => {
                  return total + sale.items.reduce((itemTotal, item) => itemTotal + item.quantity, 0)
                }, 0)}
              </div>
              <p className="text-sm text-muted-foreground mt-2">Items sold today</p>
            </CardContent>
          </Card>
        </div>

        <Alert className="border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
          <Sparkles className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-800 dark:text-amber-400">Staff Dashboard</AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            You have access to inventory and sales features. Use the navigation menu to manage your daily tasks.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg">
          <BarChart3 className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Dashboard
          </h2>
          <p className="text-muted-foreground">Welcome back! Here's your business overview.</p>
        </div>
      </div>

      {/* Today's Sales and Revenue */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="card-hover border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today's Revenue</CardTitle>
            <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg">
              <DollarSign className="h-4 w-4 text-white" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-700 dark:text-green-400">₦{todayRevenue.toFixed(2)}</div>
            <p className="text-sm text-muted-foreground mt-2">From {todayTransactions} transactions today</p>
          </CardContent>
        </Card>

        <Card className="card-hover border-0 shadow-lg bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sales Growth</CardTitle>
            <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 shadow-lg">
              <TrendingUp className="h-4 w-4 text-white" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-700 dark:text-purple-400">
              {sales.length > 0 ? `${((todaySales.length / sales.length) * 100).toFixed(1)}%` : "0%"}
            </div>
            <p className="text-sm text-muted-foreground mt-2">Of total sales made today</p>
          </CardContent>
        </Card>
      </div>

      <StatsCards products={products} sales={sales} />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 bg-muted/50 p-1 rounded-xl">
          <TabsTrigger
            value="overview"
            className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="alerts" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Alerts
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm"
          >
            <TrendingUp className="w-4 h-4 mr-2" />
            Analytics
          </TabsTrigger>
          <TabsTrigger
            value="audit"
            className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm"
            data-value="audit"
          >
            <Calendar className="w-4 h-4 mr-2" />
            Audit Trail
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 card-hover border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  Sales Overview
                </CardTitle>
                <CardDescription>Monthly revenue performance</CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                <SalesChart sales={sales} type="bar" />
              </CardContent>
            </Card>

            <Card className="col-span-3 card-hover border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  Top Selling Products
                </CardTitle>
                <CardDescription>Best performing products</CardDescription>
              </CardHeader>
              <CardContent>
                <TopSellingProducts sales={sales} products={products} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="card-hover border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  Low Stock Alerts
                </CardTitle>
                <CardDescription>Products that need to be restocked soon</CardDescription>
              </CardHeader>
              <CardContent>
                <LowStockTable products={lowStockItems} />
              </CardContent>
            </Card>

            <Card className="card-hover border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-red-600" />
                  Expiry Alerts
                </CardTitle>
                <CardDescription>Products expiring within 30 days</CardDescription>
              </CardHeader>
              <CardContent>
                <ExpiryAlertsTable products={expiringItems} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <AnalyticsChart sales={sales} products={products} />
        </TabsContent>

        <TabsContent value="audit" className="space-y-6">
          <AuditTrail />
        </TabsContent>
      </Tabs>
    </div>
  )
}
