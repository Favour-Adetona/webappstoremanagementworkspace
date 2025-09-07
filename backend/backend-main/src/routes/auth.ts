import { Router } from "express"
import { authController } from "../controllers/authController"
import { authenticateToken } from "../middleware/auth"
import { validateRequest, schemas } from "../middleware/validation"

const router = Router()

// Public routes
router.post("/register", validateRequest({ body: schemas.register }), authController.register)
router.post("/login", validateRequest({ body: schemas.login }), authController.login)

// Protected routes
router.use(authenticateToken)
router.get("/profile", authController.getProfile)
router.put("/profile", authController.updateProfile)
router.post("/change-password", validateRequest({ body: schemas.changePassword }), authController.changePassword)
router.post("/logout", authController.logout)

export default router
