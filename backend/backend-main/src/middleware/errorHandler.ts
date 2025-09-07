import type { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";

export const errorHandler = (error: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Error:", error);

  // Prisma errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return res.status(400).json({
          success: false,
          message: "A record with this information already exists",
          error: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
      case "P2025":
        return res.status(404).json({
          success: false,
          message: "Record not found",
          error: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
      case "P2003":
        return res.status(400).json({
          success: false,
          message: "Invalid reference to related record",
          error: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
      default:
        return res.status(500).json({
          success: false,
          message: "Database error occurred",
          error: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
    }
  }

  // Prisma validation errors
  if (error instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      success: false,
      message: "Invalid data provided",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }

  // JWT errors are handled in auth middleware

  // Validation errors (from Joi)
  if (error.isJoi) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.details.map((detail: any) => detail.message),
    });
  }

  // Multer errors (file upload)
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "File too large",
    });
  }

  if (error.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({
      success: false,
      message: "Unexpected file field",
    });
  }

  // Default error
  const statusCode = error.statusCode || error.status || 500;
  const message = error.message || "Internal server error";

  return res.status(statusCode).json({
    success: false,
    message,
    error: process.env.NODE_ENV === "development" ? error.stack : undefined,
  });
};
