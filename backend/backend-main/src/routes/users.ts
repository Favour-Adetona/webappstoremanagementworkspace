import { Router } from "express"
import { userController } from "../controllers/userController"
import { authenticateToken, requireAdmin } from "../middleware/auth"
import { validateRequest, schemas } from "../middleware/validation"

const router = Router()

// All routes require authentication and admin role
router.use(authenticateToken)
router.use(requireAdmin)

// GET routes
router.get("/", validateRequest({ query: schemas.pagination }), userController.getUsers)
router.get("/:id", validateRequest({ params: schemas.idParam }), userController.getUser)
router.get("/:id/activity", validateRequest({ params: schemas.idParam }), userController.getUserActivity)

// PUT routes
router.put("/:id", validateRequest({ params: schemas.idParam }), userController.updateUser)
router.put("/:id/deactivate", validateRequest({ params: schemas.idParam }), userController.deactivateUser)
router.put("/:id/reactivate", validateRequest({ params: schemas.idParam }), userController.reactivateUser)

export default router
