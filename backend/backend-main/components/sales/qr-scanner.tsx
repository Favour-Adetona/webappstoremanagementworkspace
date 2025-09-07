"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Camera, X, Scan } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

interface QRScannerProps {
  products: any[]
  onProductScanned: (product: any) => void
  onClose: () => void
}

export function QRScanner({ products, onProductScanned, onClose }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [scannedProduct, setScannedProduct] = useState<any>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { toast } = useToast()

  // Simulate QR code scanning (in a real app, you'd use a QR code library like jsQR)
  const simulateQRScan = () => {
    // For demo purposes, randomly select a product
    const randomProduct = products[Math.floor(Math.random() * products.length)]
    if (randomProduct && randomProduct.stock > 0) {
      setScannedProduct(randomProduct)
      setIsScanning(false)
      stopCamera()
      toast({
        title: "Product scanned successfully",
        description: `Found: ${randomProduct.name}`,
      })
    } else {
      toast({
        variant: "destructive",
        title: "Product not found",
        description: "The scanned QR code doesn't match any available product.",
      })
    }
  }

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }, // Use back camera if available
      })
      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
      setIsScanning(true)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Camera access denied",
        description: "Please allow camera access to scan QR codes.",
      })
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
    }
    setIsScanning(false)
  }

  const handleAddProduct = () => {
    if (scannedProduct) {
      onProductScanned(scannedProduct)
      onClose()
    }
  }

  const handleClose = () => {
    stopCamera()
    onClose()
  }

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  return (
    <Dialog open={true} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scan className="h-5 w-5" />
            QR Code Scanner
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!isScanning && !scannedProduct && (
            <div className="text-center space-y-4">
              <div className="mx-auto w-24 h-24 bg-muted rounded-lg flex items-center justify-center">
                <Camera className="h-12 w-12 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">Scan a product QR code to quickly add it to your sale</p>
              <Button onClick={startCamera} className="w-full">
                <Camera className="mr-2 h-4 w-4" />
                Start Camera
              </Button>
            </div>
          )}

          {isScanning && (
            <div className="space-y-4">
              <div className="relative">
                <video ref={videoRef} autoPlay playsInline className="w-full h-64 bg-black rounded-lg object-cover" />
                <div className="absolute inset-0 border-2 border-primary rounded-lg pointer-events-none">
                  <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-primary"></div>
                  <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-primary"></div>
                  <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-primary"></div>
                  <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-primary"></div>
                </div>
              </div>
              <canvas ref={canvasRef} className="hidden" />
              <div className="flex gap-2">
                <Button onClick={simulateQRScan} className="flex-1">
                  Simulate Scan (Demo)
                </Button>
                <Button variant="outline" onClick={stopCamera}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Point your camera at a QR code. For demo purposes, click "Simulate Scan" to test the feature.
              </p>
            </div>
          )}

          {scannedProduct && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Product Found</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
                    <img
                      src={scannedProduct.image || "/placeholder.svg?height=64&width=64"}
                      alt={scannedProduct.name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">{scannedProduct.name}</h3>
                    <p className="text-sm text-muted-foreground">{scannedProduct.category}</p>
                    <p className="text-sm text-muted-foreground">{scannedProduct.packaging}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Price:</span>
                    <p className="font-medium">₦{scannedProduct.price.toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Stock:</span>
                    <p className="font-medium">{scannedProduct.stock} units</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Expiry:</span>
                    <p className="font-medium">{new Date(scannedProduct.expiryDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Category:</span>
                    <p className="font-medium">{scannedProduct.category}</p>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button onClick={handleAddProduct} className="flex-1">
                    Add to Sale
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setScannedProduct(null)
                      startCamera()
                    }}
                  >
                    Scan Another
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
