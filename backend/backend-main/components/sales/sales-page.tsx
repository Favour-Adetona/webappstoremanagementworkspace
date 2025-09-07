"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NewSaleForm } from "@/components/sales/new-sale-form"
import { SalesHistory } from "@/components/sales/sales-history"
import { getFromLocalStorage } from "@/lib/local-storage"

export function SalesPage() {
  const [products, setProducts] = useState<any[]>([])
  const [sales, setSales] = useState<any[]>([])
  const [showNewSaleForm, setShowNewSaleForm] = useState(false)

  useEffect(() => {
    // Load data from localStorage
    const productsData = getFromLocalStorage("products") || []
    const salesData = getFromLocalStorage("sales") || []

    setProducts(productsData)
    setSales(salesData)
  }, [])

  const handleSaleComplete = () => {
    // Refresh sales data
    const updatedSales = getFromLocalStorage("sales") || []
    setSales(updatedSales)

    // Refresh products data (stock levels may have changed)
    const updatedProducts = getFromLocalStorage("products") || []
    setProducts(updatedProducts)

    setShowNewSaleForm(false)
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
