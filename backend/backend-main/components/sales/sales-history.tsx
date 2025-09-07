"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Receipt } from "@/components/sales/receipt"

interface SalesHistoryProps {
  sales: any[]
  products: any[]
}

export function SalesHistory({ sales, products }: SalesHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSale, setSelectedSale] = useState<any>(null)

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  // Filter sales based on search query
  const filteredSales = sales.filter((sale) => {
    const searchLower = searchQuery.toLowerCase()

    // Search by receipt number
    if (sale.id.toString().includes(searchLower)) return true

    // Search by cashier name
    if (sale.userName?.toLowerCase().includes(searchLower)) return true

    // Search by product name
    const hasMatchingProduct = sale.items.some((item: any) => item.name.toLowerCase().includes(searchLower))

    return hasMatchingProduct
  })

  if (!sales.length) {
    return <p className="text-center py-4">No sales records found.</p>
  }

  return (
    <>
      <div className="flex items-center mb-4">
        <Input
          placeholder="Search by receipt #, cashier, or product..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-sm"
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Receipt #</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Cashier</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSales.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center">
                  No sales found matching your search
                </TableCell>
              </TableRow>
            ) : (
              filteredSales.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell className="font-medium">{sale.id}</TableCell>
                  <TableCell>{formatDate(sale.date)}</TableCell>
                  <TableCell>{sale.items.length} items</TableCell>
                  <TableCell>₦{sale.total.toFixed(2)}</TableCell>
                  <TableCell>{sale.userName}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelectedSale(sale)}>
                      View Receipt
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {selectedSale && <Receipt sale={selectedSale} onClose={() => setSelectedSale(null)} />}
    </>
  )
}
