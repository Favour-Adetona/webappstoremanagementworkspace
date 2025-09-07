import type { Request, Response } from "express"

export const notFound = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: {
      auth: "/api/auth",
      products: "/api/products",
      sales: "/api/sales",
      wholesalers: "/api/wholesalers",
      audit: "/api/audit",
      users: "/api/users",
    },
  })
}
