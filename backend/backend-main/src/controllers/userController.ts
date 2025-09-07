import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { createAuditLog } from "../utils/auditLogger";

const prisma = new PrismaClient();

// Define interface for UserController
interface UserController {
  getUsers(req: Request, res: Response): Promise<void>;
  getUser(req: Request, res: Response): Promise<void>;
  updateUser(req: Request, res: Response): Promise<void>;
  deactivateUser(req: Request, res: Response): Promise<void>;
  reactivateUser(req: Request, res: Response): Promise<void>;
  getUserActivity(req: Request, res: Response): Promise<void>;
}

export const userController: UserController = {
  // Get all users (admin only)
  async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const { page = 1, limit = 20, role, search, sortBy = "name", sortOrder = "asc" } = req.query;

      const skip = (Number(page) - 1) * Number(limit);
      const take = Number(limit);

      // Build where clause
      const where: any = {
        isActive: true,
      };

      if (role) {
        where.role = role.toString().toUpperCase();
      }

      if (search) {
        where.OR = [
          { name: { contains: search as string, mode: "insensitive" } },
          { username: { contains: search as string, mode: "insensitive" } },
          { email: { contains: search as string, mode: "insensitive" } },
        ];
      }

      // Build orderBy clause
      const orderBy: any = {};
      orderBy[sortBy as string] = sortOrder;

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take,
          orderBy,
          select: {
            id: true,
            username: true,
            email: true,
            name: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.user.count({ where }),
      ]);

      res.json({
        success: true,
        data: users,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch users",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get single user by ID
  async getUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const user = await prisma.user.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch user",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Update user (admin only)
  async updateUser(req: Request, res: Response): Promise<void> {
    try {
      const currentUserId = (req as any).user.userId;
      const { id } = req.params;
      const { password, ...updateData } = req.body;

      // Check if user exists
      const existingUser = await prisma.user.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!existingUser) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      // Prepare update data
      const dataToUpdate: any = { ...updateData };

      // Hash password if provided
      if (password) {
        dataToUpdate.password = await bcrypt.hash(password, 12);
      }

      // Convert role to uppercase if provided
      if (updateData.role) {
        dataToUpdate.role = updateData.role.toUpperCase();
      }

      const user = await prisma.user.update({
        where: { id: Number(id) },
        data: dataToUpdate,
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // Create audit log
      await createAuditLog({
        userId: currentUserId,
        action: "USER_UPDATED",
        details: {
          targetUserId: user.id,
          targetUsername: user.username,
          changes: updateData,
          passwordChanged: !!password,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "User updated successfully",
        data: user,
      });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update user",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Deactivate user (admin only)
  async deactivateUser(req: Request, res: Response): Promise<void> {
    try {
      const currentUserId = (req as any).user.userId;
      const { id } = req.params;

      // Prevent self-deactivation
      if (Number(id) === currentUserId) {
        res.status(400).json({
          success: false,
          message: "You cannot deactivate your own account",
        });
        return;
      }

      const user = await prisma.user.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      await prisma.user.update({
        where: { id: Number(id) },
        data: { isActive: false },
      });

      // Create audit log
      await createAuditLog({
        userId: currentUserId,
        action: "USER_DEACTIVATED",
        details: {
          targetUserId: user.id,
          targetUsername: user.username,
          targetName: user.name,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "User deactivated successfully",
      });
    } catch (error) {
      console.error("Error deactivating user:", error);
      res.status(500).json({
        success: false,
        message: "Failed to deactivate user",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Reactivate user (admin only)
  async reactivateUser(req: Request, res: Response): Promise<void> {
    try {
      const currentUserId = (req as any).user.userId;
      const { id } = req.params;

      const user = await prisma.user.findUnique({
        where: { id: Number(id) },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      if (user.isActive) {
        res.status(400).json({
          success: false,
          message: "User is already active",
        });
        return;
      }

      await prisma.user.update({
        where: { id: Number(id) },
        data: { isActive: true },
      });

      // Create audit log
      await createAuditLog({
        userId: currentUserId,
        action: "USER_REACTIVATED",
        details: {
          targetUserId: user.id,
          targetUsername: user.username,
          targetName: user.name,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "User reactivated successfully",
      });
    } catch (error) {
      console.error("Error reactivating user:", error);
      res.status(500).json({
        success: false,
        message: "Failed to reactivate user",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get user activity summary
  async getUserActivity(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { days = 30 } = req.query;

      const user = await prisma.user.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - Number(days));

      // Get audit logs for the user
      const auditLogs = await prisma.auditLog.findMany({
        where: {
          userId: Number(id),
          timestamp: {
            gte: startDate,
          },
        },
        orderBy: { timestamp: "desc" },
        take: 100,
      });

      // Get sales made by the user
      const sales = await prisma.sale.findMany({
        where: {
          userId: Number(id),
          createdAt: {
            gte: startDate,
          },
        },
        include: {
          items: true,
        },
      });

      // Calculate statistics
      const totalSales = sales.length;
      const totalRevenue = sales.reduce((sum, sale) => sum + sale.total.toNumber(), 0); // Convert Decimal to number
      const totalItemsSold = sales.reduce(
        (sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0,
      );

      // Group activities by action
      const activityByAction = auditLogs.reduce(
        (acc, log) => {
          acc[log.action] = (acc[log.action] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      );

      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            username: user.username,
            role: user.role,
          },
          period: {
            days: Number(days),
            startDate: startDate.toISOString(),
            endDate: new Date().toISOString(),
          },
          statistics: {
            totalSales,
            totalRevenue,
            totalItemsSold,
            totalActivities: auditLogs.length,
          },
          activityByAction,
          recentActivities: auditLogs.slice(0, 20),
          recentSales: sales.slice(0, 10),
        },
      });
    } catch (error) {
      console.error("Error fetching user activity:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch user activity",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },
};
