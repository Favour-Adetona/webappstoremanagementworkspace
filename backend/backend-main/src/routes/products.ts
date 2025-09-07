import { Router } from "express"
import { productController } from "../controllers/productController"
import { authenticateToken, requireStaffOrAdmin, requireAdmin } from "../middleware/auth"
import { validateRequest, schemas } from "../middleware/validation"

const router = Router()

// All routes require authentication
router.use(authenticateToken)
router.use(requireStaffOrAdmin)

// GET routes
router.get("/", validateRequest({ query: schemas.pagination }), productController.getProducts)
router.get("/categories", productController.getCategories)
router.get("/low-stock", productController.getLowStockProducts)
router.get("/expiring", productController.getExpiringProducts)
router.get("/:id", validateRequest({ params: schemas.idParam }), productController.getProduct)

// POST routes
router.post("/", validateRequest({ body: schemas.createProduct }), productController.createProduct)
router.post(
  "/:id/adjust-stock",
  validateRequest({
    params: schemas.idParam,
    body: schemas.adjustStock,
  }),
  productController.adjustStock,
)

// PUT routes
router.put(
  "/:id",
  validateRequest({
    params: schemas.idParam,
    body: schemas.updateProduct,
  }),
  productController.updateProduct,
)

// DELETE routes (admin only)
router.delete("/:id", requireAdmin, validateRequest({ params: schemas.idParam }), productController.deleteProduct)

export default router
