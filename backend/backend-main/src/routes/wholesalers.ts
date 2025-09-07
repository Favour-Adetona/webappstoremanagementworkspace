import { Router } from "express"
import { wholesalerController } from "../controllers/wholesalerController"
import { authenticateToken, requireAdmin } from "../middleware/auth"
import { validateRequest, schemas } from "../middleware/validation"

const router = Router()

// All routes require authentication and admin role
router.use(authenticateToken)
router.use(requireAdmin)

// GET routes
router.get("/", validateRequest({ query: schemas.pagination }), wholesalerController.getWholesalers)
router.get("/:id", validateRequest({ params: schemas.idParam }), wholesalerController.getWholesaler)

// POST routes
router.post("/", validateRequest({ body: schemas.createWholesaler }), wholesalerController.createWholesaler)
router.post(
  "/:id/products",
  validateRequest({
    params: schemas.idParam,
    body: schemas.addWholesalerProduct,
  }),
  wholesalerController.addProduct,
)

// PUT routes
router.put(
  "/:id",
  validateRequest({
    params: schemas.idParam,
    body: schemas.updateWholesaler,
  }),
  wholesalerController.updateWholesaler,
)

// DELETE routes
router.delete("/:id", validateRequest({ params: schemas.idParam }), wholesalerController.deleteWholesaler)
router.delete("/:id/products/:productId", wholesalerController.removeProduct)

export default router
