"use client"

import { Edit, Trash2 } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface WholesalersTableProps {
  wholesalers: any[]
  onEdit: (wholesaler: any) => void
  onDelete: (wholesalerId: number) => void
}

export function WholesalersTable({ wholesalers, onEdit, onDelete }: WholesalersTableProps) {
  if (!wholesalers.length) {
    return <p className="text-center py-4">No wholesalers found.</p>
  }

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString()
  }

  // Check if delivery date is in the past
  const isDeliveryOverdue = (dateString: string) => {
    const deliveryDate = new Date(dateString)
    const today = new Date()
    return deliveryDate < today
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Products</TableHead>
            <TableHead>Expected Delivery</TableHead>
            <TableHead>Capital Spent</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {wholesalers.map((wholesaler) => (
            <TableRow key={wholesaler.id}>
              <TableCell className="font-medium">{wholesaler.name}</TableCell>
              <TableCell>
                <div>{wholesaler.contact}</div>
                <div className="text-sm text-muted-foreground">{wholesaler.phone}</div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {wholesaler.products.map((product: string, index: number) => (
                    <Badge key={index} variant="outline">
                      {product}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                {formatDate(wholesaler.expectedDelivery)}
                {isDeliveryOverdue(wholesaler.expectedDelivery) && (
                  <Badge variant="destructive" className="ml-2">
                    Overdue
                  </Badge>
                )}
              </TableCell>
              <TableCell>₦{wholesaler.capitalSpent.toFixed(2)}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="icon" onClick={() => onEdit(wholesaler)}>
                    <Edit className="h-4 w-4" />
                    <span className="sr-only">Edit</span>
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => onDelete(wholesaler.id)}>
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete</span>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
