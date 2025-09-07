"use client"

import { useEffect, useRef } from "react"

interface QRCodeGeneratorProps {
  value: string
  size?: number
  className?: string
}

export function QRCodeGenerator({ value, size = 200, className }: QRCodeGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current) return

    // Simple QR code generation using a library-like approach
    // In a real app, you'd use a library like 'qrcode' or 'qr-code-generator'
    generateQRCode(canvasRef.current, value, size)
  }, [value, size])

  return <canvas ref={canvasRef} width={size} height={size} className={className} />
}

// Simplified QR code generation (in a real app, use a proper QR library)
function generateQRCode(canvas: HTMLCanvasElement, text: string, size: number) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  // Clear canvas
  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, size, size)

  // Create a simple pattern that represents a QR code
  const moduleSize = size / 25 // 25x25 grid
  ctx.fillStyle = "black"

  // Generate a pseudo-random pattern based on the text
  const hash = simpleHash(text)

  for (let row = 0; row < 25; row++) {
    for (let col = 0; col < 25; col++) {
      // Create finder patterns (corners)
      if (isFinderPattern(row, col)) {
        ctx.fillRect(col * moduleSize, row * moduleSize, moduleSize, moduleSize)
        continue
      }

      // Generate data pattern based on hash
      const index = row * 25 + col
      if ((hash + index) % 3 === 0) {
        ctx.fillRect(col * moduleSize, row * moduleSize, moduleSize, moduleSize)
      }
    }
  }
}

function simpleHash(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32-bit integer
  }
  return Math.abs(hash)
}

function isFinderPattern(row: number, col: number): boolean {
  // Top-left finder pattern
  if (row < 7 && col < 7) {
    return row === 0 || row === 6 || col === 0 || col === 6 || (row >= 2 && row <= 4 && col >= 2 && col <= 4)
  }

  // Top-right finder pattern
  if (row < 7 && col >= 18) {
    const adjustedCol = col - 18
    return (
      row === 0 ||
      row === 6 ||
      adjustedCol === 0 ||
      adjustedCol === 6 ||
      (row >= 2 && row <= 4 && adjustedCol >= 2 && adjustedCol <= 4)
    )
  }

  // Bottom-left finder pattern
  if (row >= 18 && col < 7) {
    const adjustedRow = row - 18
    return (
      adjustedRow === 0 ||
      adjustedRow === 6 ||
      col === 0 ||
      col === 6 ||
      (adjustedRow >= 2 && adjustedRow <= 4 && col >= 2 && col <= 4)
    )
  }

  return false
}
