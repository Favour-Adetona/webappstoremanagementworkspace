"use client"

import Image from "next/image"
import { Edit, Trash2, BarChart2 } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { isAdmin } from "@/lib/local-storage"
import { StockLevelBar } from "@/components/inventory/stock-level-bar"

interface ProductsTableProps {
  products: any[]
  onEdit: (product: any) => void
  onDelete: (productId: number) => void
  onAdjustStock: (product: any) => void
}

export function ProductsTable({ products, onEdit, onDelete, onAdjustStock }: ProductsTableProps) {
  const admin = isAdmin()

  if (!products.length) {
    return <p className="text-center py-4">No products found.</p>
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[80px]">Image</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Packaging</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Stock</TableHead>
            <TableHead>Stock Level</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.id}>
              <TableCell>
                <div className="w-10 h-10 relative">
                  <Image
                    src={product.image || "/placeholder.svg?height=40&width=40"}
                    alt={product.name}
                    fill
                    className="rounded-md object-cover"
                  />
                </div>
              </TableCell>
              <TableCell className="font-medium">{product.name}</TableCell>
              <TableCell>{product.category}</TableCell>
              <TableCell>{product.packaging}</TableCell>
              <TableCell>₦{product.price.toFixed(2)}</TableCell>
              <TableCell>{product.stock}</TableCell>
              <TableCell>
                <StockLevelBar
                  currentStock={product.stock}
                  lowStockThreshold={product.lowStockThreshold}
                  className="min-w-[120px]"
                />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="icon" onClick={() => onAdjustStock(product)}>
                    <BarChart2 className="h-4 w-4" />
                    <span className="sr-only">Adjust Stock</span>
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => onEdit(product)}>
                    <Edit className="h-4 w-4" />
                    <span className="sr-only">Edit</span>
                  </Button>
                  {admin && (
                    <Button variant="ghost" size="icon" onClick={() => onDelete(product.id)}>
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Delete</span>
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
