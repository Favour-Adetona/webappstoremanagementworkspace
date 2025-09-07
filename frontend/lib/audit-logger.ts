import { getFromLocalStorage, saveToLocalStorage, getCurrentUser } from "@/lib/local-storage"

interface AuditEntry {
  id: string
  timestamp: string
  userId: number
  userName: string
  userRole: string
  action: "login" | "sale" | "inventory_add" | "inventory_edit" | "stock_adjustment"
  details: any
  ipAddress?: string
}

export function logAuditEvent(
  action: AuditEntry["action"],
  details: any,
  customUser?: { id: number; name: string; role: string },
) {
  const user = customUser || getCurrentUser()
  if (!user) return

  const auditEntry: AuditEntry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    userId: user.id,
    userName: user.name || user.username,
    userRole: user.role,
    action,
    details,
    ipAddress: getClientIP(),
  }

  // Get existing audit trail
  const auditTrail = getFromLocalStorage("auditTrail") || []

  // Add new entry
  auditTrail.push(auditEntry)

  // Keep only last 1000 entries to prevent storage bloat
  if (auditTrail.length > 1000) {
    auditTrail.splice(0, auditTrail.length - 1000)
  }

  // Save back to localStorage
  saveToLocalStorage("auditTrail", auditTrail)
}

function getClientIP(): string {
  // In a real application, you would get this from the server
  // For demo purposes, we'll use a placeholder
  return "127.0.0.1"
}

// Specific logging functions for different actions
export function logLogin(user: { id: number; name: string; role: string }) {
  logAuditEvent(
    "login",
    {
      ipAddress: getClientIP(),
      userAgent: navigator.userAgent,
    },
    user,
  )
}

export function logSale(saleData: any) {
  logAuditEvent("sale", {
    saleId: saleData.id,
    total: saleData.total,
    itemCount: saleData.items.length,
    items: saleData.items.map((item: any) => ({
      productId: item.productId,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
    })),
  })
}

export function logInventoryAdd(productData: any) {
  logAuditEvent("inventory_add", {
    productId: productData.id,
    productName: productData.name,
    category: productData.category,
    price: productData.price,
    stock: productData.stock,
  })
}

export function logInventoryEdit(productData: any, changes: any) {
  logAuditEvent("inventory_edit", {
    productId: productData.id,
    productName: productData.name,
    changes,
  })
}

export function logStockAdjustment(adjustmentData: any) {
  logAuditEvent("stock_adjustment", {
    productId: adjustmentData.productId,
    productName: adjustmentData.productName,
    quantity: adjustmentData.quantity,
    reason: adjustmentData.reason,
  })
}
