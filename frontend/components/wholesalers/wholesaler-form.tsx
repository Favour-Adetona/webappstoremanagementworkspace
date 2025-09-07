"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { getFromLocalStorage } from "@/lib/local-storage"

interface WholesalerFormProps {
  wholesaler?: any
  onSave: (wholesaler: any) => void
  onCancel: () => void
}

export function WholesalerForm({ wholesaler, onSave, onCancel }: WholesalerFormProps) {
  const isEditing = !!wholesaler

  const [formData, setFormData] = useState({
    id: wholesaler?.id || Date.now(),
    name: wholesaler?.name || "",
    contact: wholesaler?.contact || "",
    phone: wholesaler?.phone || "",
    products: wholesaler?.products || [],
    expectedDelivery: wholesaler?.expectedDelivery
      ? new Date(wholesaler.expectedDelivery).toISOString().split("T")[0]
      : "",
    capitalSpent: wholesaler?.capitalSpent || 0,
  })

  const [productInput, setProductInput] = useState("")
  const [availableProducts, setAvailableProducts] = useState<string[]>([])

  // Load product names for suggestions
  useState(() => {
    const products = getFromLocalStorage("products") || []
    const productNames = products.map((product: any) => product.name)
    setAvailableProducts(productNames)
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleAddProduct = () => {
    if (!productInput.trim()) return

    // Add product if not already in the list
    if (!formData.products.includes(productInput)) {
      setFormData((prev) => ({
        ...prev,
        products: [...prev.products, productInput],
      }))
    }

    setProductInput("")
  }

  const handleRemoveProduct = (index: number) => {
    const updatedProducts = [...formData.products]
    updatedProducts.splice(index, 1)
    setFormData((prev) => ({ ...prev, products: updatedProducts }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Format data for saving
    const wholesalerData = {
      ...formData,
      capitalSpent: Number.parseFloat(formData.capitalSpent as string),
      expectedDelivery: formData.expectedDelivery
        ? new Date(formData.expectedDelivery).toISOString()
        : new Date().toISOString(),
    }

    onSave(wholesalerData)
  }

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Wholesaler" : "Add New Wholesaler"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Wholesaler Name</Label>
              <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact">Contact Email</Label>
              <Input
                id="contact"
                name="contact"
                type="email"
                value={formData.contact}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" name="phone" value={formData.phone} onChange={handleChange} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expectedDelivery">Expected Delivery Date</Label>
              <Input
                id="expectedDelivery"
                name="expectedDelivery"
                type="date"
                value={formData.expectedDelivery}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="capitalSpent">Capital Spent (₦)</Label>
              <Input
                id="capitalSpent"
                name="capitalSpent"
                type="number"
                step="0.01"
                min="0"
                value={formData.capitalSpent}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="products">Products</Label>
            <div className="flex gap-2">
              <Input
                id="productInput"
                value={productInput}
                onChange={(e) => setProductInput(e.target.value)}
                placeholder="Enter product name"
                list="product-suggestions"
              />
              <datalist id="product-suggestions">
                {availableProducts.map((product, index) => (
                  <option key={index} value={product} />
                ))}
              </datalist>
              <Button type="button" onClick={handleAddProduct}>
                Add
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 mt-2">
              {formData.products.map((product, index) => (
                <div key={index} className="flex items-center gap-1 bg-muted px-2 py-1 rounded-md">
                  <span>{product}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0"
                    onClick={() => handleRemoveProduct(index)}
                  >
                    &times;
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">{isEditing ? "Update Wholesaler" : "Add Wholesaler"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
