"use client"

import { useState, useEffect } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ProductsTable } from "@/components/inventory/products-table"
import { ProductForm } from "@/components/inventory/product-form"
import { StockAdjustmentForm } from "@/components/inventory/stock-adjustment-form"
import { apiClient } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"

export function InventoryPage() {
  const [products, setProducts] = useState<any[]>([])
  const [filteredProducts, setFilteredProducts] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [categories, setCategories] = useState<string[]>([])
  const [showProductForm, setShowProductForm] = useState(false)
  const [showAdjustmentForm, setShowAdjustmentForm] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  const loadProducts = async () => {
    try {
      setLoading(true)
      const response = await apiClient.products.getAll({
        search: searchQuery || undefined,
        category: categoryFilter !== "all" ? categoryFilter : undefined,
      })

      if (response.success) {
        setProducts(response.data || [])
        setFilteredProducts(response.data || [])
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load products",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load products",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadCategories = async () => {
    try {
      const response = await apiClient.products.getCategories()
      if (response.success) {
        setCategories(["all", ...(response.data || [])])
      }
    } catch (error) {
      console.error("Failed to load categories:", error)
    }
  }

  useEffect(() => {
    loadProducts()
    loadCategories()
  }, [])

  useEffect(() => {
    loadProducts()
  }, [searchQuery, categoryFilter])

  const handleAddProduct = async (newProduct: any) => {
    try {
      const response = await apiClient.products.create(newProduct)

      if (response.success) {
        toast({
          title: "Success",
          description: "Product added successfully",
        })
        loadProducts() // Reload products
        setShowProductForm(false)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: response.message || "Failed to add product",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to add product",
      })
    }
  }

  const handleEditProduct = async (updatedProduct: any) => {
    try {
      const response = await apiClient.products.update(updatedProduct.id, updatedProduct)

      if (response.success) {
        toast({
          title: "Success",
          description: "Product updated successfully",
        })
        loadProducts() // Reload products
        setSelectedProduct(null)
        setShowProductForm(false)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: response.message || "Failed to update product",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update product",
      })
    }
  }

  const handleDeleteProduct = async (productId: number) => {
    try {
      const response = await apiClient.products.delete(productId)

      if (response.success) {
        toast({
          title: "Success",
          description: "Product deleted successfully",
        })
        loadProducts() // Reload products
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: response.message || "Failed to delete product",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete product",
      })
    }
  }

  const handleStockAdjustment = async (adjustment: any) => {
    try {
      const response = await apiClient.products.adjustStock(adjustment.productId, {
        quantity: adjustment.quantity,
        reason: adjustment.reason,
        type: adjustment.quantity > 0 ? "IN" : "OUT",
      })

      if (response.success) {
        toast({
          title: "Success",
          description: "Stock adjusted successfully",
        })
        loadProducts() // Reload products
        setShowAdjustmentForm(false)
        setSelectedProduct(null)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: response.message || "Failed to adjust stock",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to adjust stock",
      })
    }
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
        <h2 className="text-3xl font-bold tracking-tight">Inventory Management</h2>
        <div className="flex space-x-2">
          <Button
            onClick={() => {
              setSelectedProduct(null)
              setShowProductForm(true)
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Product
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedProduct(null)
              setShowAdjustmentForm(true)
            }}
          >
            Adjust Stock
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-sm"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category === "all" ? "All Categories" : category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <ProductsTable
        products={filteredProducts}
        onEdit={(product) => {
          setSelectedProduct(product)
          setShowProductForm(true)
        }}
        onDelete={handleDeleteProduct}
        onAdjustStock={(product) => {
          setSelectedProduct(product)
          setShowAdjustmentForm(true)
        }}
      />

      {showProductForm && (
        <ProductForm
          product={selectedProduct}
          onSave={selectedProduct ? handleEditProduct : handleAddProduct}
          onCancel={() => {
            setShowProductForm(false)
            setSelectedProduct(null)
          }}
        />
      )}

      {showAdjustmentForm && (
        <StockAdjustmentForm
          products={products}
          selectedProduct={selectedProduct}
          onSave={handleStockAdjustment}
          onCancel={() => {
            setShowAdjustmentForm(false)
            setSelectedProduct(null)
          }}
        />
      )}
    </div>
  )
}
