import type { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { createAuditLog } from "../utils/auditLogger";

const prisma = new PrismaClient();

// Define interface for productController
interface ProductController {
  getProducts(req: Request, res: Response): Promise<void>;
  getProduct(req: Request, res: Response): Promise<void>;
  createProduct(req: Request, res: Response): Promise<void>;
  updateProduct(req: Request, res: Response): Promise<void>;
  deleteProduct(req: Request, res: Response): Promise<void>;
  adjustStock(req: Request, res: Response): Promise<void>;
  getCategories(req: Request, res: Response): Promise<void>;
  getLowStockProducts(req: Request, res: Response): Promise<void>;
  getExpiringProducts(req: Request, res: Response): Promise<void>;
}

export const productController: ProductController = {
  // Get all products with filtering and pagination
  async getProducts(req: Request, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        limit = 20,
        category,
        search,
        lowStock,
        expiring,
        sortBy = "name",
        sortOrder = "asc",
      } = req.query;

      const skip = (Number(page) - 1) * Number(limit);
      const take = Number(limit);

      // Build where clause
      const where: any = {
        isActive: true,
      };

      if (category) {
        where.category = category;
      }

      if (search) {
        where.OR = [
          { name: { contains: search as string, mode: "insensitive" } },
          { description: { contains: search as string, mode: "insensitive" } },
          { barcode: { contains: search as string } },
        ];
      }

      if (lowStock === "true") {
        where.stock = {
          lte: prisma.product.fields.lowStockThreshold,
        };
      }

      if (expiring === "true") {
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        where.expiryDate = {
          lte: thirtyDaysFromNow,
        };
      }

      // Build orderBy clause
      const orderBy: any = {};
      orderBy[sortBy as string] = sortOrder;

      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where,
          skip,
          take,
          orderBy,
        }),
        prisma.product.count({ where }),
      ]);

      res.json({
        success: true,
        data: products,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch products",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get single product by ID
  async getProduct(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const product = await prisma.product.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
        include: {
          stockAdjustments: {
            take: 10,
            orderBy: { createdAt: "desc" },
            include: {
              user: {
                select: { name: true, username: true },
              },
            },
          },
        },
      });

      if (!product) {
        res.status(404).json({
          success: false,
          message: "Product not found",
        });
        return;
      }

      res.json({
        success: true,
        data: product,
      });
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch product",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Create new product
  async createProduct(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const productData = req.body;

      // Check if barcode already exists
      if (productData.barcode) {
        const existingProduct = await prisma.product.findUnique({
          where: { barcode: productData.barcode },
        });

        if (existingProduct) {
          res.status(400).json({
            success: false,
            message: "Product with this barcode already exists",
          });
          return;
        }
      }

      const product = await prisma.product.create({
        data: {
          ...productData,
          price: Number.parseFloat(productData.price),
          stock: Number.parseInt(productData.stock) || 0,
          lowStockThreshold: Number.parseInt(productData.lowStockThreshold) || 5,
          expiryDate: productData.expiryDate ? new Date(productData.expiryDate) : null,
        },
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "PRODUCT_CREATED",
        details: {
          productId: product.id,
          productName: product.name,
          category: product.category,
          initialStock: product.stock,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.status(201).json({
        success: true,
        message: "Product created successfully",
        data: product,
      });
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create product",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Update product
  async updateProduct(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;
      const updateData = req.body;

      // Check if product exists
      const existingProduct = await prisma.product.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!existingProduct) {
        res.status(404).json({
          success: false,
          message: "Product not found",
        });
        return;
      }

      // Check barcode uniqueness if being updated
      if (updateData.barcode && updateData.barcode !== existingProduct.barcode) {
        const barcodeExists = await prisma.product.findUnique({
          where: { barcode: updateData.barcode },
        });

        if (barcodeExists) {
          res.status(400).json({
            success: false,
            message: "Product with this barcode already exists",
          });
          return;
        }
      }

      const product = await prisma.product.update({
        where: { id: Number(id) },
        data: {
          ...updateData,
          price: updateData.price ? Number.parseFloat(updateData.price) : undefined,
          stock: updateData.stock ? Number.parseInt(updateData.stock) : undefined,
          lowStockThreshold: updateData.lowStockThreshold ? Number.parseInt(updateData.lowStockThreshold) : undefined,
          expiryDate: updateData.expiryDate ? new Date(updateData.expiryDate) : undefined,
        },
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "PRODUCT_UPDATED",
        details: {
          productId: product.id,
          productName: product.name,
          changes: updateData,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "Product updated successfully",
        data: product,
      });
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({
        success: false,
        message: "Failed to update product",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Delete product (soft delete)
  async deleteProduct(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;

      const product = await prisma.product.findFirst({
        where: {
          id: Number(id),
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

      await prisma.product.update({
        where: { id: Number(id) },
        data: { isActive: false },
      });

      // Create audit log
      await createAuditLog({
        userId,
        action: "PRODUCT_DELETED",
        details: {
          productId: product.id,
          productName: product.name,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "Product deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete product",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Adjust stock
  async adjustStock(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;
      const { quantity, reason, type } = req.body;

      const product = await prisma.product.findFirst({
        where: {
          id: Number(id),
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

      // Calculate new stock level
      const newStock = product.stock + quantity;

      if (newStock < 0) {
        res.status(400).json({
          success: false,
          message: "Insufficient stock for this adjustment",
        });
        return;
      }

      // Update product stock and create adjustment record
      const [updatedProduct, stockAdjustment] = await prisma.$transaction([
        prisma.product.update({
          where: { id: Number(id) },
          data: { stock: newStock },
        }),
        prisma.stockAdjustment.create({
          data: {
            productId: Number(id),
            userId,
            quantity,
            reason,
            type: type.toUpperCase(),
          },
        }),
      ]);

      // Create audit log
      await createAuditLog({
        userId,
        action: "STOCK_ADJUSTED",
        details: {
          productId: product.id,
          productName: product.name,
          oldStock: product.stock,
          newStock,
          adjustment: quantity,
          reason,
          type,
        },
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });

      res.json({
        success: true,
        message: "Stock adjusted successfully",
        data: {
          product: updatedProduct,
          adjustment: stockAdjustment,
        },
      });
    } catch (error) {
      console.error("Error adjusting stock:", error);
      res.status(500).json({
        success: false,
        message: "Failed to adjust stock",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get product categories
  async getCategories(req: Request, res: Response): Promise<void> {
    try {
      const categories = await prisma.product.findMany({
        where: { isActive: true },
        select: { category: true },
        distinct: ["category"],
      });

      const categoryList = categories.map((c) => c.category).sort();

      res.json({
        success: true,
        data: categoryList,
      });
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch categories",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get low stock products
  async getLowStockProducts(req: Request, res: Response): Promise<void> {
    try {
      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          stock: {
            lte: prisma.product.fields.lowStockThreshold,
          },
        },
        orderBy: { stock: "asc" },
      });

      res.json({
        success: true,
        data: products,
      });
    } catch (error) {
      console.error("Error fetching low stock products:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch low stock products",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },

  // Get expiring products
  async getExpiringProducts(req: Request, res: Response): Promise<void> {
    try {
      const { days = 30 } = req.query;
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + Number(days));

      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          expiryDate: {
            lte: futureDate,
            gte: new Date(),
          },
        },
        orderBy: { expiryDate: "asc" },
      });

      res.json({
        success: true,
        data: products,
      });
    } catch (error) {
      console.error("Error fetching expiring products:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch expiring products",
        error: process.env.NODE_ENV === "development" ? error : undefined,
      });
    }
  },
};
