import type { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { createAuditLog } from "../utils/auditLogger";

const prisma = new PrismaClient();

// Define interface for WholesalerController
interface WholesalerController {
  getWholesalers(req: Request, res: Response): Promise<void>;
  getWholesaler(req: Request, res: Response): Promise<void>;
  createWholesaler(req: Request, res: Response): Promise<void>;
  updateWholesaler(req: Request, res: Response): Promise<void>;
  deleteWholesaler(req: Request, res: Response): Promise<void>;
  addProduct(req: Request, res: Response): Promise<void>;
  removeProduct(req: Request, res: Response): Promise<void>;
}

export const wholesalerController: WholesalerController = {
  // Get all wholesalers with filtering and pagination
  async getWholesalers(req: Request, res: Response): Promise<void> {
    try {
      const { page = 1, limit = 20, search, sortBy = "name", sortOrder = "asc" } = req.query;

      const skip = (Number(page) - 1) * Number(limit);
      const take = Number(limit);

      // Build where clause
      const where: any = {
        isActive: true,
      };

      if (search) {
        where.OR = [
          { name: { contains: search as string, mode: "insensitive" } },
          { contact: { contains: search as string, mode: "insensitive" } },
          { phone: { contains: search as string } },
          { email: { contains: search as string, mode: "insensitive" } },
        ];
      }

      // Build orderBy clause
      const orderBy: any = {};
      orderBy[sortBy as string] = sortOrder;

      const [wholesalers, total] = await Promise.all([
        prisma.wholesaler.findMany({
          where,
          skip,
          take,
          orderBy,
          include: {
            products: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    category: true,
                  },
                },
              },
            },
          },
        }),
        prisma.wholesaler.count({ where }),
      ]);

      res.json({
        success: true,
        data: wholesalers,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error) {
      console.error("Error fetching wholesalers:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch wholesalers",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get single wholesaler by ID
  async getWholesaler(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const wholesaler = await prisma.wholesaler.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
        include: {
          products: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                  packaging: true,
                  price: true,
                },
              },
            },
          },
        },
      });

      if (!wholesaler) {
        res.status(404).json({
          success: false,
          message: "Wholesaler not found",
        });
        return;
      }

      res.json({
        success: true,
        data: wholesaler,
      });
    } catch (error) {
      console.error("Error fetching wholesaler:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch wholesaler",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Create new wholesaler
  async createWholesaler(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { products, ...wholesalerData } = req.body;

      const wholesaler = await prisma.$transaction(async (tx) => {
        // Create wholesaler
        const newWholesaler = await tx.wholesaler.create({
          data: {
            ...wholesalerData,
            capitalSpent: wholesalerData.capitalSpent ? Number.parseFloat(wholesalerData.capitalSpent) : 0,
            expectedDelivery: wholesalerData.expectedDelivery ? new Date(wholesalerData.expectedDelivery) : null,
          },
        });

        // Add products if provided
        if (products && Array.isArray(products) && products.length > 0) {
          const wholesalerProducts = products.map((product: any) => ({
            wholesalerId: newWholesaler.id,
            productId: product.productId,
            quantity: product.quantity || 0,
            unitPrice: product.unitPrice ? Number.parseFloat(product.unitPrice) : 0,
            totalPrice: product.totalPrice ? Number.parseFloat(product.totalPrice) : 0,
          }));

          await tx.wholesalerProduct.createMany({
            data: wholesalerProducts,
          });
        }

        return newWholesaler;
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "WHOLESALER_CREATED",
        details: {
          wholesalerId: wholesaler.id,
          wholesalerName: wholesaler.name,
          productCount: products?.length || 0,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      // Fetch the complete wholesaler with products
      const completeWholesaler = await prisma.wholesaler.findUnique({
        where: { id: wholesaler.id },
        include: {
          products: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                },
              },
            },
          },
        },
      });

      res.status(201).json({
        success: true,
        message: "Wholesaler created successfully",
        data: completeWholesaler,
      });
    } catch (error) {
      console.error("Error creating wholesaler:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create wholesaler",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Update wholesaler
  async updateWholesaler(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;
      const { products, ...updateData } = req.body;

      // Check if wholesaler exists
      const existingWholesaler = await prisma.wholesaler.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!existingWholesaler) {
        res.status(404).json({
          success: false,
          message: "Wholesaler not found",
        });
        return;
      }

      const wholesaler = await prisma.$transaction(async (tx) => {
        // Update wholesaler
        const updatedWholesaler = await tx.wholesaler.update({
          where: { id: Number(id) },
          data: {
            ...updateData,
            capitalSpent: updateData.capitalSpent ? Number.parseFloat(updateData.capitalSpent) : undefined,
            expectedDelivery: updateData.expectedDelivery ? new Date(updateData.expectedDelivery) : undefined,
          },
        });

        // Update products if provided
        if (products && Array.isArray(products)) {
          // Delete existing products
          await tx.wholesalerProduct.deleteMany({
            where: { wholesalerId: Number(id) },
          });

          // Add new products
          if (products.length > 0) {
            const wholesalerProducts = products.map((product: any) => ({
              wholesalerId: Number(id),
              productId: product.productId,
              quantity: product.quantity || 0,
              unitPrice: product.unitPrice ? Number.parseFloat(product.unitPrice) : 0,
              totalPrice: product.totalPrice ? Number.parseFloat(product.totalPrice) : 0,
            }));

            await tx.wholesalerProduct.createMany({
              data: wholesalerProducts,
            });
          }
        }

        return updatedWholesaler;
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "WHOLESALER_UPDATED",
        details: {
          wholesalerId: wholesaler.id,
          wholesalerName: wholesaler.name,
          changes: updateData,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      // Fetch the complete wholesaler with products
      const completeWholesaler = await prisma.wholesaler.findUnique({
        where: { id: wholesaler.id },
        include: {
          products: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                },
              },
            },
          },
        },
      });

      res.json({
        success: true,
        message: "Wholesaler updated successfully",
        data: completeWholesaler,
      });
    } catch (error) {
      console.error("Error updating wholesaler:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update wholesaler",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Delete wholesaler (soft delete)
  async deleteWholesaler(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;

      const wholesaler = await prisma.wholesaler.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!wholesaler) {
        res.status(404).json({
          success: false,
          message: "Wholesaler not found",
        });
        return;
      }

      await prisma.wholesaler.update({
        where: { id: Number(id) },
        data: { isActive: false },
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "WHOLESALER_DELETED",
        details: {
          wholesalerId: wholesaler.id,
          wholesalerName: wholesaler.name,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "Wholesaler deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting wholesaler:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete wholesaler",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Add product to wholesaler
  async addProduct(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;
      const { productId, quantity, unitPrice, totalPrice } = req.body;

      // Check if wholesaler exists
      const wholesaler = await prisma.wholesaler.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!wholesaler) {
        res.status(404).json({
          success: false,
          message: "Wholesaler not found",
        });
        return;
      }

      // Check if product exists
      const product = await prisma.product.findFirst({
        where: {
          id: productId,
          isActive: true,
        },
      });

      if (!product) {
        res.status(404).json({
          success: false,
          message: "Product not found",
        });
        return;
      }

      // Add or update wholesaler product
      const wholesalerProduct = await prisma.wholesalerProduct.upsert({
        where: {
          wholesalerId_productId: {
            wholesalerId: Number(id),
            productId,
          },
        },
        update: {
          quantity,
          unitPrice: unitPrice ? Number.parseFloat(unitPrice) : 0,
          totalPrice: totalPrice ? Number.parseFloat(totalPrice) : 0,
        },
        create: {
          wholesalerId: Number(id),
          productId,
          quantity,
          unitPrice: unitPrice ? Number.parseFloat(unitPrice) : 0,
          totalPrice: totalPrice ? Number.parseFloat(totalPrice) : 0,
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              category: true,
            },
          },
        },
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "WHOLESALER_PRODUCT_ADDED",
        details: {
          wholesalerId: wholesaler.id,
          wholesalerName: wholesaler.name,
          productId: product.id,
          productName: product.name,
          quantity,
          unitPrice: unitPrice ? Number.parseFloat(unitPrice) : 0,
          totalPrice: totalPrice ? Number.parseFloat(totalPrice) : 0,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "Product added to wholesaler successfully",
        data: wholesalerProduct,
      });
    } catch (error) {
      console.error("Error adding product to wholesaler:", error);
      res.status(500).json({
        success: false,
        message: "Failed to add product to wholesaler",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Remove product from wholesaler
  async removeProduct(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id, productId } = req.params;

      const wholesalerProduct = await prisma.wholesalerProduct.findUnique({
        where: {
          wholesalerId_productId: {
            wholesalerId: Number(id),
            productId: Number(productId),
          },
        },
        include: {
          wholesaler: { select: { name: true } },
          product: { select: { name: true } },
        },
      });

      if (!wholesalerProduct) {
        res.status(404).json({
          success: false,
          message: "Product not found in wholesaler",
        });
        return;
      }

      await prisma.wholesalerProduct.delete({
        where: {
          wholesalerId_productId: {
            wholesalerId: Number(id),
            productId: Number(productId),
          },
        },
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "WHOLESALER_PRODUCT_REMOVED",
        details: {
          wholesalerId: Number(id),
          wholesalerName: wholesalerProduct.wholesaler.name,
          productId: Number(productId),
          productName: wholesalerProduct.product.name,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "Product removed from wholesaler successfully",
      });
    } catch (error) {
      console.error("Error removing product from wholesaler:", error);
      res.status(500).json({
        success: false,
        message: "Failed to remove product from wholesaler",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },
};
