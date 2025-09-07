import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

interface AuditLogData {
  userId: number
  action: string
  details?: any
  ipAddress?: string
  userAgent?: string
}

export const createAuditLog = async (data: AuditLogData) => {
  try {
    await prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        details: data.details || {},
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        timestamp: new Date(),
      },
    })
  } catch (error) {
    console.error("Failed to create audit log:", error)
    // Don't throw error to avoid breaking the main operation
  }
}
