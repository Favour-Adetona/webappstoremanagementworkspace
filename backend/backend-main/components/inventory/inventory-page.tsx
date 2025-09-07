"use client"

import { useState, useEffect } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ProductsTable } from "@/components/inventory/products-table"
import { ProductForm } from "@/components/inventory/product-form"
import { StockAdjustmentForm } from "@/components/inventory/stock-adjustment-form"
import { getFromLocalStorage, saveToLocalStorage } from "@/lib/local-storage"
import { logInventoryAdd, logInventoryEdit, logStockAdjustment } from "@/lib/audit-logger"

export function InventoryPage() {
  const [products, setProducts] = useState<any[]>([])
  const [filteredProducts, setFilteredProducts] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [showProductForm, setShowProductForm] = useState(false)
  const [showAdjustmentForm, setShowAdjustmentForm] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<any>(null)

  // Load products from localStorage
  useEffect(() => {
    const productsData = getFromLocalStorage("products") || []
    setProducts(productsData)
    setFilteredProducts(productsData)
  }, [])

  // Filter products based on search query and category
  useEffect(() => {
    let filtered = [...products]

    if (searchQuery) {
      filtered = filtered.filter((product) => product.name.toLowerCase().includes(searchQuery.toLowerCase()))
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((product) => product.category === categoryFilter)
    }

    setFilteredProducts(filtered)
  }, [products, searchQuery, categoryFilter])

  // Get unique categories for filter
  const categories = ["all", ...new Set(products.map((product) => product.category))]

  // Handle adding a new product
  const handleAddProduct = (newProduct: any) => {
    const updatedProducts = [...products, newProduct]
    setProducts(updatedProducts)
    saveToLocalStorage("products", updatedProducts)
    logInventoryAdd(newProduct)
    setShowProductForm(false)
  }

  // Handle editing a product
  const handleEditProduct = (updatedProduct: any) => {
    const updatedProducts = products.map((product) => (product.id === updatedProduct.id ? updatedProduct : product))
    setProducts(updatedProducts)
    saveToLocalStorage("products", updatedProducts)
    logInventoryEdit(updatedProduct, { action: "product_updated" })
    setSelectedProduct(null)
    setShowProductForm(false)
  }

  // Handle deleting a product
  const handleDeleteProduct = (productId: number) => {
    const updatedProducts = products.filter((product) => product.id !== productId)
    setProducts(updatedProducts)
    saveToLocalStorage("products", updatedProducts)
  }

  // Handle stock adjustment
  const handleStockAdjustment = (adjustment: any) => {
    // Update product stock
    const updatedProducts = products.map((product) => {
      if (product.id === adjustment.productId) {
        return {
          ...product,
          stock: product.stock + adjustment.quantity,
        }
      }
      return product
    })

    setProducts(updatedProducts)
    saveToLocalStorage("products", updatedProducts)

    // Save adjustment to history
    const adjustments = getFromLocalStorage("stockAdjustments") || []
    const newAdjustment = {
      id: Date.now(),
      ...adjustment,
      date: new Date().toISOString(),
    }

    saveToLocalStorage("stockAdjustments", [...adjustments, newAdjustment])

    // Find product name for logging
    const product = products.find((p) => p.id === adjustment.productId)
    logStockAdjustment({
      ...adjustment,
      productName: product?.name || "Unknown Product",
    })

    setShowAdjustmentForm(false)
    setSelectedProduct(null)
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
