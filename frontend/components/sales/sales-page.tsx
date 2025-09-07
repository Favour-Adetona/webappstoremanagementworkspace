"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NewSaleForm } from "@/components/sales/new-sale-form"
import { SalesHistory } from "@/components/sales/sales-history"
import { apiClient } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"

export function SalesPage() {
  const [products, setProducts] = useState<any[]>([])
  const [sales, setSales] = useState<any[]>([])
  const [showNewSaleForm, setShowNewSaleForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  const loadData = async () => {
    try {
      setLoading(true)

      const [productsResponse, salesResponse] = await Promise.all([
        apiClient.products.getAll(),
        apiClient.sales.getAll(),
      ])

      if (productsResponse.success) {
        setProducts(productsResponse.data || [])
      }

      if (salesResponse.success) {
        setSales(salesResponse.data || [])
      }

      if (!productsResponse.success || !salesResponse.success) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load some data",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load data",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSaleComplete = () => {
    loadData()
    setShowNewSaleForm(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
        <h2 className="text-3xl font-bold tracking-tight">Sales Management</h2>
        <Button onClick={() => setShowNewSaleForm(true)}>New Sale</Button>
      </div>

      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">Sales History</TabsTrigger>
          <TabsTrigger value="receipts">Receipts</TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-4">
          <SalesHistory sales={sales} products={products} />
        </TabsContent>

        <TabsContent value="receipts" className="space-y-4">
          <div className="rounded-md border p-4">
            <p className="text-muted-foreground">Select a sale from the Sales History tab to view its receipt.</p>
          </div>
        </TabsContent>
      </Tabs>

      {showNewSaleForm && (
        <NewSaleForm products={products} onComplete={handleSaleComplete} onCancel={() => setShowNewSaleForm(false)} />
      )}
    </div>
  )
}
