"use client"

import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { QRCodeGenerator } from "@/components/sales/qr-code-generator"
import { Share2, Download } from "lucide-react"

interface ReceiptProps {
  sale: any
  onClose: () => void
}

export function Receipt({ sale, onClose }: ReceiptProps) {
  const receiptRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  // Generate the public receipt URL
  const receiptUrl = `${window.location.origin}/receipt/${sale.id}`

  const handlePrint = () => {
    if (receiptRef.current) {
      const printContents = receiptRef.current.innerHTML
      const originalContents = document.body.innerHTML

      document.body.innerHTML = `
        <div style="padding: 20px; font-family: Arial, sans-serif;">
          ${printContents}
        </div>
      `

      window.print()
      document.body.innerHTML = originalContents

      // Show toast after printing
      setTimeout(() => {
        toast({
          title: "Receipt printed",
          description: "The receipt has been sent to your printer.",
        })
      }, 500)
    }
  }

  const handleShareReceipt = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Receipt #${sale.id} - RETAIL OPERATIONS`,
          text: `View your purchase receipt from RETAIL OPERATIONS`,
          url: receiptUrl,
        })
      } catch (error) {
        // Fallback to copying URL
        copyReceiptUrl()
      }
    } else {
      copyReceiptUrl()
    }
  }

  const copyReceiptUrl = () => {
    navigator.clipboard.writeText(receiptUrl).then(() => {
      toast({
        title: "Receipt URL copied",
        description: "The receipt link has been copied to your clipboard.",
      })
    })
  }

  const downloadQRCode = () => {
    const canvas = document.querySelector("canvas")
    if (canvas) {
      const link = document.createElement("a")
      link.download = `receipt-qr-${sale.id}.png`
      link.href = canvas.toDataURL()
      link.click()

      toast({
        title: "QR Code downloaded",
        description: "The QR code has been saved to your device.",
      })
    }
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Receipt & QR Code</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
          {/* Receipt */}
          <div ref={receiptRef} className="space-y-4">
            <div className="text-center">
              <h3 className="text-lg font-bold">RETAIL OPERATIONS</h3>
              <p className="text-sm text-muted-foreground">Digital Receipt</p>
            </div>

            <div className="text-sm">
              <div className="flex justify-between">
                <span>Receipt #:</span>
                <span>{sale.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{formatDate(sale.date)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cashier:</span>
                <span>{sale.userName}</span>
              </div>
            </div>

            <Separator />

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sale.items.map((item: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell>
                        <div>{item.name}</div>
                        <div className="text-xs text-muted-foreground">{item.packaging}</div>
                      </TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>₦{item.price.toFixed(2)}</TableCell>
                      <TableCell>₦{(item.price * item.quantity).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="space-y-1 text-right">
              <div className="text-sm">Subtotal: ₦{sale.subtotal.toFixed(2)}</div>
              {sale.discount > 0 && (
                <div className="text-sm">
                  Discount ({sale.discount}%): ₦{sale.discountAmount.toFixed(2)}
                </div>
              )}
              <div className="text-lg font-bold">Total: ₦{sale.total.toFixed(2)}</div>
            </div>

            <Separator />

            <div className="text-center text-sm text-muted-foreground">
              <p>Thank you for your purchase!</p>
            </div>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center space-y-4">
            <Card className="w-full">
              <CardHeader className="text-center">
                <CardTitle className="text-lg">Digital Receipt</CardTitle>
                <p className="text-sm text-muted-foreground">Scan to view receipt online</p>
              </CardHeader>
              <CardContent className="flex flex-col items-center space-y-4">
                <div className="p-4 bg-white rounded-lg border">
                  <QRCodeGenerator value={receiptUrl} size={180} />
                </div>

                <div className="text-center space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Scan this QR code with any device to view your receipt online
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleShareReceipt}>
                      <Share2 className="h-3 w-3 mr-1" />
                      Share
                    </Button>
                    <Button variant="outline" size="sm" onClick={downloadQRCode}>
                      <Download className="h-3 w-3 mr-1" />
                      Save QR
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={handlePrint}>Print Receipt</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
