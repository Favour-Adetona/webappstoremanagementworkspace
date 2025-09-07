import type { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { createAuditLog } from "../utils/auditLogger";

const prisma = new PrismaClient();

// Define interface for SaleItem input
interface SaleItemInput {
  productId: number;
  quantity: number;
  price: number; // Use number to match existing logic
  subtotal: number; // Use number to match existing logic
}

// Define interface for saleController
interface SaleController {
  getSales(req: Request, res: Response): Promise<void>;
  getSale(req: Request, res: Response): Promise<void>;
  createSale(req: Request, res: Response): Promise<void>;
  getSalesStats(req: Request, res: Response): Promise<void>;
  getTodaysSales(req: Request, res: Response): Promise<void>;
}

export const saleController: SaleController = {
  // Get all sales with filtering and pagination
  async getSales(req: Request, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        limit = 20,
        startDate,
        endDate,
        userId,
        minAmount,
        maxAmount,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = req.query;

      const skip = (Number(page) - 1) * Number(limit);
      const take = Number(limit);

      // Build where clause
      const where: any = {};

      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) {
          where.createdAt.gte = new Date(startDate as string);
        }
        if (endDate) {
          where.createdAt.lte = new Date(endDate as string);
        }
      }

      if (userId) {
        where.userId = Number(userId);
      }

      if (minAmount || maxAmount) {
        where.total = {};
        if (minAmount) {
          where.total.gte = Number.parseFloat(minAmount as string);
        }
        if (maxAmount) {
          where.total.lte = Number.parseFloat(maxAmount as string);
        }
      }

      // Build orderBy clause
      const orderBy: any = {};
      orderBy[sortBy as string] = sortOrder;

      const [sales, total] = await Promise.all([
        prisma.sale.findMany({
          where,
          skip,
          take,
          orderBy,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
              },
            },
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    category: true,
                    packaging: true,
                  },
                },
              },
            },
          },
        }),
        prisma.sale.count({ where }),
      ]);

      res.json({
        success: true,
        data: sales,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error) {
      console.error("Error fetching sales:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch sales",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get single sale by ID
  async getSale(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const sale = await prisma.sale.findUnique({
        where: { id: Number(id) },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                  packaging: true,
                  barcode: true,
                },
              },
            },
          },
        },
      });

      if (!sale) {
        res.status(404).json({
          success: false,
          message: "Sale not found",
        });
        return;
      }

      res.json({
        success: true,
        data: sale,
      });
    } catch (error) {
      console.error("Error fetching sale:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch sale",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Create new sale
  async createSale(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { items, discount = 0, paymentMethod = "cash", notes } = req.body;

      // Validate items
      if (!items || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({
          success: false,
          message: "Sale must contain at least one item",
        });
        return;
      }

      // Check product availability and calculate totals
      let subtotal = 0;
      const saleItems: SaleItemInput[] = [];

      for (const item of items) {
        const product = await prisma.product.findFirst({
          where: {
            id: item.productId,
            isActive: true,
          },
        });

        if (!product) {
          res.status(400).json({
            success: false,
            message: `Product with ID ${item.productId} not found`,
          });
          return;
        }

        if (product.stock < item.quantity) {
          res.status(400).json({
            success: false,
            message: `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`,
          });
          return;
        }

        const itemSubtotal = product.price.toNumber() * item.quantity; // Use toNumber() for consistency
        subtotal += itemSubtotal;

        saleItems.push({
          productId: product.id,
          quantity: item.quantity,
          price: product.price.toNumber(), // Convert Decimal to number
          subtotal: itemSubtotal,
        });
      }

      // Calculate discount and total
      const discountAmount = (discount / 100) * subtotal;
      const total = subtotal - discountAmount;

      // Create sale with transaction
      const sale = await prisma.$transaction(async (tx) => {
        // Create the sale
        const newSale = await tx.sale.create({
          data: {
            userId,
            subtotal,
            discount,
            discountAmount,
            total,
            paymentMethod,
            notes,
            items: {
              create: saleItems,
            },
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
              },
            },
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    category: true,
                    packaging: true,
                  },
                },
              },
            },
          },
        });

        // Update product stock levels
        for (const item of items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });
        }

        return newSale;
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "SALE_CREATED",
        details: {
          saleId: sale.id,
          total: sale.total,
          itemCount: sale.items.length,
          items: sale.items.map((item) => ({
            productId: item.productId,
            productName: item.product.name,
            quantity: item.quantity,
            price: item.price.toNumber(), // Convert Decimal for audit log
          })),
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.status(201).json({
        success: true,
        message: "Sale created successfully",
        data: sale,
      });
    } catch (error) {
      console.error("Error creating sale:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create sale",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get sales statistics
  async getSalesStats(req: Request, res: Response): Promise<void> {
    try {
      const { startDate, endDate, period = "daily" } = req.query;

      // Build date filter
      const dateFilter: any = {};
      if (startDate || endDate) {
        if (startDate) {
          dateFilter.gte = new Date(startDate as string);
        }
        if (endDate) {
          dateFilter.lte = new Date(endDate as string);
        }
      }

      const whereClause = dateFilter.gte || dateFilter.lte ? { createdAt: dateFilter } : {};

      // Get basic stats
      const [totalSales, totalRevenue, averageOrderValue] = await Promise.all([
        prisma.sale.count({ where: whereClause }),
        prisma.sale.aggregate({
          where: whereClause,
          _sum: { total: true },
        }),
        prisma.sale.aggregate({
          where: whereClause,
          _avg: { total: true },
        }),
      ]);

      // Get top selling products
      const topProducts = await prisma.saleItem.groupBy({
        by: ["productId"],
        where: {
          sale: whereClause,
        },
        _sum: {
          quantity: true,
          subtotal: true,
        },
        orderBy: {
          _sum: {
            quantity: "desc",
          },
        },
        take: 10,
      });

      // Get product details for top products
      const topProductsWithDetails = await Promise.all(
        topProducts.map(async (item) => {
          const product = await prisma.product.findUnique({
            where: { id: item.productId },
            select: { id: true, name: true, category: true },
          });
          return {
            ...item,
            product,
          };
        }),
      );

      res.json({
        success: true,
        data: {
          totalSales,
          totalRevenue: totalRevenue._sum.total?.toNumber() || 0, // Convert Decimal
          averageOrderValue: averageOrderValue._avg.total?.toNumber() || 0, // Convert Decimal
          topProducts: topProductsWithDetails,
        },
      });
    } catch (error) {
      console.error("Error fetching sales stats:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch sales statistics",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get today's sales summary
  async getTodaysSales(req: Request, res: Response): Promise<void> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const [todaysSales, todaysRevenue, todaysTransactions] = await Promise.all([
        prisma.sale.findMany({
          where: {
            createdAt: {
              gte: today,
              lt: tomorrow,
            },
          },
          include: {
            user: {
              select: { name: true, username: true },
            },
            items: {
              include: {
                product: {
                  select: { name: true, category: true },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.sale.aggregate({
          where: {
            createdAt: {
              gte: today,
              lt: tomorrow,
            },
          },
          _sum: { total: true },
        }),
        prisma.sale.count({
          where: {
            createdAt: {
              gte: today,
              lt: tomorrow,
            },
          },
        }),
      ]);

      res.json({
        success: true,
        data: {
          sales: todaysSales,
          totalRevenue: todaysRevenue._sum.total?.toNumber() || 0, // Convert Decimal
          totalTransactions: todaysTransactions,
        },
      });
    } catch (error) {
      console.error("Error fetching today's sales:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch today's sales",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },
};
