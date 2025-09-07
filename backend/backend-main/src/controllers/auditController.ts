import type { Request, Response } from "express"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export const auditController = {
  // Get all audit logs with filtering and pagination
  async getAuditLogs(req: Request, res: Response) {
    try {
      const { page = 1, limit = 50, action, userId, startDate, endDate, search } = req.query

      const skip = (Number(page) - 1) * Number(limit)
      const take = Number(limit)

      // Build where clause
      const where: any = {}

      if (action) {
        where.action = action
      }

      if (userId) {
        where.userId = Number(userId)
      }

      if (startDate || endDate) {
        where.timestamp = {}
        if (startDate) {
          where.timestamp.gte = new Date(startDate as string)
        }
        if (endDate) {
          where.timestamp.lte = new Date(endDate as string)
        }
      }

      if (search) {
        where.OR = [
          { action: { contains: search as string, mode: "insensitive" } },
          { details: { path: ["productName"], string_contains: search as string } },
          { details: { path: ["wholesalerName"], string_contains: search as string } },
        ]
      }

      const [auditLogs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          skip,
          take,
          orderBy: { timestamp: "desc" },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                name: true,
                role: true,
              },
            },
          },
        }),
        prisma.auditLog.count({ where }),
      ])

      res.json({
        success: true,
        data: auditLogs,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      })
    } catch (error) {
      console.error("Error fetching audit logs:", error)
      res.status(500).json({
        success: false,
        message: "Failed to fetch audit logs",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      })
    }
  },

  // Get audit statistics
  async getAuditStats(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query

      // Build date filter
      const dateFilter: any = {}
      if (startDate || endDate) {
        if (startDate) {
          dateFilter.gte = new Date(startDate as string)
        }
        if (endDate) {
          dateFilter.lte = new Date(endDate as string)
        }
      }

      const whereClause = dateFilter.gte || dateFilter.lte ? { timestamp: dateFilter } : {}

      // Get action counts
      const actionStats = await prisma.auditLog.groupBy({
        by: ["action"],
        where: whereClause,
        _count: {
          action: true,
        },
      })

      // Get user activity stats
      const userStats = await prisma.auditLog.groupBy({
        by: ["userId"],
        where: whereClause,
        _count: {
          userId: true,
        },
        orderBy: {
          _count: {
            userId: "desc",
          },
        },
        take: 10,
      })

      // Get user details for stats
      const userStatsWithDetails = await Promise.all(
        userStats.map(async (stat) => {
          const user = await prisma.user.findUnique({
            where: { id: stat.userId },
            select: { id: true, name: true, username: true, role: true },
          })
          return {
            ...stat,
            user,
          }
        }),
      )

      // Total counts
      const totalLogs = await prisma.auditLog.count({ where: whereClause })
      const uniqueUsers = await prisma.auditLog.findMany({
        where: whereClause,
        select: { userId: true },
        distinct: ["userId"],
      })

      res.json({
        success: true,
        data: {
          totalLogs,
          uniqueUsers: uniqueUsers.length,
          actionStats: actionStats.map((stat) => ({
            action: stat.action,
            count: stat._count.action,
          })),
          userStats: userStatsWithDetails.map((stat) => ({
            userId: stat.userId,
            user: stat.user,
            count: stat._count.userId,
          })),
        },
      })
    } catch (error) {
      console.error("Error fetching audit stats:", error)
      res.status(500).json({
        success: false,
        message: "Failed to fetch audit statistics",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      })
    }
  },

  // Export audit logs to CSV
  async exportAuditLogs(req: Request, res: Response) {
    try {
      const { action, userId, startDate, endDate, search } = req.query

      // Build where clause (same as getAuditLogs)
      const where: any = {}

      if (action) {
        where.action = action
      }

      if (userId) {
        where.userId = Number(userId)
      }

      if (startDate || endDate) {
        where.timestamp = {}
        if (startDate) {
          where.timestamp.gte = new Date(startDate as string)
        }
        if (endDate) {
          where.timestamp.lte = new Date(endDate as string)
        }
      }

      if (search) {
        where.OR = [
          { action: { contains: search as string, mode: "insensitive" } },
          { details: { path: ["productName"], string_contains: search as string } },
          { details: { path: ["wholesalerName"], string_contains: search as string } },
        ]
      }

      const auditLogs = await prisma.auditLog.findMany({
        where,
        orderBy: { timestamp: "desc" },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              role: true,
            },
          },
        },
      })

      // Convert to CSV format
      const csvHeader = "Timestamp,User ID,User Name,Role,Action,Details,IP Address\n"
      const csvRows = auditLogs
        .map((log) => {
          const details =
            typeof log.details === "object"
              ? JSON.stringify(log.details).replace(/"/g, '""')
              : String(log.details || "").replace(/"/g, '""')

          return [
            log.timestamp.toISOString(),
            log.userId,
            `"${log.user?.name || "Unknown"}"`,
            log.user?.role || "Unknown",
            log.action,
            `"${details}"`,
            log.ipAddress || "unknown",
          ].join(",")
        })
        .join("\n")

      const csvContent = csvHeader + csvRows

      // Set headers for file download
      const filename = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`
      res.setHeader("Content-Type", "text/csv")
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)

      res.send(csvContent)
    } catch (error) {
      console.error("Error exporting audit logs:", error)
      res.status(500).json({
        success: false,
        message: "Failed to export audit logs",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      })
    }
  },

  // Delete old audit logs (cleanup)
  async cleanupAuditLogs(req: Request, res: Response) {
    try {
      const { daysToKeep = 90 } = req.body

      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - Number(daysToKeep))

      const deletedLogs = await prisma.auditLog.deleteMany({
        where: {
          timestamp: {
            lt: cutoffDate,
          },
        },
      })

      res.json({
        success: true,
        message: `Cleaned up audit logs older than ${daysToKeep} days`,
        data: {
          deletedCount: deletedLogs.count,
          cutoffDate: cutoffDate.toISOString(),
        },
      })
    } catch (error) {
      console.error("Error cleaning up audit logs:", error)
      res.status(500).json({
        success: false,
        message: "Failed to cleanup audit logs",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      })
    }
  },
}
