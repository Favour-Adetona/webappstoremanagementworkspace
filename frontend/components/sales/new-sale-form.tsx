"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Trash2, Search, Scan } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { apiClient, getCurrentUser } from "@/lib/api-client"
import { Receipt } from "@/components/sales/receipt"
import { QRScanner } from "@/components/sales/qr-scanner"

interface NewSaleFormProps {
  products: any[]
  onComplete: () => void
  onCancel: () => void
}

export function NewSaleForm({ products, onComplete, onCancel }: NewSaleFormProps) {
  const [saleItems, setSaleItems] = useState<any[]>([])
  const [quantity, setQuantity] = useState(1)
  const [discount, setDiscount] = useState(0)
  const [showReceipt, setShowReceipt] = useState(false)
  const [showQRScanner, setShowQRScanner] = useState(false)
  const [newSale, setNewSale] = useState<any>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const { toast } = useToast()

  // Add search functionality
  const [searchQuery, setSearchQuery] = useState("")
  const [filteredProducts, setFilteredProducts] = useState<any[]>([])
  const [selectedProductId, setSelectedProductId] = useState("")

  // Filter products based on search and availability
  useEffect(() => {
    const availableProducts = products.filter((product) => product.stock > 0)

    if (searchQuery.trim() === "") {
      setFilteredProducts(availableProducts)
    } else {
      const query = searchQuery.toLowerCase()
      const filtered = availableProducts.filter(
        (product) => product.name.toLowerCase().includes(query) || product.category.toLowerCase().includes(query),
      )
      setFilteredProducts(filtered)
    }
  }, [searchQuery, products])

  // Calculate totals
  const subtotal = saleItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const discountAmount = (discount / 100) * subtotal
  const total = subtotal - discountAmount

  const handleAddItem = () => {
    if (!selectedProductId || quantity <= 0) return

    const product = products.find((p) => p.id.toString() === selectedProductId)

    if (!product) return

    addProductToSale(product, quantity)
  }

  const addProductToSale = (product: any, qty = 1) => {
    // Check if we have enough stock
    if (product.stock < qty) {
      toast({
        variant: "destructive",
        title: "Insufficient stock",
        description: `Only ${product.stock} units available.`,
      })
      return
    }

    // Check if product is already in the sale
    const existingItemIndex = saleItems.findIndex((item) => item.productId.toString() === product.id.toString())

    if (existingItemIndex >= 0) {
      // Update quantity of existing item
      const updatedItems = [...saleItems]
      const newQuantity = updatedItems[existingItemIndex].quantity + qty

      // Check if we have enough stock for the updated quantity
      if (product.stock < newQuantity) {
        toast({
          variant: "destructive",
          title: "Insufficient stock",
          description: `Only ${product.stock} units available.`,
        })
        return
      }

      updatedItems[existingItemIndex].quantity = newQuantity
      setSaleItems(updatedItems)
    } else {
      // Add new item
      setSaleItems([
        ...saleItems,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: qty,
          packaging: product.packaging,
          category: product.category,
        },
      ])
    }

    // Reset selection
    setSelectedProductId("")
    setQuantity(1)
  }

  const handleQRProductScanned = (product: any) => {
    addProductToSale(product, 1)
    setShowQRScanner(false)
  }

  const handleRemoveItem = (index: number) => {
    const updatedItems = [...saleItems]
    updatedItems.splice(index, 1)
    setSaleItems(updatedItems)
  }

  const handleCompleteSale = async () => {
    if (saleItems.length === 0) {
      toast({
        variant: "destructive",
        title: "No items added",
        description: "Please add at least one item to complete the sale.",
      })
      return
    }

    setIsProcessing(true)

    try {
      const currentUser = getCurrentUser()

      // Prepare sale data for API
      const saleData = {
        items: saleItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        })),
        discount,
        discountAmount,
        total,
      }

      // Create sale via API
      const response = await apiClient.sales.create(saleData)

      if (response.success) {
        // Create sale object for receipt display
        const sale = {
          id: response.data.id,
          items: saleItems,
          subtotal,
          discount,
          discountAmount,
          total,
          date: response.data.createdAt || new Date().toISOString(),
          userId: currentUser?.id,
          userName: currentUser?.name,
        }

        toast({
          title: "Sale completed successfully",
          description: `Total: ₦${total.toFixed(2)}`,
        })

        // Show receipt
        setNewSale(sale)
        setShowReceipt(true)
      } else {
        toast({
          variant: "destructive",
          title: "Sale failed",
          description: response.message || "Failed to complete sale",
        })
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Sale failed",
        description: error.message || "An error occurred while processing the sale",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleFinish = () => {
    setShowReceipt(false)
    onComplete()
  }

  return (
    <>
      <Dialog open={!showReceipt && !showQRScanner} onOpenChange={onCancel}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>New Sale</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label>Product</Label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 mb-2"
                  />
                </div>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                >
                  <option value="">Select a product</option>
                  {filteredProducts.map((product) => (
                    <option key={product.id} value={product.id.toString()}>
                      {product.name} - ₦{product.price.toFixed(2)} ({product.stock} in stock)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number.parseInt(e.target.value) || 1)}
                  />
                  <Button onClick={handleAddItem} disabled={!selectedProductId || quantity <= 0}>
                    Add
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setShowQRScanner(true)} className="flex items-center gap-2">
                <Scan className="h-4 w-4" />
                Scan QR Code
              </Button>
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {saleItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center">
                        No items added yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    saleItems.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>₦{item.price.toFixed(2)}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>₦{(item.price * item.quantity).toFixed(2)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(index)}>
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Remove</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="space-y-2">
              <Label htmlFor="discount">Discount (%)</Label>
              <Input
                id="discount"
                type="number"
                min="0"
                max="100"
                value={discount}
                onChange={(e) => setDiscount(Number.parseFloat(e.target.value) || 0)}
              />
            </div>

            <div className="space-y-1 text-right">
              <div className="text-sm">Subtotal: ₦{subtotal.toFixed(2)}</div>
              <div className="text-sm">Discount: ₦{discountAmount.toFixed(2)}</div>
              <div className="text-lg font-bold">Total: ₦{total.toFixed(2)}</div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button onClick={handleCompleteSale} disabled={saleItems.length === 0 || isProcessing}>
              {isProcessing ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </div>
              ) : (
                "Complete Sale"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {showQRScanner && (
        <QRScanner
          products={products}
          onProductScanned={handleQRProductScanned}
          onClose={() => setShowQRScanner(false)}
        />
      )}

      {showReceipt && newSale && <Receipt sale={newSale} onClose={handleFinish} />}
    </>
  )
}
