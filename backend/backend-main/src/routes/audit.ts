import { Router } from "express"
import { auditController } from "../controllers/auditController"
import { authenticateToken, requireAdmin } from "../middleware/auth"
import { validateRequest, schemas } from "../middleware/validation"

const router = Router()

// All routes require authentication and admin role
router.use(authenticateToken)
router.use(requireAdmin)

// GET routes
router.get("/", validateRequest({ query: schemas.pagination }), auditController.getAuditLogs)
router.get("/stats", auditController.getAuditStats)
router.get("/export", auditController.exportAuditLogs)

// POST routes
router.post("/cleanup", auditController.cleanupAuditLogs)

export default router
