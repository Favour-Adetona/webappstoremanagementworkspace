import { Router } from "express"
import { saleController } from "../controllers/saleController"
import { authenticateToken, requireStaffOrAdmin } from "../middleware/auth"
import { validateRequest, schemas } from "../middleware/validation"

const router = Router()

// All routes require authentication
router.use(authenticateToken)
router.use(requireStaffOrAdmin)

// GET routes
router.get("/", validateRequest({ query: schemas.pagination }), saleController.getSales)
router.get("/stats", saleController.getSalesStats)
router.get("/today", saleController.getTodaysSales)
router.get("/:id", validateRequest({ params: schemas.idParam }), saleController.getSale)

// POST routes
router.post("/", validateRequest({ body: schemas.createSale }), saleController.createSale)

export default router
