import type { Request, Response, NextFunction } from "express";
import Joi from "joi";

export const validateRequest = (schema: {
  body?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: string[] = [];

    // Validate body
    if (schema.body) {
      const { error } = schema.body.validate(req.body);
      if (error) {
        errors.push(...error.details.map((detail) => detail.message));
      }
    }

    // Validate query
    if (schema.query) {
      const { error } = schema.query.validate(req.query);
      if (error) {
        errors.push(...error.details.map((detail) => detail.message));
      }
    }

    // Validate params
    if (schema.params) {
      const { error } = schema.params.validate(req.params);
      if (error) {
        errors.push(...error.details.map((detail) => detail.message));
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    next();
    return; // Explicit return for TypeScript
  };
};

// Common validation schemas
export const schemas = {
  // Auth schemas
  register: Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().optional(),
    name: Joi.string().min(2).max(100).required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid("ADMIN", "STAFF").optional(),
  }),

  login: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required(),
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
  }),

  // Product schemas
  createProduct: Joi.object({
    name: Joi.string().min(2).max(200).required(),
    description: Joi.string().max(1000).optional(),
    category: Joi.string().required(),
    packaging: Joi.string().required(),
    price: Joi.number().positive().required(),
    stock: Joi.number().integer().min(0).optional(),
    lowStockThreshold: Joi.number().integer().min(1).optional(),
    expiryDate: Joi.date().optional(),
    barcode: Joi.string().optional(),
    image: Joi.string().uri().optional(),
  }),

  updateProduct: Joi.object({
    name: Joi.string().min(2).max(200).optional(),
    description: Joi.string().max(1000).optional(),
    category: Joi.string().optional(),
    packaging: Joi.string().optional(),
    price: Joi.number().positive().optional(),
    stock: Joi.number().integer().min(0).optional(),
    lowStockThreshold: Joi.number().integer().min(1).optional(),
    expiryDate: Joi.date().optional(),
    barcode: Joi.string().optional(),
    image: Joi.string().uri().optional(),
  }),

  adjustStock: Joi.object({
    quantity: Joi.number().integer().not(0).required(),
    reason: Joi.string().min(5).max(500).required(),
    type: Joi.string().valid("INCREASE", "DECREASE", "CORRECTION", "DAMAGE", "EXPIRED", "THEFT").required(),
  }),

  // Sale schemas
  createSale: Joi.object({
    items: Joi.array()
      .items(
        Joi.object({
          productId: Joi.number().integer().positive().required(),
          quantity: Joi.number().integer().positive().required(),
        }),
      )
      .min(1)
      .required(),
    discount: Joi.number().min(0).max(100).optional(),
    paymentMethod: Joi.string().valid("cash", "card", "transfer", "other").optional(),
    notes: Joi.string().max(500).optional(),
  }),

  // Wholesaler schemas
  createWholesaler: Joi.object({
    name: Joi.string().min(2).max(200).required(),
    contact: Joi.string().required(),
    phone: Joi.string().required(),
    email: Joi.string().email().optional(),
    address: Joi.string().max(500).optional(),
    expectedDelivery: Joi.date().optional(),
    capitalSpent: Joi.number().min(0).optional(),
    products: Joi.array()
      .items(
        Joi.object({
          productId: Joi.number().integer().positive().required(),
          quantity: Joi.number().integer().min(0).optional(),
          unitPrice: Joi.number().min(0).required(),
          totalPrice: Joi.number().min(0).required(),
        }),
      )
      .optional(),
  }),

  updateWholesaler: Joi.object({
    name: Joi.string().min(2).max(200).optional(),
    contact: Joi.string().optional(),
    phone: Joi.string().optional(),
    email: Joi.string().email().optional(),
    address: Joi.string().max(500).optional(),
    expectedDelivery: Joi.date().optional(),
    capitalSpent: Joi.number().min(0).optional(),
    products: Joi.array()
      .items(
        Joi.object({
          productId: Joi.number().integer().positive().required(),
          quantity: Joi.number().integer().min(0).optional(),
          unitPrice: Joi.number().min(0).required(),
          totalPrice: Joi.number().min(0).required(),
        }),
      )
      .optional(),
  }),

  addWholesalerProduct: Joi.object({
    productId: Joi.number().integer().positive().required(),
    quantity: Joi.number().integer().min(0).required(),
    unitPrice: Joi.number().min(0).required(),
    totalPrice: Joi.number().min(0).required(),
  }),

  // Common schemas
  idParam: Joi.object({
    id: Joi.number().integer().positive().required(),
  }),

  pagination: Joi.object({
    page: Joi.number().integer().min(1).optional(),
    limit: Joi.number().integer().min(1).max(100).optional(),
    sortBy: Joi.string().optional(),
    sortOrder: Joi.string().valid("asc", "desc").optional(),
  }), // Fixed: Added closing brace
};
